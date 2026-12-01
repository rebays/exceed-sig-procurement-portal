import "server-only";
import { sql } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { sequences, settings } from "@/db/schema";

export const settingsRepo = {
  async getAll(db: DbOrTx): Promise<Record<string, unknown>> {
    const rows = await db.select().from(settings);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },

  async set(db: DbOrTx, key: string, value: unknown, updatedById: string | null) {
    await db
      .insert(settings)
      .values({ key, value, updatedById })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedById, updatedAt: new Date() } });
  },
};

export const sequencesRepo = {
  /**
   * Atomically increments and returns the next value for `key`. Run inside the
   * same transaction as the insert that uses it, so a rollback leaves no gap.
   */
  async next(db: DbOrTx, key: string): Promise<number> {
    const [row] = await db
      .insert(sequences)
      .values({ key, value: 1 })
      .onConflictDoUpdate({ target: sequences.key, set: { value: sql`${sequences.value} + 1` } })
      .returning({ value: sequences.value });
    return row.value;
  },
};
