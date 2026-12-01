import type { Metadata } from "next";
import { requirePageActor } from "@/server/auth/session";
import { orderService } from "@/server/services/order.service";
import { orNotFound } from "@/server/page-helpers";
import { ORDER_STATUS_LABEL } from "@/domain/order-state";
import { formatMoney } from "@/domain/money";
import { CircleX, Download, FileText, History, Package, PartyPopper } from "lucide-react";
import { Alert, BackLink, Card, CardHeader, LinkButton, PageHeader, Table, td, th } from "@/components/ui";
import { OrderProgress, OrderStatusBadge, Timeline } from "@/components/status";
import { TotalsPanel } from "@/components/totals";
import { formatDateTime, param } from "@/lib/utils";
import { FulfilForm } from "./fulfil-form";

export const metadata: Metadata = { title: "Order" };

export default async function OrderDetailPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  const actor = await requirePageActor();
  const { id } = await params;
  const sp = await searchParams;
  const { order, nextStatuses } = await orNotFound(orderService.get(actor, id));
  const quote = order.quote;

  return (
    <>
      <PageHeader
        eyebrow={<BackLink href="/orders">Orders</BackLink>}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.reference} <OrderStatusBadge status={order.status} />
          </span>
        }
        description={quote.title}
        actions={
          <>
            <LinkButton href={`/quotes/${quote.id}`} variant="outline">
              <FileText aria-hidden /> Quote {quote.reference}
            </LinkButton>
            <LinkButton href={`/api/quotes/${quote.id}/pdf`} variant="outline" target="_blank" prefetch={false}>
              <Download aria-hidden /> PDF
            </LinkButton>
          </>
        }
      />

      {param(sp.created) === "1" && (
        <Alert tone="success" icon={PartyPopper} className="mb-6" title="Purchase order submitted">
          Exceed Enterprise has been notified and will begin processing your order. You can track progress on this page.
        </Alert>
      )}
      {order.status === "CANCELLED" && (
        <Alert tone="danger" icon={CircleX} className="mb-6" title="This order was cancelled">
          {order.events.at(-1)?.note}
        </Alert>
      )}

      <Card className="mb-6 px-5 py-4">
        <OrderProgress status={order.status} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader icon={Package} title="Items" />
            <Table>
              <thead>
                <tr>
                  <th className={th}>Item</th>
                  <th className={`${th} text-right`}>Unit price</th>
                  <th className={`${th} text-right`}>Qty</th>
                  <th className={`${th} text-right`}>Line total</th>
                </tr>
              </thead>
              <tbody>
                {quote.items.map((i) => (
                  <tr key={i.id}>
                    <td className={td}>
                      <p className="font-medium">{i.name}</p>
                      <p className="text-xs text-muted">
                        {i.brand} · <span className="font-mono">{i.sku}</span>
                      </p>
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{formatMoney(i.unitPriceCents)}</td>
                    <td className={`${td} text-right tabular-nums`}>{i.quantity}</td>
                    <td className={`${td} text-right tabular-nums`}>{formatMoney(i.lineTotalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex justify-end p-5">
              <div className="w-full max-w-xs">
                <TotalsPanel subtotalCents={quote.subtotalCents} gstCents={quote.gstCents} totalCents={quote.totalCents} gstBps={quote.gstBps} />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={History} title="Tracking history" />
            <div className="p-5">
              <Timeline
                events={order.events.map((e) => ({
                  id: e.id,
                  toStatus: e.toStatus,
                  label: e.fromStatus ? ORDER_STATUS_LABEL[e.toStatus] : "Order submitted",
                  createdAt: e.createdAt,
                  actor: e.actor,
                  note: e.note,
                }))}
              />
            </div>
          </Card>
        </div>

        <aside className="order-first space-y-6 lg:order-none">
          {nextStatuses.length > 0 && (
            <Card className="border-primary-soft-border ring-4 ring-primary-soft">
              <CardHeader title="Update fulfilment" />
              <div className="p-5">
                <FulfilForm key={order.status} orderId={order.id} options={nextStatuses} />
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title="Order details" />
            <dl className="space-y-3 p-5 text-sm">
              <Row label="Requested by">
                {order.createdBy.name}
                <span className="block text-xs text-muted">{order.createdBy.department ?? order.createdBy.email}</span>
              </Row>
              <Row label="Approved by">{quote.decidedBy?.name ?? "—"}</Row>
              <Row label="Submitted">{formatDateTime(order.createdAt)}</Row>
              <Row label="Deliver to">{order.deliveryLocation}</Row>
              {order.supplierRef && <Row label="Supplier ref">{order.supplierRef}</Row>}
              {order.trackingRef && <Row label="Tracking">{order.trackingRef}</Row>}
              {order.notes && <Row label="Notes">{order.notes}</Row>}
              <Row label="Total">{formatMoney(order.totalCents)}</Row>
            </dl>
          </Card>
        </aside>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-2">
      <dt className="text-muted">{label}</dt>
      <dd className="whitespace-pre-line">{children}</dd>
    </div>
  );
}
