"use client";

import { ShoppingCart } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Alert, EmptyState, LinkButton } from "@/components/ui";
import { TotalsPanel } from "@/components/totals";
import { useCart } from "./cart-provider";
import { CartLines } from "./cart-lines";
import { QuoteComposer } from "./quote-composer";

/** Slide-over cart available on every page. */
export function CartDrawer() {
  const { cart, open, setOpen } = useCart();
  if (!cart) return null;
  const empty = cart.lines.length === 0;

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Your cart"
      description={
        empty ? "Nothing here yet" : `${cart.totals.itemCount} item${cart.totals.itemCount === 1 ? "" : "s"} · prices in SBD`
      }
      footer={empty ? undefined : <QuoteComposer lines={cart.lines} disabled={cart.hasUnavailable} idPrefix="drawer" />}
    >
      {empty ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Add products from the catalogue, or reorder a previous quote."
          action={
            <LinkButton href="/catalogue" onClick={() => setOpen(false)}>
              Browse catalogue
            </LinkButton>
          }
        />
      ) : (
        <div className="px-5">
          {cart.hasUnavailable && (
            <Alert tone="warning" className="mt-4">
              Some items are no longer available. Remove them to generate a quote.
            </Alert>
          )}
          <CartLines lines={cart.lines} compact />
          <div className="border-t border-border py-4">
            <TotalsPanel {...cart.totals} gstBps={cart.gstBps} />
          </div>
        </div>
      )}
    </Sheet>
  );
}
