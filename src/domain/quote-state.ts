import { defineMachine } from "./state-machine";

export const QUOTE_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "EXPIRED",
  "CANCELLED",
  "CONVERTED",
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export type QuoteAction = "SUBMIT" | "APPROVE" | "REJECT" | "CANCEL" | "EXPIRE" | "CONVERT";

/**
 * Quote lifecycle:
 *   DRAFT ─submit→ PENDING_APPROVAL ─approve→ APPROVED ─convert→ CONVERTED (order created)
 *                                   └reject→ REJECTED
 *   DRAFT / PENDING_APPROVAL ─cancel→ CANCELLED
 *   DRAFT / PENDING_APPROVAL / APPROVED ─expire→ EXPIRED (validity date passed)
 */
export const quoteMachine = defineMachine<QuoteStatus, QuoteAction>({
  DRAFT: { SUBMIT: "PENDING_APPROVAL", CANCEL: "CANCELLED", EXPIRE: "EXPIRED" },
  PENDING_APPROVAL: { APPROVE: "APPROVED", REJECT: "REJECTED", CANCEL: "CANCELLED", EXPIRE: "EXPIRED" },
  APPROVED: { CONVERT: "CONVERTED", EXPIRE: "EXPIRED" },
  REJECTED: {},
  EXPIRED: {},
  CANCELLED: {},
  CONVERTED: {},
});

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
  CONVERTED: "Ordered",
};

/** A quote can expire only while it is still "live" and its validity date has passed. */
export function isQuoteExpired(quote: { status: QuoteStatus; validUntil: Date }, now = new Date()): boolean {
  return quoteMachine.can(quote.status, "EXPIRE") && quote.validUntil.getTime() < now.getTime();
}
