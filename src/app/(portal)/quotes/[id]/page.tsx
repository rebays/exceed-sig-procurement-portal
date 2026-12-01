import type { Metadata } from "next";
import Link from "next/link";
import { requirePageActor } from "@/server/auth/session";
import { quoteService } from "@/server/services/quote.service";
import { orNotFound } from "@/server/page-helpers";
import { QUOTE_STATUS_LABEL } from "@/domain/quote-state";
import { ORDER_STATUS_LABEL } from "@/domain/order-state";
import { formatMoney } from "@/domain/money";
import { AlertTriangle, CircleX, Download, FileText, History, PackageCheck } from "lucide-react";
import { Alert, BackLink, Card, CardHeader, LinkButton, PageHeader, Table, td, th } from "@/components/ui";
import { QuoteProgress, QuoteStatusBadge, Timeline } from "@/components/status";
import { ReorderButton } from "@/components/quotes/reorder-button";
import { TotalsPanel } from "@/components/totals";
import { formatDate, formatDateTime } from "@/lib/utils";
import { CancelQuoteForm, DecisionForm, SubmitForApprovalForm, SubmitOrderForm } from "./quote-actions";

export const metadata: Metadata = { title: "Quote" };

export default async function QuoteDetailPage({ params }: PageProps<"/quotes/[id]">) {
  const actor = await requirePageActor();
  const { id } = await params;
  const { quote, permissions } = await orNotFound(quoteService.get(actor, id));

  return (
    <>
      <PageHeader
        eyebrow={<BackLink href="/quotes">Quotations</BackLink>}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {quote.reference} <QuoteStatusBadge status={quote.status} />
          </span>
        }
        description={quote.title}
        actions={
          <>
            {permissions.reorder && <ReorderButton quoteId={quote.id} size="md" />}
            <LinkButton href={`/api/quotes/${quote.id}/pdf`} variant="outline" target="_blank" prefetch={false}>
              <Download aria-hidden /> PDF
            </LinkButton>
          </>
        }
      />

      <Card className="mb-6 px-5 py-4">
        <QuoteProgress status={quote.status} />
      </Card>

      {quote.status === "REJECTED" && (
        <Alert tone="danger" icon={CircleX} className="mb-6" title={`Rejected by ${quote.decidedBy?.name ?? "approver"}`}>
          {quote.decisionComment}
        </Alert>
      )}
      {quote.status === "EXPIRED" && (
        <Alert tone="warning" icon={AlertTriangle} className="mb-6" title="This quote has expired">
          Use Reorder to put the items back in your cart and generate a new quote at current prices.
        </Alert>
      )}
      {quote.order && (
        <Alert tone="info" icon={PackageCheck} className="mb-6" title={`Purchase order ${quote.order.reference}`}>
          Status: {ORDER_STATUS_LABEL[quote.order.status]} ·{" "}
          <Link href={`/orders/${quote.order.id}`} className="font-medium underline">
            Track order
          </Link>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader icon={FileText} title="Quoted items" description="Prices are a snapshot taken when the quote was generated." />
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
            <CardHeader icon={History} title="History" />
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

        {/* On small screens the action panel comes first so it is never missed. */}
        <aside className="order-first space-y-6 lg:order-none">
          {(permissions.submit || permissions.decide || permissions.convert) && (
            <Card className="border-primary-soft-border ring-4 ring-primary-soft">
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

          {permissions.cancel && (
            <Card className="p-5">
              <CancelQuoteForm quoteId={quote.id} />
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
