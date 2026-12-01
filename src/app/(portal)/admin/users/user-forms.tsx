"use client";

import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Input, LinkButton, Select } from "@/components/ui";
import { createUserAction, resetPasswordAction, updateUserAction } from "@/server/actions/admin.actions";
import { ROLES, ROLE_LABEL, type Role } from "@/domain/roles";
import { PASSWORD_MIN } from "@/domain/schemas";

function RoleSelect({ defaultValue }: { defaultValue?: Role }) {
  return (
    <Select id="role" name="role" defaultValue={defaultValue ?? "OFFICER"}>
      {ROLES.map((r) => (
        <option key={r} value={r}>
          {ROLE_LABEL[r]}
        </option>
      ))}
    </Select>
  );
}

const passwordHint = `At least ${PASSWORD_MIN} characters with a letter and a number. The user must change it at first sign-in.`;

export function CreateUserForm({ domains }: { domains: string[] }) {
  return (
    <ActionForm action={createUserAction} className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="name">
        <Input id="name" name="name" maxLength={120} />
      </Field>
      <Field label="Work email" name="email" hint={`Allowed domains: ${domains.join(", ")}`}>
        <Input id="email" name="email" type="email" maxLength={200} />
      </Field>
      <Field label="Role" name="role">
        <RoleSelect />
      </Field>
      <Field label="Position" name="position">
        <Input id="position" name="position" maxLength={120} placeholder="e.g. Senior ICT Officer" />
      </Field>
      <Field label="Department / unit" name="department" className="sm:col-span-2">
        <Input id="department" name="department" maxLength={120} placeholder="e.g. ICT Services Department" />
      </Field>
      <Field label="Temporary password" name="tempPassword" hint={passwordHint} className="sm:col-span-2">
        <Input id="tempPassword" name="tempPassword" type="text" autoComplete="off" maxLength={128} />
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <LinkButton href="/admin/users" variant="outline">
          Cancel
        </LinkButton>
        <SubmitButton pendingText="Creating…">Create user</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function EditUserForm({
  user,
  isSelf,
}: {
  user: { id: string; name: string; role: Role; department: string | null; position: string | null; isActive: boolean };
  isSelf: boolean;
}) {
  return (
    <ActionForm action={updateUserAction} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={user.id} />
      <Field label="Full name" name="name">
        <Input id="name" name="name" defaultValue={user.name} maxLength={120} />
      </Field>
      <Field label="Role" name="role" hint={isSelf ? "You cannot change your own role." : undefined}>
        {isSelf && <input type="hidden" name="role" value={user.role} />}
        <fieldset disabled={isSelf}>
          <RoleSelect defaultValue={user.role} />
        </fieldset>
      </Field>
      <Field label="Position" name="position">
        <Input id="position" name="position" defaultValue={user.position ?? ""} maxLength={120} />
      </Field>
      <Field label="Department / unit" name="department">
        <Input id="department" name="department" defaultValue={user.department ?? ""} maxLength={120} />
      </Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        {isSelf && <input type="hidden" name="isActive" value="on" />}
        <input type="checkbox" name="isActive" defaultChecked={user.isActive} disabled={isSelf} className="h-4 w-4" />
        Account active (can sign in)
      </label>
      <div className="flex justify-end sm:col-span-2">
        <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ResetPasswordForm({ userId }: { userId: string }) {
  return (
    <ActionForm action={resetPasswordAction} resetOnSuccess className="space-y-3">
      <input type="hidden" name="id" value={userId} />
      <Field label="New temporary password" name="tempPassword" id="reset-tempPassword" hint={passwordHint}>
        <Input id="reset-tempPassword" name="tempPassword" type="text" autoComplete="off" maxLength={128} />
      </Field>
      <SubmitButton variant="outline" pendingText="Resetting…">
        Reset password &amp; unlock
      </SubmitButton>
    </ActionForm>
  );
}
