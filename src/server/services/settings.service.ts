import "server-only";
import { z } from "zod";
import { db, type DbOrTx } from "@/db/client";
import { settingsRepo } from "@/server/repositories/settings.repo";
import { assertCan } from "@/server/authz/policies";
import { auditService } from "./audit.service";
import type { Actor } from "@/server/auth/session";
import type { settingsSchema } from "@/domain/schemas";

export type PortalSettings = {
  gstBps: number;
  quoteValidityDays: number;
  allowedEmailDomains: string[];
};

function envDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS ?? "gov.sb,exceed.com.sb")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export const DEFAULT_SETTINGS: PortalSettings = {
  gstBps: 1000,
  quoteValidityDays: 30,
  allowedEmailDomains: envDomains(),
};

const stored = z.object({
  gst_bps: z.number().int().min(0).max(10_000).optional(),
  quote_validity_days: z.number().int().min(1).max(365).optional(),
  allowed_email_domains: z.array(z.string()).min(1).optional(),
});

export const settingsService = {
  /** Reads settings, falling back to defaults for anything missing or malformed. */
  async get(tx: DbOrTx = db): Promise<PortalSettings> {
    const parsed = stored.safeParse(await settingsRepo.getAll(tx));
    const s = parsed.success ? parsed.data : {};
    return {
      gstBps: s.gst_bps ?? DEFAULT_SETTINGS.gstBps,
      quoteValidityDays: s.quote_validity_days ?? DEFAULT_SETTINGS.quoteValidityDays,
      allowedEmailDomains: s.allowed_email_domains ?? DEFAULT_SETTINGS.allowedEmailDomains,
    };
  },

  async update(actor: Actor, input: z.output<typeof settingsSchema>) {
    assertCan(actor, "settings:manage");
    const next: PortalSettings = {
      gstBps: Math.round(input.gstPercent * 100),
      quoteValidityDays: input.quoteValidityDays,
      allowedEmailDomains: input.allowedEmailDomains,
    };
    await db.transaction(async (tx) => {
      const before = await this.get(tx);
      await settingsRepo.set(tx, "gst_bps", next.gstBps, actor.id);
      await settingsRepo.set(tx, "quote_validity_days", next.quoteValidityDays, actor.id);
      await settingsRepo.set(tx, "allowed_email_domains", next.allowedEmailDomains, actor.id);
      await auditService.record(tx, actor, "settings.update", "settings", null, { before, after: next });
    });
    return next;
  },
};
