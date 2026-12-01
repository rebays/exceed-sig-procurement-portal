import { formatBps, formatMoney } from "@/domain/money";

export function TotalsPanel({
  subtotalCents,
  gstCents,
  totalCents,
  gstBps,
  itemCount,
}: {
  subtotalCents: number;
  gstCents: number;
  totalCents: number;
  gstBps: number;
  itemCount?: number;
}) {
  return (
    <dl className="space-y-2 text-sm">
      {itemCount !== undefined && (
        <div className="flex justify-between text-muted">
          <dt>Items</dt>
          <dd>{itemCount}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-muted">Subtotal</dt>
        <dd className="tabular-nums">{formatMoney(subtotalCents)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">GST ({formatBps(gstBps)})</dt>
        <dd className="tabular-nums">{formatMoney(gstCents)}</dd>
      </div>
      <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatMoney(totalCents)}</dd>
      </div>
    </dl>
  );
}
