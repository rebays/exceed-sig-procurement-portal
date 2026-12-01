import "server-only";
import { and, asc, count, desc, eq, inArray, lt, lte, or, sql } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { emailOutbox, users } from "@/db/schema";
import type { Role } from "@/domain/roles";

export type NewOutboxEmail = typeof emailOutbox.$inferInsert;
export type EmailStatus = (typeof emailOutbox.status.enumValues)[number];

/** Rows stuck in SENDING longer than this (e.g. a crash mid-send) are picked up again. */
const STALE_SENDING = sql`now() - interval '10 minutes'`;

export const emailOutboxRepo = {
  async insertMany(db: DbOrTx, rows: NewOutboxEmail[]) {
    if (rows.length) await db.insert(emailOutbox).values(rows);
  },

  /**
   * Atomically claims due emails for sending (FOR UPDATE SKIP LOCKED), so two
   * workers running at once never send the same email twice.
   */
  async claimDue(db: DbOrTx, limit: number) {
    const due = db
      .select({ id: emailOutbox.id })
      .from(emailOutbox)
      .where(
        or(
          and(eq(emailOutbox.status, "PENDING"), lte(emailOutbox.nextAttemptAt, sql`now()`)),
          and(eq(emailOutbox.status, "SENDING"), lt(emailOutbox.updatedAt, STALE_SENDING)),
        ),
      )
      .orderBy(asc(emailOutbox.createdAt))
      .limit(limit)
      .for("update", { skipLocked: true });
    return db
      .update(emailOutbox)
      .set({ status: "SENDING", attempts: sql`${emailOutbox.attempts} + 1`, updatedAt: new Date() })
      .where(inArray(emailOutbox.id, due))
      .returning();
  },

  async markSent(db: DbOrTx, id: string) {
    await db.update(emailOutbox).set({ status: "SENT", sentAt: new Date(), lastError: null }).where(eq(emailOutbox.id, id));
  },

  /** nextAttemptAt null = give up (FAILED). */
  async markFailed(db: DbOrTx, id: string, error: string, nextAttemptAt: Date | null) {
    await db
      .update(emailOutbox)
      .set(
        nextAttemptAt
          ? { status: "PENDING", lastError: error, nextAttemptAt }
          : { status: "FAILED", lastError: error },
      )
      .where(eq(emailOutbox.id, id));
  },

  /** Manual retry from the admin page: resets the attempt counter. */
  async requeue(db: DbOrTx, id: string) {
    const [row] = await db
      .update(emailOutbox)
      .set({ status: "PENDING", attempts: 0, nextAttemptAt: new Date(), lastError: null })
      .where(and(eq(emailOutbox.id, id), eq(emailOutbox.status, "FAILED")))
      .returning();
    return row;
  },

  async list(db: DbOrTx, f: { status?: EmailStatus; page: number; pageSize: number }) {
    const where = f.status ? eq(emailOutbox.status, f.status) : undefined;
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(emailOutbox)
        .where(where)
        .orderBy(desc(emailOutbox.createdAt))
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      db.select({ total: count() }).from(emailOutbox).where(where),
    ]);
    return { rows, total };
  },

  async countByStatus(db: DbOrTx) {
    const rows = await db.select({ status: emailOutbox.status, n: count() }).from(emailOutbox).groupBy(emailOutbox.status);
    return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<EmailStatus, number>>;
  },

  /** Active users with a role — notification recipients. */
  activeUsersWithRole(db: DbOrTx, role: Role) {
    return db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(and(eq(users.role, role), eq(users.isActive, true)));
  },
};
