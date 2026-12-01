"use client";

import { RotateCcw } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { retryEmailAction } from "@/server/actions/admin.actions";

export function RetryEmailButton({ id }: { id: string }) {
  return (
    <ActionForm action={retryEmailAction} hideMessage>
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="outline" size="sm" pendingText="Queuing…">
        <RotateCcw aria-hidden /> Retry
      </SubmitButton>
    </ActionForm>
  );
}
