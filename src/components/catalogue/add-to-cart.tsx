"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ShoppingCart } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { QtyStepper } from "@/components/ui/qty-stepper";
import { useCart } from "@/components/cart/cart-provider";
import { addToCartAction } from "@/server/actions/cart.actions";
import { cn } from "@/lib/utils";

/**
 * Quantity stepper + add button. On success the cart drawer slides open so the
 * officer can keep adding or generate the quote straight away.
 */
export function AddToCart({
  productId,
  productName,
  disabled,
  size = "sm",
  className,
}: {
  productId: string;
  productName: string;
  disabled?: boolean;
  size?: "sm" | "lg";
  className?: string;
}) {
  const [qty, setQty] = useState(1);
  const { openCart } = useCart();

  if (disabled) {
    return (
      <p className={cn("rounded-lg bg-surface-muted px-3 py-2 text-center text-sm text-muted", className)}>
        Currently unavailable
      </p>
    );
  }

  return (
    <ActionForm
      action={addToCartAction}
      silent
      onSuccess={() => {
        toast.success(`${qty} × ${productName} added to cart`);
        setQty(1);
        openCart();
      }}
      className={cn("flex items-center gap-2", className)}
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="quantity" value={qty} />
      <QtyStepper value={qty} onChange={setQty} label={`Quantity of ${productName}`} size={size === "lg" ? "md" : "sm"} />
      <SubmitButton size={size === "lg" ? "md" : "sm"} className="flex-1" pendingText="Adding…">
        <ShoppingCart aria-hidden /> Add
      </SubmitButton>
    </ActionForm>
  );
}

