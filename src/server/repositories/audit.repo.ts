import "server-only";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { auditLog } from "@/db/schema";
import { containsPattern } from "./like";

export type NewAuditEntry = typeof auditLog.$inferInsert;

export const auditRepo = {
  async insert(db: DbOrTx, entry: NewAuditEntry) {
    await db.insert(auditLog).values(entry);
  },

  async list(db: DbOrTx, f: { q?: string; entityType?: string; page: number; pageSize: number }) {
    const conditions: SQL[] = [];
    if (f.entityType) conditions.push(eq(auditLog.entityType, f.entityType));
    if (f.q) {
      const term = containsPattern(f.q);
      conditions.push(or(ilike(auditLog.action, term), ilike(auditLog.actorEmail, term), ilike(auditLog.entityId, term))!);
    }
    const where = conditions.length ? and(...conditions) : undefined;
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(auditLog)
        .where(where)
        .orderBy(desc(auditLog.at), desc(auditLog.id))
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      db.select({ total: count() }).from(auditLog).where(where),
    ]);
    return { rows, total };
  },
};
