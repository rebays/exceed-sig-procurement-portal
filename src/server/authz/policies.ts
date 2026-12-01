import { can, type Permission } from "@/domain/roles";
import { ForbiddenError, NotFoundError } from "@/domain/errors";

/** Minimal actor shape needed for policy decisions (keeps policies unit-testable). */
export type PolicyActor = { id: string; role: Parameters<typeof can>[0] };

export function assertCan(actor: PolicyActor, permission: Permission): void {
  if (!can(actor.role, permission)) throw new ForbiddenError();
}

// ---------- Quotes ----------
export function canViewQuote(actor: PolicyActor, quote: { createdById: string }): boolean {
  return quote.createdById === actor.id || can(actor.role, "quote:read:all");
}

/** Hides existence of other officers' quotes (404 rather than 403). */
export function assertCanViewQuote(actor: PolicyActor, quote: { createdById: string }): void {
  if (!canViewQuote(actor, quote)) throw new NotFoundError("Quote");
}

export function isQuoteOwner(actor: PolicyActor, quote: { createdById: string }): boolean {
  return quote.createdById === actor.id;
}

export function assertQuoteOwner(actor: PolicyActor, quote: { createdById: string }): void {
  if (!isQuoteOwner(actor, quote)) throw new ForbiddenError("Only the officer who raised this quote can do that.");
}

/** Approvers decide on quotes, but never on their own (segregation of duties). */
export function canDecideQuote(actor: PolicyActor, quote: { createdById: string }): boolean {
  return can(actor.role, "quote:decide") && quote.createdById !== actor.id;
}

export function assertCanDecideQuote(actor: PolicyActor, quote: { createdById: string }): void {
  if (!can(actor.role, "quote:decide")) throw new ForbiddenError();
  if (quote.createdById === actor.id) {
    throw new ForbiddenError("You cannot approve or reject a quote you raised yourself.");
  }
}

// ---------- Orders ----------
export function canViewOrder(actor: PolicyActor, order: { createdById: string }): boolean {
  return order.createdById === actor.id || can(actor.role, "order:read:all");
}

export function assertCanViewOrder(actor: PolicyActor, order: { createdById: string }): void {
  if (!canViewOrder(actor, order)) throw new NotFoundError("Order");
}
