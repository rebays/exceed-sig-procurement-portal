import "server-only";
import type { z } from "zod";
import { db } from "@/db/client";
import { ordersRepo } from "@/server/repositories/orders.repo";
import { quotesRepo } from "@/server/repositories/quotes.repo";
import { sequencesRepo } from "@/server/repositories/settings.repo";
import { assertCan, assertCanViewOrder, assertCanViewQuote, assertQuoteOwner } from "@/server/authz/policies";
import { can } from "@/domain/roles";
import { orderMachine, type OrderAction, type OrderStatus } from "@/domain/order-state";
import { formatReference, sequenceKey } from "@/domain/reference";
import { ConflictError, InvalidTransitionError, NotFoundError, ValidationError } from "@/domain/errors";
import type { advanceOrderSchema, submitOrderSchema } from "@/domain/schemas";
import { quoteTransitions } from "./quote.service";
import { auditService } from "./audit.service";
import { notificationService } from "./notification.service";
import type { Actor } from "@/server/auth/session";

export const ORDER_PAGE_SIZE = 20;

export type OrderListQuery = { status?: OrderStatus; q?: string; page?: number; scope?: "mine" | "all" };

/** Finds which action moves an order from `from` to `to` (null if not allowed). */
export function actionFor(from: OrderStatus, to: OrderStatus): OrderAction | null {
  return orderMachine.allowed(from).find((a) => orderMachine.next(from, a) === to) ?? null;
}

export const orderService = {
  /** Officer submits an approved quote as a purchase order (quote becomes CONVERTED). */
  async submitFromQuote(actor: Actor, input: z.output<typeof submitOrderSchema>) {
    assertCan(actor, "order:submit");
    return db.transaction(async (tx) => {
      let quote = await quotesRepo.findById(tx, input.quoteId);
      if (!quote) throw new NotFoundError("Quote");
      assertCanViewQuote(actor, quote);
      assertQuoteOwner(actor, quote);
      quote = await quoteTransitions.expireIfDue(tx, quote);
      quoteTransitions.assertNotExpired(quote);

      const converted = await quoteTransitions.transitionQuote(tx, actor, quote, "CONVERT", {}, "Purchase order submitted");

      const year = new Date().getUTCFullYear();
      const seq = await sequencesRepo.next(tx, sequenceKey("ORD", year));
      const order = await ordersRepo.insert(tx, {
        reference: formatReference("ORD", year, seq),
        quoteId: quote.id,
        createdById: actor.id,
        status: "SUBMITTED",
        totalCents: quote.totalCents,
        deliveryLocation: input.deliveryLocation,
        notes: input.notes ?? null,
      });
      await ordersRepo.insertEvent(tx, {
        orderId: order.id,
        fromStatus: null,
        toStatus: "SUBMITTED",
        actorId: actor.id,
        note: input.notes ?? null,
      });
      await auditService.record(tx, actor, "order.submit", "order", order.id, {
        reference: order.reference,
        quoteReference: quote.reference,
        totalCents: order.totalCents,
      });
      await notificationService.orderSubmitted(tx, order, converted);
      return order;
    });
  },

  async advance(actor: Actor, input: z.output<typeof advanceOrderSchema>) {
    assertCan(actor, "order:fulfil");
    return db.transaction(async (tx) => {
      const order = await ordersRepo.findById(tx, input.orderId);
      if (!order) throw new NotFoundError("Order");
      const action = actionFor(order.status, input.toStatus);
      if (!action) throw new InvalidTransitionError(order.status, `move to ${input.toStatus}`);
      if (action === "CANCEL" && !input.note) {
        throw new ValidationError("A reason is required to cancel an order.", { note: ["Please give a reason"] });
      }

      const updated = await ordersRepo.transition(tx, order.id, order.status, {
        status: input.toStatus,
        ...(input.supplierRef && { supplierRef: input.supplierRef }),
        ...(input.trackingRef && { trackingRef: input.trackingRef }),
      });
      if (!updated) throw new ConflictError();

      const details = [
        input.supplierRef && `Supplier ref: ${input.supplierRef}`,
        input.trackingRef && `Tracking: ${input.trackingRef}`,
        input.note,
      ].filter(Boolean);
      await ordersRepo.insertEvent(tx, {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: input.toStatus,
        actorId: actor.id,
        note: details.length ? details.join(" · ") : null,
      });
      await auditService.record(tx, actor, `order.${action.toLowerCase()}`, "order", order.id, {
        reference: order.reference,
        from: order.status,
        to: input.toStatus,
      });
      const quote = await quotesRepo.findById(tx, updated.quoteId);
      await notificationService.orderStatusChanged(tx, updated, quote?.title ?? updated.reference, input.toStatus, input.note ?? null);
      return updated;
    });
  },

  async list(actor: Actor, query: OrderListQuery) {
    const seesAll = can(actor.role, "order:read:all");
    const mine = !seesAll || query.scope === "mine";
    const page = Math.max(1, query.page ?? 1);
    const { rows, total } = await ordersRepo.list(db, {
      createdById: mine ? actor.id : undefined,
      statuses: query.status ? [query.status] : undefined,
      q: query.q?.trim() || undefined,
      page,
      pageSize: ORDER_PAGE_SIZE,
    });
    return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / ORDER_PAGE_SIZE)), seesAll };
  },

  async get(actor: Actor, id: string) {
    const order = await ordersRepo.findDetail(db, id);
    if (!order) throw new NotFoundError("Order");
    assertCanViewOrder(actor, order);
    const nextStatuses = can(actor.role, "order:fulfil")
      ? orderMachine.allowed(order.status).map((a) => ({ action: a, to: orderMachine.next(order.status, a) }))
      : [];
    return { order, nextStatuses };
  },
};
