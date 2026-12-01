import Link from "next/link";
import { requirePageActor } from "@/server/auth/session";
import { dashboardService } from "@/server/services/dashboard.service";
import { can, ROLE_LABEL } from "@/domain/roles";
import { formatMoney } from "@/domain/money";
import { Card, CardHeader, EmptyState, LinkButton, PageHeader, Stat, Table, td, th } from "@/components/ui";
import { OrderStatusBadge, QuoteStatusBadge } from "@/components/status";
import { formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const actor = await requirePageActor();
  const s = await dashboardService.summary(actor);
  const isAdmin = actor.role === "ADMIN";
  const scopeLabel = s.scopeToSelf ? "Your" : "All";

  return (
    <>
      <PageHeader
        eyebrow={ROLE_LABEL[actor.role]}
        title={`Welcome, ${actor.name.split(" ")[0]}`}
        description={
          isAdmin
            ? "Manage the catalogue and fulfil procurement orders from the SIG ICT Services Department."
            : "Browse the ICT catalogue, prepare quotations for approval and track your orders."
        }
        actions={
          <>
            {can(actor.role, "cart:manage") && <LinkButton href="/catalogue">Browse catalogue</LinkButton>}
            {isAdmin && <LinkButton href="/orders?status=SUBMITTED">Orders to fulfil</LinkButton>}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {isAdmin ? (
          <>
            <Stat label="New orders to process" value={s.orders.awaitingFulfilment} href="/orders?status=SUBMITTED" />
            <Stat label="Open orders" value={s.orders.open} href="/orders" />
            <Stat label="Quotes pending approval" value={s.quotes.pending} href="/quotes?status=PENDING_APPROVAL" />
            <Stat label="Order value (excl. cancelled)" value={formatMoney(s.orders.committedCents)} />
          </>
        ) : (
          <>
            <Stat label={`${scopeLabel} draft quotes`} value={s.quotes.draft} href="/quotes?status=DRAFT" />
            <Stat
              label={actor.role === "APPROVER" ? "Awaiting approval" : "Pending approval"}
              value={s.quotes.pending}
              href={actor.role === "APPROVER" ? "/approvals" : "/quotes?status=PENDING_APPROVAL"}
            />
            <Stat label="Approved, ready to order" value={s.quotes.approved} href="/quotes?status=APPROVED" />
            <Stat label={`${scopeLabel} open orders`} value={s.orders.open} href="/orders" hint={`${s.orders.delivered} delivered`} />
          </>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={isAdmin ? "Latest quotes" : "Your recent quotes"} actions={<Link className="text-sm text-primary hover:underline" href="/quotes">View all</Link>} />
          {s.recentQuotes.length === 0 ? (
            <EmptyState title="No quotes yet" description="Add products to your cart and generate a quote for approval." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th className={th}>Reference</th>
                  <th className={th}>Title</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody>
                {s.recentQuotes.map((q) => (
                  <tr key={q.id} className="hover:bg-surface-muted/60">
                    <td className={td}>
                      <Link href={`/quotes/${q.id}`} className="font-medium text-primary hover:underline">
                        {q.reference}
                      </Link>
                      <p className="text-xs text-muted">{formatDate(q.createdAt)}</p>
                    </td>
                    <td className={td}>{q.title}</td>
                    <td className={td}>
                      <QuoteStatusBadge status={q.status} />
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{formatMoney(q.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader title={s.scopeToSelf ? "Your recent orders" : "Latest orders"} actions={<Link className="text-sm text-primary hover:underline" href="/orders">View all</Link>} />
          {s.recentOrders.length === 0 ? (
            <EmptyState title="No orders yet" description="Approved quotes can be submitted as purchase orders." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th className={th}>Order</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody>
                {s.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-surface-muted/60">
                    <td className={td}>
                      <Link href={`/orders/${o.id}`} className="font-medium text-primary hover:underline">
                        {o.reference}
                      </Link>
                      <p className="text-xs text-muted">
                        {o.quoteTitle} · {formatDate(o.createdAt)}
                      </p>
                    </td>
                    <td className={td}>
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{formatMoney(o.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      {!isAdmin && (
        <Card className="mt-8 p-5">
          <h2 className="text-base font-semibold">How procurement works</h2>
          <ol className="mt-3 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["1. Select products", "Browse the Harvey Norman ICT catalogue and add items to your cart."],
              ["2. Generate a quote", "Costs and GST are calculated automatically. Download the PDF for your records."],
              ["3. Get approval", "Submit the quote to an Approving Officer for internal procurement approval."],
              ["4. Submit & track", "Submit the approved quote as an order and follow it through to delivery."],
            ].map(([title, body]) => (
              <li key={title} className="rounded-md bg-surface-muted p-4">
                <p className="font-medium">{title}</p>
                <p className="mt-1 text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </>
  );
}
