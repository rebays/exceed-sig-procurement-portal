import "server-only";
import type { z } from "zod";
import { db } from "@/db/client";
import { usersRepo } from "@/server/repositories/users.repo";
import { assertCan } from "@/server/authz/policies";
import { isEmailDomainAllowed } from "@/domain/roles";
import { BusinessRuleError, ConflictError, NotFoundError, ValidationError } from "@/domain/errors";
import type { createUserSchema, resetPasswordSchema, updateUserSchema } from "@/domain/schemas";
import { hashPassword } from "./auth.service";
import { settingsService } from "./settings.service";
import { auditService } from "./audit.service";
import type { Actor } from "@/server/auth/session";

/** Public shape of a user — never exposes the password hash. */
function toUserDto(u: Awaited<ReturnType<typeof usersRepo.findById>> & {}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    department: u.department,
    position: u.position,
    isActive: u.isActive,
    mustChangePassword: u.mustChangePassword,
    isLocked: Boolean(u.lockedUntil && u.lockedUntil.getTime() > Date.now()),
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
  };
}
export type UserDto = ReturnType<typeof toUserDto>;

export const userService = {
  async list(actor: Actor): Promise<UserDto[]> {
    assertCan(actor, "user:manage");
    return (await usersRepo.list(db)).map(toUserDto);
  },

  async get(actor: Actor, id: string): Promise<UserDto> {
    assertCan(actor, "user:manage");
    const user = await usersRepo.findById(db, id);
    if (!user) throw new NotFoundError("User");
    return toUserDto(user);
  },

  async create(actor: Actor, input: z.output<typeof createUserSchema>) {
    assertCan(actor, "user:manage");
    const { allowedEmailDomains } = await settingsService.get();
    if (!isEmailDomainAllowed(input.email, allowedEmailDomains)) {
      throw new ValidationError("Email domain is not authorised.", {
        email: [`Only these domains are allowed: ${allowedEmailDomains.join(", ")}`],
      });
    }
    if (await usersRepo.findByEmail(db, input.email)) {
      throw new ConflictError("A user with this email already exists.");
    }
    const passwordHash = await hashPassword(input.tempPassword);
    return db.transaction(async (tx) => {
      const user = await usersRepo.insert(tx, {
        email: input.email,
        name: input.name,
        role: input.role,
        department: input.department ?? null,
        position: input.position ?? null,
        passwordHash,
        mustChangePassword: true,
      });
      await auditService.record(tx, actor, "user.create", "user", user.id, { email: user.email, role: user.role });
      return toUserDto(user);
    });
  },

  async update(actor: Actor, input: z.output<typeof updateUserSchema>) {
    assertCan(actor, "user:manage");
    const existing = await usersRepo.findById(db, input.id);
    if (!existing) throw new NotFoundError("User");
    if (existing.id === actor.id && (!input.isActive || input.role !== existing.role)) {
      throw new BusinessRuleError("You cannot deactivate yourself or change your own role.");
    }
    return db.transaction(async (tx) => {
      const user = await usersRepo.update(tx, input.id, {
        name: input.name,
        role: input.role,
        department: input.department ?? null,
        position: input.position ?? null,
        isActive: input.isActive,
      });
      await auditService.record(tx, actor, "user.update", "user", user.id, {
        before: { role: existing.role, isActive: existing.isActive, name: existing.name },
        after: { role: user.role, isActive: user.isActive, name: user.name },
      });
      return toUserDto(user);
    });
  },

  /** Sets a temporary password, clears any lockout and forces a change at next sign-in. */
  async resetPassword(actor: Actor, input: z.output<typeof resetPasswordSchema>) {
    assertCan(actor, "user:manage");
    const existing = await usersRepo.findById(db, input.id);
    if (!existing) throw new NotFoundError("User");
    const passwordHash = await hashPassword(input.tempPassword);
    await db.transaction(async (tx) => {
      await usersRepo.update(tx, input.id, { passwordHash, mustChangePassword: true, failedAttempts: 0, lockedUntil: null });
      await auditService.record(tx, actor, "user.reset_password", "user", input.id);
    });
  },
};
