import "server-only";
import type { z } from "zod";
import { db, type DbOrTx } from "@/db/client";
import { quotesRepo } from "@/server/repositories/quotes.repo";
import { cartRepo } from "@/server/repositories/cart.repo";
import { sequencesRepo } from "@/server/repositories/settings.repo";
import { catalogueRepo } from "@/server/repositories/catalogue.repo";
import {
  assertCan,
  assertCanDecideQuote,
  assertCanViewQuote,
  assertQuoteOwner,
  canDecideQuote,
  isQuoteOwner,
} from "@/server/authz/policies";
import { can } from "@/domain/roles";
import { isQuoteExpired, quoteMachine, type QuoteAction, type QuoteStatus } from "@/domain/quote-state";
import { formatReference, sequenceKey, validUntilFrom } from "@/domain/reference";
import { BusinessRuleError, ConflictError, NotFoundError, ValidationError } from "@/domain/errors";
import type { decideQuoteSchema, generateQuoteSchema } from "@/domain/schemas";
import type { QuoteRow } from "@/db/schema";
import { loadCart } from "./cart.service";
import { settingsService, type PortalSettings } from "./settings.service";
import { auditService } from "./audit.service";
import { notificationService } from "./notification.service";
import type { Actor } from "@/server/auth/session";

export const QUOTE_PAGE_SIZE = 20;

export type QuoteListQuery = { scope?: "mine" | "all"; status?: QuoteStatus; q?: string; page?: number };

/**
 * Applies a state-machine transition with a status-guarded UPDATE, writes the
 * history event and audit entry — all on the caller's transaction.
 */
async function transitionQuote(
  tx: DbOrTx,
  actor: Actor | null,
  quote: QuoteRow,
  action: QuoteAction,
  patch: Partial<Omit<QuoteRow, "status">> = {},
  comment?: string,
) {
  const to = quoteMachine.next(quote.status, action);
  const updated = await quotesRepo.transition(tx, quote.id, quote.status, { ...patch, status: to });
  if (!updated) throw new ConflictError();
  await quotesRepo.insertEvent(tx, {
    quoteId: quote.id,
    fromStatus: quote.status,
    toStatus: to,
    actorId: actor?.id ?? null,
    comment: comment ?? null,
  });
  await auditService.record(tx, actor, `quote.${action.toLowerCase()}`, "quote", quote.id, {
    reference: quote.reference,
    from: quote.status,
    to,
    ...(comment && { comment }),
  });
  // Email notifications are queued in the same transaction (outbox).
  if (action === "SUBMIT") await notificationService.quoteSubmitted(tx, updated);
  if ((action === "APPROVE" || action === "REJECT") && actor) await notificationService.quoteDecided(tx, updated, actor.name);
  return updated;
}

/** Lazily expires a quote whose validity date has passed (no cron needed). */
async function expireIfDue(tx: DbOrTx, quote: QuoteRow): Promise<QuoteRow> {
  if (!isQuoteExpired(quote)) return quote;
  try {
    return await transitionQuote(tx, null, quote, "EXPIRE", {}, "Validity period ended");
  } catch (e) {
    if (e instanceof ConflictError) return (await quotesRepo.findById(tx, quote.id)) ?? quote;
    throw e;
  }
}

async function loadForUpdate(tx: DbOrTx, actor: Actor, quoteId: string): Promise<QuoteRow> {
  const quote = await quotesRepo.findById(tx, quoteId);
  if (!quote) throw new NotFoundError("Quote");
  assertCanViewQuote(actor, quote);
  return quote;
}

function assertNotExpired(quote: QuoteRow) {
  if (quote.status === "EXPIRED") {
    throw new BusinessRuleError("This quote has expired. Copy it to your cart to generate a new quote at current prices.");
  }
}

type GenerateQuoteInput = Pick<z.output<typeof generateQuoteSchema>, "title" | "justification" | "costCentre">;

/**
 * Snapshots the actor's cart into an immutable DRAFT quote and clears the cart,
 * on the caller's transaction. Shared by "save as draft" and "generate & submit"
 * so the snapshot rules can't drift apart.
 */
async function createDraftFromCart(tx: DbOrTx, actor: Actor, input: GenerateQuoteInput, settings: PortalSettings) {
  const cart = await loadCart(tx, actor.id, settings.gstBps);
  if (cart.lines.length === 0) throw new BusinessRuleError("Your cart is empty.");
  if (cart.hasUnavailable) {
    throw new BusinessRuleError("Some items are no longer available. Remove them from your cart first.");
  }

  const now = new Date();
  const year = now.getUTCFullYear();
  const seq = await sequencesRepo.next(tx, sequenceKey("QT", year));
  const products = await catalogueRepo.findProductsByIds(
    tx,
    cart.lines.map((l) => l.productId),
  );
  const specsById = new Map(products.map((p) => [p.id, p.specs]));

  const quote = await quotesRepo.insert(tx, {
    reference: formatReference("QT", year, seq),
    createdById: actor.id,
    status: "DRAFT",
    title: input.title,
    justification: input.justification ?? null,
    costCentre: input.costCentre ?? null,
    gstBps: settings.gstBps,
    subtotalCents: cart.totals.subtotalCents,
    gstCents: cart.totals.gstCents,
    totalCents: cart.totals.totalCents,
    validUntil: validUntilFrom(now, settings.quoteValidityDays),
  });

  await quotesRepo.insertItems(
    tx,
    cart.lines.map((l, i) => ({
      quoteId: quote.id,
      productId: l.productId,
      position: i + 1,
      sku: l.sku,
      name: l.name,
      brand: l.brand,
      specsSnapshot: specsById.get(l.productId) ?? {},
      unitPriceCents: l.unitPriceCents,
      quantity: l.quantity,
      lineTotalCents: l.lineTotalCents,
    })),
  );
  await quotesRepo.insertEvent(tx, { quoteId: quote.id, fromStatus: null, toStatus: "DRAFT", actorId: actor.id });
  await cartRepo.clear(tx, actor.id);
  await auditService.record(tx, actor, "quote.create", "quote", quote.id, {
    reference: quote.reference,
    totalCents: quote.totalCents,
    lines: cart.lines.length,
  });
  return quote;
}

export type ReorderResult = {
  added: { name: string; quantity: number }[];
  skipped: { name: string; reason: "unavailable" | "out_of_stock" }[];
};

export const quoteService = {
  /** Snapshots the cart into an immutable DRAFT quote and clears the cart. */
  async createFromCart(actor: Actor, input: GenerateQuoteInput) {
    assertCan(actor, "quote:create");
    const settings = await settingsService.get();
    return db.transaction((tx) => createDraftFromCart(tx, actor, input, settings));
  },

  /**
   * One-step "generate & submit for approval". All-or-nothing: if anything
   * fails, no quote is created, no reference number is used and the cart is
   * left untouched. History and audit match the two-step flow exactly.
   */
  async createFromCartAndSubmit(actor: Actor, input: GenerateQuoteInput) {
    assertCan(actor, "quote:create");
    const settings = await settingsService.get();
    return db.transaction(async (tx) => {
      const draft = await createDraftFromCart(tx, actor, input, settings);
      return transitionQuote(tx, actor, draft, "SUBMIT", { submittedAt: new Date() });
    });
  },

  async list(actor: Actor, query: QuoteListQuery) {
    const seesAll = can(actor.role, "quote:read:all");
    const mine = !seesAll || query.scope === "mine";
    const page = Math.max(1, query.page ?? 1);
    const { rows, total } = await quotesRepo.list(db, {
      createdById: mine ? actor.id : undefined,
      statuses: query.status ? [query.status] : undefined,
      q: query.q?.trim() || undefined,
      page,
      pageSize: QUOTE_PAGE_SIZE,
    });
    return {
      rows: rows.map((r) => ({ ...r, displayStatus: isQuoteExpired(r) ? ("EXPIRED" as const) : r.status })),
      total,
      page,
      pageCount: Math.max(1, Math.ceil(total / QUOTE_PAGE_SIZE)),
      seesAll,
    };
  },

  /** Approver queue: everything pending that the actor is allowed to decide. */
  async listPendingForApproval(actor: Actor) {
    assertCan(actor, "quote:decide");
    const { rows } = await quotesRepo.list(db, { statuses: ["PENDING_APPROVAL"], page: 1, pageSize: 200 });
    return rows.map((r) => ({ ...r, canDecide: canDecideQuote(actor, r), expired: isQuoteExpired(r) }));
  },

  async get(actor: Actor, id: string) {
    const existing = await quotesRepo.findById(db, id);
    if (!existing) throw new NotFoundError("Quote");
    assertCanViewQuote(actor, existing);
    if (isQuoteExpired(existing)) await db.transaction((tx) => expireIfDue(tx, existing));

    const quote = await quotesRepo.findDetail(db, id);
    if (!quote) throw new NotFoundError("Quote");
    const owner = isQuoteOwner(actor, quote);
    return {
      quote,
      permissions: {
        submit: owner && quoteMachine.can(quote.status, "SUBMIT"),
        cancel: owner && quoteMachine.can(quote.status, "CANCEL"),
        decide: quote.status === "PENDING_APPROVAL" && canDecideQuote(actor, quote),
        convert: owner && can(actor.role, "order:submit") && quoteMachine.can(quote.status, "CONVERT"),
        reorder: can(actor.role, "cart:manage"),
      },
    };
  },

  async submit(actor: Actor, quoteId: string) {
    return db.transaction(async (tx) => {
      let quote = await loadForUpdate(tx, actor, quoteId);
      assertQuoteOwner(actor, quote);
      quote = await expireIfDue(tx, quote);
      assertNotExpired(quote);
      return transitionQuote(tx, actor, quote, "SUBMIT", { submittedAt: new Date() });
    });
  },

  async cancel(actor: Actor, quoteId: string, comment?: string) {
    return db.transaction(async (tx) => {
      const quote = await loadForUpdate(tx, actor, quoteId);
      assertQuoteOwner(actor, quote);
      return transitionQuote(tx, actor, quote, "CANCEL", {}, comment);
    });
  },

  async decide(actor: Actor, input: z.output<typeof decideQuoteSchema>) {
    if (input.decision === "REJECT" && !input.comment) {
      throw new ValidationError("A reason is required when rejecting a quote.", {
        comment: ["Please give a reason for the rejection"],
      });
    }
    return db.transaction(async (tx) => {
      let quote = await loadForUpdate(tx, actor, input.quoteId);
      assertCanDecideQuote(actor, quote);
      quote = await expireIfDue(tx, quote);
      assertNotExpired(quote);
      return transitionQuote(
        tx,
        actor,
        quote,
        input.decision,
        { decidedById: actor.id, decidedAt: new Date(), decisionComment: input.comment ?? null },
        input.comment,
      );
    });
  },

  /**
   * "Reorder": adds a quote's items to the actor's cart at *current* prices
   * (on top of anything already in the cart). Items that are no longer sold or
   * are out of stock are skipped and reported back by name.
   */
  async reorder(actor: Actor, quoteId: string): Promise<ReorderResult> {
    assertCan(actor, "cart:manage");
    const quote = await quotesRepo.findById(db, quoteId);
    if (!quote) throw new NotFoundError("Quote");
    assertCanViewQuote(actor, quote);

    return db.transaction(async (tx) => {
      const items = await quotesRepo.findItems(tx, quoteId);
      const ids = items.map((i) => i.productId).filter((id): id is string => Boolean(id));
      const products = new Map((await catalogueRepo.findProductsByIds(tx, ids)).map((p) => [p.id, p]));
      const result: ReorderResult = { added: [], skipped: [] };

      for (const item of items) {
        const product = item.productId ? products.get(item.productId) : undefined;
        if (!product || !product.isActive) {
          result.skipped.push({ name: item.name, reason: "unavailable" });
        } else if (product.availability === "OUT_OF_STOCK") {
          result.skipped.push({ name: item.name, reason: "out_of_stock" });
        } else {
          await cartRepo.add(tx, actor.id, product.id, item.quantity);
          result.added.push({ name: product.name, quantity: item.quantity });
        }
      }
      return result;
    });
  },

  /** Data for the PDF document (authorisation enforced). */
  async getForDocument(actor: Actor, id: string) {
    const { quote } = await this.get(actor, id);
    await auditService.record(db, actor, "quote.download_pdf", "quote", id, { reference: quote.reference });
    return quote;
  },
};

/** Exposed for the order service: convert APPROVED → CONVERTED inside its transaction. */
export const quoteTransitions = { transitionQuote, expireIfDue, assertNotExpired };
