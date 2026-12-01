import "server-only";
import { db, type DbOrTx } from "@/db/client";
import { auditRepo } from "@/server/repositories/audit.repo";
import { assertCan } from "@/server/authz/policies";
import type { Actor } from "@/server/auth/session";

export type AuditEntityType = "user" | "product" | "category" | "quote" | "order" | "settings" | "auth" | "import";

/**
 * Append-only audit trail. Services call `record` with the same transaction
 * handle as the mutation, so the audit entry commits or rolls back with it.
 */
export const auditService = {
  async record(
    tx: DbOrTx,
    actor: Pick<Actor, "id" | "email"> | null,
    action: string,
    entityType: AuditEntityType,
    entityId: string | null,
    metadata?: Record<string, unknown>,
  ) {
    await auditRepo.insert(tx, {
      actorId: actor?.id ?? null,
      actorEmail: actor?.email ?? null,
      action,
      entityType,
      entityId,
      metadata: metadata ?? null,
    });
  },

  async list(actor: Actor, f: { q?: string; entityType?: string; page: number }) {
    assertCan(actor, "audit:read");
    return auditRepo.list(db, { ...f, pageSize: 50 });
  },
};
