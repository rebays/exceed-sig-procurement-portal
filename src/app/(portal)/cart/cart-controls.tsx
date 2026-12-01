"use client";

import { ActionForm, Field, FormMessage, SubmitButton, useFormState } from "@/components/forms/action-form";
import { Input, Textarea } from "@/components/ui";
import {
  clearCartAction,
  removeFromCartAction,
  updateCartQuantityAction,
} from "@/server/actions/cart.actions";
import { generateQuoteAction } from "@/server/actions/quote.actions";

function InlineError() {
  const { state } = useFormState();
  return state && !state.ok ? <p className="mt-1 text-xs text-danger">{state.error}</p> : null;
}

export function QuantityForm({ productId, quantity }: { productId: string; quantity: number }) {
  return (
    <ActionForm action={updateCartQuantityAction} hideMessage>
      <input type="hidden" name="productId" value={productId} />
      <div className="flex items-center gap-1.5">
        <Input
          name="quantity"
          type="number"
          min={0}
          max={999}
          defaultValue={quantity}
          aria-label="Quantity"
          className="h-8 w-20"
          key={quantity}
        />
        <SubmitButton variant="outline" size="sm" pendingText="…">
          Update
        </SubmitButton>
      </div>
      <InlineError />
    </ActionForm>
  );
}

export function RemoveLineButton({ productId }: { productId: string }) {
  return (
    <ActionForm action={removeFromCartAction} hideMessage>
      <input type="hidden" name="productId" value={productId} />
      <SubmitButton variant="ghost" size="sm" className="text-danger" pendingText="Removing…">
        Remove
      </SubmitButton>
    </ActionForm>
  );
}

export function ClearCartButton() {
  return (
    <ActionForm action={clearCartAction} hideMessage>
      <SubmitButton variant="outline" size="sm" pendingText="Clearing…">
        Clear cart
      </SubmitButton>
    </ActionForm>
  );
}

export function GenerateQuoteForm({ disabled }: { disabled: boolean }) {
  return (
    <ActionForm action={generateQuoteAction} hideMessage className="space-y-4">
      <FormMessage />
      <Field label="Quote title" name="title" hint="e.g. “Laptops for Records Unit, Q1 2027”">
        <Input id="title" name="title" maxLength={150} required />
      </Field>
      <Field label="Cost centre / budget code" name="costCentre">
        <Input id="costCentre" name="costCentre" maxLength={60} placeholder="Optional" />
      </Field>
      <Field label="Justification" name="justification" hint="Why is this purchase needed? Shown to the approver.">
        <Textarea id="justification" name="justification" maxLength={2000} rows={4} />
      </Field>
      <SubmitButton className="w-full" size="lg" disabled={disabled} pendingText="Generating quote…">
        Generate quote
      </SubmitButton>
      <p className="text-xs text-muted">
        Prices are locked when the quote is generated. Your cart will be emptied and the quote saved as a draft that
        you can download and submit for approval.
      </p>
    </ActionForm>
  );
}
