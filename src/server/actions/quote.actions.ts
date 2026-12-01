"use server";

import { z } from "zod";
import { decideQuoteSchema, generateQuoteSchema, quoteIdSchema } from "@/domain/schemas";
import { quoteService } from "@/server/services/quote.service";
import { createFormAction } from "./kit";

/** Generate a quote from the cart — submitted for approval straight away unless intent=draft. */
export const generateQuoteAction = createFormAction(
  generateQuoteSchema,
  (actor, input) =>
    input.intent === "draft" ? quoteService.createFromCart(actor, input) : quoteService.createFromCartAndSubmit(actor, input),
  {
    permission: "quote:create",
    success: (q) =>
      q.status === "DRAFT" ? `Draft ${q.reference} saved.` : `Quote ${q.reference} submitted for approval.`,
    redirectTo: (q) => `/quotes/${q.id}`,
  },
);

export const submitQuoteAction = createFormAction(
  quoteIdSchema,
  (actor, input) => quoteService.submit(actor, input.quoteId),
  { success: (q) => `Quote ${q.reference} submitted for approval.` },
);

export const cancelQuoteAction = createFormAction(
  quoteIdSchema.extend({ comment: z.string().trim().max(1000).optional() }),
  (actor, input) => quoteService.cancel(actor, input.quoteId, input.comment || undefined),
  { success: (q) => `Quote ${q.reference} cancelled.` },
);

export const decideQuoteAction = createFormAction(
  decideQuoteSchema,
  (actor, input) => quoteService.decide(actor, input),
  {
    permission: "quote:decide",
    success: (q) => (q.status === "APPROVED" ? `Quote ${q.reference} approved.` : `Quote ${q.reference} rejected.`),
  },
);

/** Adds a past quote's items to the cart at current prices; the client reports added/skipped. */
export const reorderQuoteAction = createFormAction(
  quoteIdSchema,
  (actor, input) => quoteService.reorder(actor, input.quoteId),
  { permission: "cart:manage" },
);
