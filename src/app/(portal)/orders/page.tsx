import type { Metadata } from "next";
import Link from "next/link";
import { requirePageActor } from "@/server/auth/session";
import { orderService } from "@/server/services/order.service";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-state";
import { can } from "@/domain/roles";
import { formatMoney } from "@/domain/money";
import { Truck } from "lucide-react";
import { Button, Card, EmptyState, Input, PageHeader, Pagination, Table, td, th, tr, withParams } from "@/components/ui";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { OrderStatusBadge } from "@/components/status";
import { formatDate, pageParam, param } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/orders">) {
  const actor = await requirePageActor();
  const sp = await searchParams;
  const statusRaw = param(sp.status);
  const status = ORDER_STATUSES.includes(statusRaw as OrderStatus) ? (statusRaw as OrderStatus) : undefined;
  const q = param(sp.q) ?? "";
  const scope = param(sp.scope) === "mine" ? "mine" : "all";
  const page = pageParam(sp.page);

  const result = await orderService.list(actor, { status, q, scope, page });
  const href = (o: Record<string, string | number | undefined>) =>
    withParams("/orders", { status, q, scope: scope === "mine" ? "mine" : undefined, ...o });
  const isFulfiller = can(actor.role, "order:fulfil");

  return (
    <>
      <PageHeader
        title={isFulfiller ? "Order fulfilment" : "Purchase orders"}
        description={
          isFulfiller
            ? "Process submitted orders and keep officers informed as items are ordered, shipped and delivered."
            : "Track your purchase orders from submission through to delivery."
        }
      />
      <Card>
        <form className="flex flex-wrap gap-2 border-b border-border p-4" role="search">
          <Input name="q" defaultValue={q} placeholder="Search order, quote, title or officer…" aria-label="Search orders" className="min-w-0 flex-1 basis-60" />
          <AutoSubmitSelect name="status" defaultValue={status ?? ""} aria-label="Status" className="w-auto">
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_LABEL[s]}
              </option>
            ))}
          </AutoSubmitSelect>
          {result.seesAll && can(actor.role, "order:submit") && (
            <AutoSubmitSelect name="scope" defaultValue={scope} aria-label="Scope" className="w-auto">
              <option value="all">All orders</option>
              <option value="mine">My orders</option>
            </AutoSubmitSelect>
          )}
          <Button type="submit" variant="secondary">
            Filter
          </Button>
        </form>
        {result.rows.length === 0 ? (
          <EmptyState icon={Truck} title="No orders found" description="Approved quotations submitted as purchase orders will appear here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Quote</th>
                {result.seesAll && <th className={th}>Requested by</th>}
                <th className={th}>Deliver to</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((o) => (
                <tr key={o.id} className={tr}>
                  <td className={td}>
                    <Link href={`/orders/${o.id}`} className="font-medium text-primary hover:underline">
                      {o.reference}
                    </Link>
                    <p className="text-xs text-muted">{formatDate(o.createdAt)}</p>
                  </td>
                  <td className={td}>
                    {o.quoteTitle}
                    <p className="text-xs text-muted">{o.quoteReference}</p>
                  </td>
                  {result.seesAll && (
                    <td className={td}>
                      {o.createdByName}
                      {o.createdByDepartment && <p className="text-xs text-muted">{o.createdByDepartment}</p>}
                    </td>
                  )}
                  <td className={td}>{o.deliveryLocation}</td>
                  <td className={td}>
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{formatMoney(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(n) => href({ page: n })} />
      </Card>
    </>
  );
}
