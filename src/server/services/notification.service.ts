import "server-only";
import type { DbOrTx } from "@/db/client";
import type { OrderRow, QuoteRow } from "@/db/schema";
import type { OrderStatus } from "@/domain/order-state";
import { emailOutboxRepo, type NewOutboxEmail } from "@/server/repositories/email-outbox.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { appUrl } from "@/server/email/transport";
import {
  orderStatusEmail,
  orderSubmittedEmail,
  quoteDecidedEmail,
  quoteSubmittedEmail,
  type RenderedEmail,
} from "@/server/email/templates";

type Recipient = { id: string; name: string; email: string };

function rows(
  recipients: Recipient[],
  email: RenderedEmail,
  meta: { event: string; entityType: "quote" | "order"; entityId: string },
): NewOutboxEmail[] {
  // De-duplicate by address (a user could appear twice in edge cases).
  const unique = [...new Map(recipients.map((r) => [r.email.toLowerCase(), r])).values()];
  return unique.map((r) => ({ toEmail: r.email, toName: r.name, ...email, ...meta }));
}

/**
 * Queues notification emails on the caller's transaction (transactional
 * outbox): if the business change rolls back, so do its emails. Delivery
 * happens afterwards in emailService.processDue().
 */
export const notificationService = {
  /** Quote sent for approval → every active approver except the requester. */
  async quoteSubmitted(tx: DbOrTx, quote: QuoteRow) {
    const [requester, approvers] = await Promise.all([
      usersRepo.findById(tx, quote.createdById),
      emailOutboxRepo.activeUsersWithRole(tx, "APPROVER"),
    ]);
    const recipients = approvers.filter((a) => a.id !== quote.createdById);
    if (!requester || recipients.length === 0) return;
    const email = quoteSubmittedEmail({
      appUrl: appUrl(),
      quoteId: quote.id,
      reference: quote.reference,
      title: quote.title,
      totalCents: quote.totalCents,
      requesterName: requester.name,
      requesterDepartment: requester.department,
      justification: quote.justification,
    });
    await emailOutboxRepo.insertMany(tx, rows(recipients, email, { event: "quote.submitted", entityType: "quote", entityId: quote.id }));
  },

  /** Approved / rejected → the requesting officer. */
  async quoteDecided(tx: DbOrTx, quote: QuoteRow, deciderName: string) {
    const requester = await usersRepo.findById(tx, quote.createdById);
    if (!requester?.isActive) return;
    const approved = quote.status === "APPROVED";
    const email = quoteDecidedEmail({
      appUrl: appUrl(),
      quoteId: quote.id,
      reference: quote.reference,
      title: quote.title,
      totalCents: quote.totalCents,
      approved,
      deciderName,
      comment: quote.decisionComment,
    });
    await emailOutboxRepo.insertMany(
      tx,
      rows([requester], email, { event: approved ? "quote.approved" : "quote.rejected", entityType: "quote", entityId: quote.id }),
    );
  },

  /** New purchase order → every active Exceed administrator. */
  async orderSubmitted(tx: DbOrTx, order: OrderRow, quote: QuoteRow) {
    const [requester, admins] = await Promise.all([
      usersRepo.findById(tx, order.createdById),
      emailOutboxRepo.activeUsersWithRole(tx, "ADMIN"),
    ]);
    if (!requester || admins.length === 0) return;
    const email = orderSubmittedEmail({
      appUrl: appUrl(),
      orderId: order.id,
      reference: order.reference,
      quoteReference: quote.reference,
      title: quote.title,
      totalCents: order.totalCents,
      requesterName: requester.name,
      requesterDepartment: requester.department,
      deliveryLocation: order.deliveryLocation,
      notes: order.notes,
    });
    await emailOutboxRepo.insertMany(tx, rows(admins, email, { event: "order.submitted", entityType: "order", entityId: order.id }));
  },

  /** Fulfilment progress → the officer who placed the order. */
  async orderStatusChanged(tx: DbOrTx, order: OrderRow, title: string, status: OrderStatus, note: string | null) {
    const requester = await usersRepo.findById(tx, order.createdById);
    if (!requester?.isActive) return;
    const email = orderStatusEmail({
      appUrl: appUrl(),
      orderId: order.id,
      reference: order.reference,
      title,
      status,
      supplierRef: order.supplierRef,
      trackingRef: order.trackingRef,
      note,
    });
    await emailOutboxRepo.insertMany(
      tx,
      rows([requester], email, { event: `order.${status.toLowerCase()}`, entityType: "order", entityId: order.id }),
    );
  },
};
