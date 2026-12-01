import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { cartService } from "@/server/services/cart.service";
import { formatMoney } from "@/domain/money";
import { Alert, Card, CardHeader, EmptyState, LinkButton, PageHeader, Table, td, th } from "@/components/ui";
import { ProductImage } from "@/components/product-image";
import { TotalsPanel } from "@/components/totals";
import { ClearCartButton, GenerateQuoteForm, QuantityForm, RemoveLineButton } from "./cart-controls";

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
            title="Your cart is empty"
            description="Browse the catalogue and add the ICT products you need. You can then generate a quote for approval."
            action={<LinkButton href="/catalogue">Browse catalogue</LinkButton>}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Cart"
        description="Review quantities, then generate a quotation for internal procurement approval."
        actions={<ClearCartButton />}
      />
      {cart.hasUnavailable && (
        <Alert tone="warning" className="mb-4" title="Some items are no longer available">
          Remove the highlighted items before generating a quote. They are excluded from the totals.
        </Alert>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <Table>
            <thead>
              <tr>
                <th className={th}>Product</th>
                <th className={`${th} text-right`}>Unit price</th>
                <th className={th}>Quantity</th>
                <th className={`${th} text-right`}>Line total</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {cart.lines.map((l) => (
                <tr key={l.productId} className={l.unavailable ? "bg-warning-soft/60" : undefined}>
                  <td className={td}>
                    <div className="flex gap-3">
                      <ProductImage src={l.imageUrl} alt="" className="h-14 w-14 shrink-0" />
                      <div className="min-w-0">
                        <Link href={`/catalogue/${l.slug}`} className="font-medium hover:text-primary">
                          {l.name}
                        </Link>
                        <p className="text-xs text-muted">
                          {l.brand} · <span className="font-mono">{l.sku}</span>
                        </p>
                        {l.unavailable && <p className="text-xs font-medium text-warning">No longer available</p>}
                      </div>
                    </div>
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{formatMoney(l.unitPriceCents)}</td>
                  <td className={td}>{!l.unavailable && <QuantityForm productId={l.productId} quantity={l.quantity} />}</td>
                  <td className={`${td} text-right font-medium tabular-nums`}>
                    {l.unavailable ? "—" : formatMoney(l.lineTotalCents)}
                  </td>
                  <td className={`${td} text-right`}>
                    <RemoveLineButton productId={l.productId} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="px-4 py-3 text-xs text-muted">Tip: set a quantity to 0 to remove a line.</div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Order summary" />
            <div className="p-5">
              <TotalsPanel {...cart.totals} gstBps={cart.gstBps} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Generate quotation" />
            <div className="p-5">
              <GenerateQuoteForm disabled={cart.hasUnavailable} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
