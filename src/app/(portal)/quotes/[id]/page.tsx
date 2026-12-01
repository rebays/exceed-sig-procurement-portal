import type { Metadata } from "next";
import Link from "next/link";
import { requirePageActor } from "@/server/auth/session";
import { quoteService } from "@/server/services/quote.service";
import { orNotFound } from "@/server/page-helpers";
import { QUOTE_STATUS_LABEL } from "@/domain/quote-state";
import { ORDER_STATUS_LABEL } from "@/domain/order-state";
import { formatMoney } from "@/domain/money";
import { Alert, Card, CardHeader, LinkButton, PageHeader, Table, td, th } from "@/components/ui";
import { QuoteStatusBadge, Timeline } from "@/components/status";
import { TotalsPanel } from "@/components/totals";
import { formatDate, formatDateTime, param } from "@/lib/utils";
import { CancelQuoteForm, CopyToCartForm, DecisionForm, SubmitForApprovalForm, SubmitOrderForm } from "./quote-actions";

export const metadata: Metadata = { title: "Quote" };

export default async function QuoteDetailPage({ params, searchParams }: PageProps<"/quotes/[id]">) {
  const actor = await requirePageActor();
  const { id } = await params;
  const sp = await searchParams;
  const { quote, permissions } = await orNotFound(quoteService.get(actor, id));
  const justCreated = param(sp.created) === "1";

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/quotes" className="hover:underline">
            ← Quotations
          </Link>
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            {quote.reference} <QuoteStatusBadge status={quote.status} />
          </span>
        }
        description={quote.title}
        actions={
          <LinkButton href={`/api/quotes/${quote.id}/pdf`} variant="outline" target="_blank" prefetch={false}>
            Download PDF
          </LinkButton>
        }
      />

      {justCreated && (
        <Alert tone="success" className="mb-6" title="Quote generated">
          Prices are now locked until {formatDate(quote.validUntil)}. Download the PDF for your records or submit it for
          approval.
        </Alert>
      )}
      {quote.status === "REJECTED" && (
        <Alert tone="danger" className="mb-6" title={`Rejected by ${quote.decidedBy?.name ?? "approver"}`}>
          {quote.decisionComment}
        </Alert>
      )}
      {quote.status === "EXPIRED" && (
        <Alert tone="warning" className="mb-6" title="This quote has expired">
          Copy the items to your cart to generate a new quote at current prices.
        </Alert>
      )}
      {quote.order && (
        <Alert tone="info" className="mb-6" title={`Purchase order ${quote.order.reference}`}>
          Status: {ORDER_STATUS_LABEL[quote.order.status]} ·{" "}
          <Link href={`/orders/${quote.order.id}`} className="font-medium underline">
            Track order
          </Link>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Quoted items" description="Prices are a snapshot taken when the quote was generated." />
            <Table>
              <thead>
                <tr>
                  <th className={th}>#</th>
                  <th className={th}>Item</th>
                  <th className={`${th} text-right`}>Unit price</th>
                  <th className={`${th} text-right`}>Qty</th>
                  <th className={`${th} text-right`}>Line total</th>
                </tr>
              </thead>
              <tbody>
                {quote.items.map((item) => (
                  <tr key={item.id}>
                    <td className={`${td} text-muted`}>{item.position}</td>
                    <td className={td}>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted">
                        {item.brand} · <span className="font-mono">{item.sku}</span>
                      </p>
                      {Object.keys(item.specsSnapshot).length > 0 && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted">
                          {Object.entries(item.specsSnapshot)
                            .slice(0, 4)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{formatMoney(item.unitPriceCents)}</td>
                    <td className={`${td} text-right tabular-nums`}>{item.quantity}</td>
                    <td className={`${td} text-right font-medium tabular-nums`}>{formatMoney(item.lineTotalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex justify-end p-5">
              <div className="w-full max-w-xs">
                <TotalsPanel
                  subtotalCents={quote.subtotalCents}
                  gstCents={quote.gstCents}
                  totalCents={quote.totalCents}
                  gstBps={quote.gstBps}
                />
              </div>
            </div>
          </Card>

          {quote.justification && (
            <Card>
              <CardHeader title="Justification" />
              <p className="whitespace-pre-line p-5 text-sm">{quote.justification}</p>
            </Card>
          )}

          <Card>
            <CardHeader title="History" />
            <div className="p-5">
              <Timeline
                events={quote.events.map((e) => ({
                  id: e.id,
                  toStatus: e.toStatus,
                  label: e.fromStatus ? QUOTE_STATUS_LABEL[e.toStatus] : "Quote generated",
                  createdAt: e.createdAt,
                  actor: e.actor,
                  note: e.comment,
                }))}
              />
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          {(permissions.submit || permissions.decide || permissions.convert) && (
            <Card className="border-primary/30">
              <CardHeader title={permissions.decide ? "Approval decision" : "Next step"} />
              <div className="space-y-4 p-5">
                {permissions.submit && <SubmitForApprovalForm quoteId={quote.id} />}
                {permissions.decide && <DecisionForm quoteId={quote.id} />}
                {permissions.convert && <SubmitOrderForm quoteId={quote.id} defaultLocation={quote.createdBy.department ?? undefined} />}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Details" />
            <dl className="space-y-3 p-5 text-sm">
              <Detail label="Raised by">
                {quote.createdBy.name}
                <span className="block text-xs text-muted">
                  {[quote.createdBy.position, quote.createdBy.department].filter(Boolean).join(", ") || quote.createdBy.email}
                </span>
              </Detail>
              <Detail label="Created">{formatDateTime(quote.createdAt)}</Detail>
              <Detail label="Valid until">{formatDate(quote.validUntil)}</Detail>
              {quote.costCentre && <Detail label="Cost centre">{quote.costCentre}</Detail>}
              {quote.submittedAt && <Detail label="Submitted">{formatDateTime(quote.submittedAt)}</Detail>}
              {quote.decidedBy && (
                <Detail label={quote.status === "REJECTED" ? "Rejected by" : "Approved by"}>
                  {quote.decidedBy.name}
                  <span className="block text-xs text-muted">{formatDateTime(quote.decidedAt)}</span>
                </Detail>
              )}
              <Detail label="Currency">SBD</Detail>
            </dl>
          </Card>

          {(permissions.copyToCart || permissions.cancel) && (
            <Card>
              <div className="space-y-4 p-5">
                {permissions.copyToCart && <CopyToCartForm quoteId={quote.id} />}
                {permissions.cancel && <CancelQuoteForm quoteId={quote.id} />}
              </div>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-2">
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
