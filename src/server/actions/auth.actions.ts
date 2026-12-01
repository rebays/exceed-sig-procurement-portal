"use server";

import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/server/auth";
import { changePasswordSchema, loginSchema } from "@/domain/schemas";
import { authService } from "@/server/services/auth.service";
import { createFormAction, type ActionResult } from "./kit";

/** Only allow same-site relative callback URLs (prevents open redirects). */
function safeCallback(url: unknown): string {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

export async function loginAction(_prev: ActionResult<null> | null, formData: FormData): Promise<ActionResult<null>> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Enter your email and password.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: safeCallback(formData.get("callbackUrl")),
    });
    return { ok: true, data: null };
  } catch (e) {
    if (e instanceof AuthError) {
      // Deliberately generic: never reveal whether the email exists or is locked.
      return {
        ok: false,
        code: "UNAUTHENTICATED",
        error:
          "Sign-in failed. Check your email and password. After 5 failed attempts the account is locked for 15 minutes — contact an administrator if you need help.",
      };
    }
    throw e; // NEXT_REDIRECT on success
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}

export const changePasswordAction = createFormAction(
  changePasswordSchema,
  async (actor, input) => {
    await authService.changeOwnPassword(actor, input.currentPassword, input.newPassword);
    return null;
  },
  { success: "Password updated.", redirectTo: () => "/", allowPasswordChange: true },
);
