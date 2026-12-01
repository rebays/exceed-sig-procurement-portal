import "server-only";
import { db } from "@/db/client";
import { emailOutboxRepo, type EmailStatus } from "@/server/repositories/email-outbox.repo";
import { deliver, emailMode } from "@/server/email/transport";
import { nextRetryAt } from "@/server/email/templates";
import { assertCan } from "@/server/authz/policies";
import { NotFoundError } from "@/domain/errors";
import { auditService } from "./audit.service";
import type { Actor } from "@/server/auth/session";

export const EMAIL_PAGE_SIZE = 30;
const BATCH_SIZE = 20;

// Avoid overlapping runs inside one server process (cheap guard; the database
// claim with SKIP LOCKED is what prevents double-sends across processes).
let running: Promise<{ sent: number; failed: number }> | null = null;

async function processBatch(): Promise<{ sent: number; failed: number }> {
  if (emailMode() === "disabled") return { sent: 0, failed: 0 };
  let sent = 0;
  let failed = 0;
  const claimed = await emailOutboxRepo.claimDue(db, BATCH_SIZE);
  for (const email of claimed) {
    try {
      await deliver({ to: email.toEmail, toName: email.toName, subject: email.subject, html: email.html, text: email.text });
      await emailOutboxRepo.markSent(db, email.id);
      sent++;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      await emailOutboxRepo.markFailed(db, email.id, message.slice(0, 500), nextRetryAt(email.attempts));
      console.error(`[email] delivery failed (attempt ${email.attempts}) to ${email.toEmail}: ${message}`);
      failed++;
    }
  }
  return { sent, failed };
}

export const emailService = {
  /**
   * Sends emails that are due (new ones and scheduled retries). Called after
   * every successful server action, and by the /api/cron/email endpoint so
   * retries also happen when nobody is using the portal.
   */
  async processDue(): Promise<{ sent: number; failed: number }> {
    if (running) return running;
    running = processBatch().finally(() => {
      running = null;
    });
    return running;
  },

  async list(actor: Actor, f: { status?: EmailStatus; page: number }) {
    assertCan(actor, "settings:manage");
    const [{ rows, total }, counts] = await Promise.all([
      emailOutboxRepo.list(db, { ...f, pageSize: EMAIL_PAGE_SIZE }),
      emailOutboxRepo.countByStatus(db),
    ]);
    return { rows, total, counts, pageCount: Math.max(1, Math.ceil(total / EMAIL_PAGE_SIZE)), mode: emailMode() };
  },

  /** Puts a permanently failed email back in the queue. */
  async retry(actor: Actor, id: string) {
    assertCan(actor, "settings:manage");
    const row = await db.transaction(async (tx) => {
      const r = await emailOutboxRepo.requeue(tx, id);
      if (!r) throw new NotFoundError("Failed email");
      await auditService.record(tx, actor, "email.retry", "settings", id, { to: r.toEmail, subject: r.subject });
      return r;
    });
    return row;
  },
};
