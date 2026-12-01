"use client";

import Link from "next/link";
import { ActionForm, SubmitButton, useFormState } from "@/components/forms/action-form";
import { Input } from "@/components/ui";
import { addToCartAction } from "@/server/actions/cart.actions";

function AddedNotice() {
  const { state } = useFormState();
  if (!state) return null;
  return state.ok ? (
    <p className="text-xs text-accent" role="status">
      Added ·{" "}
      <Link href="/cart" className="underline">
        View cart
      </Link>
    </p>
  ) : (
    <p className="text-xs text-danger" role="alert">
      {state.error}
    </p>
  );
}

/** Compact add-to-cart used on catalogue cards. */
export function AddToCartButton({ productId, disabled }: { productId: string; disabled?: boolean }) {
  return (
    <ActionForm action={addToCartAction} hideMessage className="space-y-1">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="quantity" value="1" />
      <SubmitButton size="sm" className="w-full" disabled={disabled} pendingText="Adding…">
        {disabled ? "Unavailable" : "Add to cart"}
      </SubmitButton>
      <AddedNotice />
    </ActionForm>
  );
}

/** Add-to-cart with quantity, used on the product detail page. */
export function AddToCartWithQuantity({ productId, disabled }: { productId: string; disabled?: boolean }) {
  return (
    <ActionForm action={addToCartAction} hideMessage className="space-y-2">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex items-end gap-2">
        <div className="w-24">
          <label htmlFor="quantity" className="mb-1.5 block text-sm font-medium">
            Quantity
          </label>
          <Input id="quantity" name="quantity" type="number" min={1} max={999} defaultValue={1} disabled={disabled} />
        </div>
        <SubmitButton size="md" className="flex-1" disabled={disabled} pendingText="Adding…">
          {disabled ? "Currently unavailable" : "Add to cart"}
        </SubmitButton>
      </div>
      <AddedNotice />
    </ActionForm>
  );
}
