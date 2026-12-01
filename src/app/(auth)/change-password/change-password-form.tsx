"use client";

import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Input } from "@/components/ui";
import { changePasswordAction } from "@/server/actions/auth.actions";
import { PASSWORD_MIN } from "@/domain/schemas";

export function ChangePasswordForm() {
  return (
    <ActionForm action={changePasswordAction} className="mt-6 space-y-4">
      <Field label="Current password" name="currentPassword">
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" />
      </Field>
      <Field label="New password" name="newPassword" hint={`At least ${PASSWORD_MIN} characters, including a letter and a number.`}>
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" />
      </Field>
      <Field label="Confirm new password" name="confirmPassword">
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" />
      </Field>
      <SubmitButton className="w-full" pendingText="Saving…">
        Update password
      </SubmitButton>
    </ActionForm>
  );
}
