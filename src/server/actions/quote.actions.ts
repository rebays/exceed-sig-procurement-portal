"use server";

import { z } from "zod";
import { decideQuoteSchema, generateQuoteSchema, quoteIdSchema } from "@/domain/schemas";
import { quoteService } from "@/server/services/quote.service";
import { createFormAction } from "./kit";

export const generateQuoteAction = createFormAction(
  generateQuoteSchema,
  (actor, input) => quoteService.createFromCart(actor, input),
  { permission: "quote:create", redirectTo: (q) => `/quotes/${q.id}?created=1` },
);

export const submitQuoteAction = createFormAction(
  quoteIdSchema,
  (actor, input) => quoteService.submit(actor, input.quoteId),
  { success: "Quote submitted for approval." },
);

export const cancelQuoteAction = createFormAction(
  quoteIdSchema.extend({ comment: z.string().trim().max(1000).optional() }),
  (actor, input) => quoteService.cancel(actor, input.quoteId, input.comment || undefined),
  { success: "Quote cancelled." },
);

export const decideQuoteAction = createFormAction(
  decideQuoteSchema,
  (actor, input) => quoteService.decide(actor, input),
  {
    permission: "quote:decide",
    success: (q) => (q.status === "APPROVED" ? `Quote ${q.reference} approved.` : `Quote ${q.reference} rejected.`),
  },
);

export const copyQuoteToCartAction = createFormAction(
  quoteIdSchema,
  (actor, input) => quoteService.copyToCart(actor, input.quoteId),
  { permission: "cart:manage", redirectTo: () => "/cart" },
);
