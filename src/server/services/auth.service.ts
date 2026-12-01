import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/db/client";
import { usersRepo } from "@/server/repositories/users.repo";
import { isEmailDomainAllowed } from "@/domain/roles";
import { ValidationError } from "@/domain/errors";
import type { UserRow } from "@/db/schema";
import { settingsService } from "./settings.service";
import { auditService } from "./audit.service";
import type { Actor } from "@/server/auth/session";

export const BCRYPT_COST = 12;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

// Compared against when the user doesn't exist, so response time doesn't reveal valid emails.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

/**
 * Every failure (unknown email, wrong password, locked, inactive, domain not
 * allowed) returns the same result after a bcrypt-length delay, so responses
 * don't reveal which emails have accounts or which accounts are locked.
 */
export type AuthResult = { status: "ok"; user: UserRow } | { status: "invalid" };

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export const authService = {
  async authenticate(email: string, password: string): Promise<AuthResult> {
    const user = await usersRepo.findByEmail(db, email);
    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      await auditService.record(db, null, "auth.login_failed", "auth", null, { email, reason: "unknown_user" });
      return { status: "invalid" };
    }

    // Reserve the attempt first (atomic), then verify — bounds parallel guessing.
    const attempt = await usersRepo.claimLoginAttempt(db, user.id);
    if (attempt === null || attempt > MAX_FAILED_ATTEMPTS) {
      await bcrypt.compare(password, DUMMY_HASH);
      await auditService.record(db, user, "auth.login_blocked", "auth", user.id, { reason: "locked" });
      return { status: "invalid" };
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    const { allowedEmailDomains } = await settingsService.get();
    const allowed = user.isActive && isEmailDomainAllowed(user.email, allowedEmailDomains);

    if (!passwordOk || !allowed) {
      if (passwordOk) {
        // Correct password but not permitted: don't count it towards a lockout.
        await usersRepo.update(db, user.id, { failedAttempts: 0 });
      } else if (attempt >= MAX_FAILED_ATTEMPTS) {
        await usersRepo.lock(db, user.id, LOCK_MINUTES);
      }
      await auditService.record(db, user, "auth.login_failed", "auth", user.id, {
        reason: !passwordOk ? "bad_password" : !user.isActive ? "inactive" : "domain_not_allowed",
        ...(!passwordOk && attempt >= MAX_FAILED_ATTEMPTS && { locked: true }),
      });
      return { status: "invalid" };
    }

    await usersRepo.recordSuccessfulLogin(db, user.id);
    await auditService.record(db, user, "auth.login", "auth", user.id);
    return { status: "ok", user };
  },

  async changeOwnPassword(actor: Actor, currentPassword: string, newPassword: string) {
    const user = await usersRepo.findById(db, actor.id);
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new ValidationError("Current password is incorrect.", { currentPassword: ["Current password is incorrect"] });
    }
    if (currentPassword === newPassword) {
      throw new ValidationError("Choose a password you haven't used here.", {
        newPassword: ["New password must be different from the current one"],
      });
    }
    const passwordHash = await hashPassword(newPassword);
    await db.transaction(async (tx) => {
      await usersRepo.update(tx, actor.id, { passwordHash, mustChangePassword: false });
      await auditService.record(tx, actor, "auth.password_changed", "user", actor.id);
    });
  },
};
