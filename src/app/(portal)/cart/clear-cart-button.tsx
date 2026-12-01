"use client";

import { Trash2 } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { clearCartAction } from "@/server/actions/cart.actions";

export function ClearCartButton() {
  return (
    <ActionForm action={clearCartAction} hideMessage>
      <SubmitButton variant="outline" size="sm" pendingText="Clearing…">
        <Trash2 aria-hidden /> Clear cart
      </SubmitButton>
    </ActionForm>
  );
}
