"use client";

import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { useCart } from "@/components/cart/cart-provider";
import { reorderQuoteAction } from "@/server/actions/quote.actions";
import type { ReorderResult } from "@/server/services/quote.service";
import { cn } from "@/lib/utils";

const REASON: Record<ReorderResult["skipped"][number]["reason"], string> = {
  unavailable: "no longer available",
  out_of_stock: "out of stock",
};

/**
 * Adds a past quote's items to the cart at current prices and opens the cart
 * drawer, reporting anything that couldn't be added.
 */
export function ReorderButton({
  quoteId,
  variant = "outline",
  size = "sm",
  label = "Reorder",
  className,
}: {
  quoteId: string;
  variant?: "outline" | "ghost" | "secondary" | "primary";
  size?: "sm" | "md";
  label?: string;
  className?: string;
}) {
  const { openCart } = useCart();
  return (
    <ActionForm<ReorderResult>
      action={reorderQuoteAction}
      silent
      className={cn("inline-flex", className)}
      onSuccess={({ added, skipped }) => {
        const skippedText = skipped.map((s) => `${s.name} (${REASON[s.reason]})`).join(", ");
        if (added.length === 0) {
          toast.error("None of these items can be ordered right now.", { description: skippedText });
          return;
        }
        const units = added.reduce((n, a) => n + a.quantity, 0);
        toast.success(`${units} item${units === 1 ? "" : "s"} added to your cart at current prices`, {
          description: skipped.length ? `Skipped: ${skippedText}` : undefined,
        });
        openCart();
      }}
    >
      <input type="hidden" name="quoteId" value={quoteId} />
      <SubmitButton variant={variant} size={size} pendingText="Adding…" title="Add these items to your cart at current prices">
        <RotateCcw aria-hidden /> {label}
      </SubmitButton>
    </ActionForm>
  );
}
