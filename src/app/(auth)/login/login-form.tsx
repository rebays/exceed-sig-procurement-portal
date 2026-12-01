"use client";

import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Input } from "@/components/ui";
import { loginAction } from "@/server/actions/auth.actions";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  return (
    <ActionForm action={loginAction} className="mt-6 space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Field label="Work email" name="email">
        <Input id="email" name="email" type="email" autoComplete="username" required placeholder="name@ict.gov.sb" />
      </Field>
      <Field label="Password" name="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full" pendingText="Signing in…">
        Sign in
      </SubmitButton>
    </ActionForm>
  );
}
