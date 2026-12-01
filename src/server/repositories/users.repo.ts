import "server-only";
import { and, asc, eq, isNull, lte, or, sql } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { users } from "@/db/schema";

export type NewUser = typeof users.$inferInsert;

export const usersRepo = {
  findByEmail(db: DbOrTx, email: string) {
    return db.query.users.findFirst({ where: eq(users.email, email.toLowerCase()) });
  },

  findById(db: DbOrTx, id: string) {
    return db.query.users.findFirst({ where: eq(users.id, id) });
  },

  list(db: DbOrTx) {
    return db.query.users.findMany({ orderBy: [asc(users.role), asc(users.name)] });
  },

  async insert(db: DbOrTx, data: NewUser) {
    const [row] = await db.insert(users).values(data).returning();
    return row;
  },

  async update(db: DbOrTx, id: string, data: Partial<NewUser>) {
    const [row] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return row;
  },

  /**
   * Atomically reserves a sign-in attempt *before* the password is checked, so
   * parallel guesses can't exceed the limit. A lock that has expired starts a
   * fresh count. Returns the attempt number, or null while the account is locked.
   */
  async claimLoginAttempt(db: DbOrTx, id: string): Promise<number | null> {
    const lockExpired = sql`(${users.lockedUntil} is not null and ${users.lockedUntil} <= now())`;
    const [row] = await db
      .update(users)
      .set({
        failedAttempts: sql`case when ${lockExpired} then 1 else ${users.failedAttempts} + 1 end`,
        lockedUntil: sql`case when ${lockExpired} then null else ${users.lockedUntil} end`,
      })
      .where(and(eq(users.id, id), or(isNull(users.lockedUntil), lte(users.lockedUntil, sql`now()`))))
      .returning({ attempts: users.failedAttempts });
    return row ? row.attempts : null;
  },

  async lock(db: DbOrTx, id: string, lockMinutes: number) {
    await db
      .update(users)
      .set({ lockedUntil: sql`now() + make_interval(mins => ${lockMinutes})` })
      .where(eq(users.id, id));
  },

  async recordSuccessfulLogin(db: DbOrTx, id: string) {
    await db
      .update(users)
      .set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() })
      .where(eq(users.id, id));
  },
};
