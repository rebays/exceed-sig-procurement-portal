import type { Metadata } from "next";
import { ShoppingCart, Store } from "lucide-react";
import { requirePagePermission } from "@/server/auth/session";
import { cartService } from "@/server/services/cart.service";
import { Alert, Card, CardHeader, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { TotalsPanel } from "@/components/totals";
import { CartLines } from "@/components/cart/cart-lines";
import { QuoteComposer } from "@/components/cart/quote-composer";
import { ClearCartButton } from "./clear-cart-button";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  const actor = await requirePagePermission("cart:manage");
  const cart = await cartService.get(actor);

  if (cart.lines.length === 0) {
    return (
      <>
        <PageHeader title="Cart" />
        <Card>
          <EmptyState
            icon={ShoppingCart}
            title="Your cart is empty"
            description="Browse the catalogue and add the ICT products you need, or reorder a previous quote."
            action={
              <LinkButton href="/catalogue">
                <Store aria-hidden /> Browse catalogue
              </LinkButton>
            }
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Cart"
        description="Adjust quantities, then generate a quotation and send it for approval in one step."
        actions={<ClearCartButton />}
      />
      {cart.hasUnavailable && (
        <Alert tone="warning" className="mb-4" title="Some items are no longer available">
          Remove the highlighted items before generating a quote. They are excluded from the totals.
        </Alert>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader
            icon={ShoppingCart}
            title={`${cart.totals.itemCount} item${cart.totals.itemCount === 1 ? "" : "s"}`}
            description="Quantity changes save automatically."
          />
          <div className="px-5">
            <CartLines lines={cart.lines} />
          </div>
        </Card>

        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <TotalsPanel {...cart.totals} gstBps={cart.gstBps} />
          </Card>
          <Card>
            <CardHeader title="Generate quotation" />
            <div className="p-5">
              <QuoteComposer lines={cart.lines} disabled={cart.hasUnavailable} idPrefix="cart" />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
