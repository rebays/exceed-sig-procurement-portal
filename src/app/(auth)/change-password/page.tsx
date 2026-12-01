import type { Metadata } from "next";
import { requirePageActor } from "@/server/auth/session";
import { ChangePasswordForm } from "./change-password-form";
import { LinkButton } from "@/components/ui";

export const metadata: Metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const actor = await requirePageActor({ allowPasswordChange: true });
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Change your password</h1>
      <p className="mt-1 text-sm text-muted">
        {actor.mustChangePassword
          ? `Welcome, ${actor.name}. You signed in with a temporary password — please choose a new one to continue.`
          : "Choose a new password for your account."}
      </p>
      <ChangePasswordForm />
      {!actor.mustChangePassword && (
        <LinkButton href="/" variant="ghost" className="mt-3 w-full">
          Back to portal
        </LinkButton>
      )}
    </>
  );
}
