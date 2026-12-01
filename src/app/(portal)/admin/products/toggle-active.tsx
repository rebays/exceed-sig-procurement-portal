"use client";

import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { toggleProductAction } from "@/server/actions/admin.actions";

export function ToggleActiveButton({ id, active }: { id: string; active: boolean }) {
  return (
    <ActionForm action={toggleProductAction} hideMessage>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={active ? "false" : "true"} />
      <SubmitButton variant="ghost" size="sm" className={active ? "text-danger" : "text-accent"} pendingText="…">
        {active ? "Deactivate" : "Activate"}
      </SubmitButton>
    </ActionForm>
  );
}
