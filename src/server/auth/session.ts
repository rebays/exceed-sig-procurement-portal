import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "./index";
import { db } from "@/db/client";
import { usersRepo } from "@/server/repositories/users.repo";
import { can, type Permission, type Role } from "@/domain/roles";
import { UnauthenticatedError } from "@/domain/errors";

/** The authenticated user as seen by services. Always loaded fresh from the DB. */
export type Actor = {
  id: string;
  email: string;
  name: string;
  role: Role;
  department: string | null;
  position: string | null;
  mustChangePassword: boolean;
};

/**
 * Resolves the current actor once per request. Role and active status come from
 * the database (not the JWT), so deactivating a user or changing their role
 * takes effect immediately.
 */
export const getActor = cache(async (): Promise<Actor | null> => {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  const user = await usersRepo.findById(db, userId);
  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
    position: user.position,
    mustChangePassword: user.mustChangePassword,
  };
});

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireActor(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) throw new UnauthenticatedError();
  return actor;
}

/** For pages/layouts: redirects to /login, and to /change-password when required. */
export async function requirePageActor(opts: { allowPasswordChange?: boolean } = {}): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect("/login");
  if (actor.mustChangePassword && !opts.allowPasswordChange) redirect("/change-password");
  return actor;
}

/** For pages: 404s when the actor lacks the permission (doesn't reveal the page exists). */
export async function requirePagePermission(permission: Permission): Promise<Actor> {
  const actor = await requirePageActor();
  if (!can(actor.role, permission)) notFound();
  return actor;
}
