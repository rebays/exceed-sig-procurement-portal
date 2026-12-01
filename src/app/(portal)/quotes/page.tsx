import type { Metadata } from "next";
import Link from "next/link";
import { requirePageActor } from "@/server/auth/session";
import { quoteService } from "@/server/services/quote.service";
import { QUOTE_STATUSES, QUOTE_STATUS_LABEL, type QuoteStatus } from "@/domain/quote-state";
import { can } from "@/domain/roles";
import { formatMoney } from "@/domain/money";
import { FileText, Plus } from "lucide-react";
import { Button, Card, EmptyState, Input, LinkButton, PageHeader, Pagination, Table, td, th, tr, withParams } from "@/components/ui";
import { ReorderButton } from "@/components/quotes/reorder-button";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { QuoteStatusBadge } from "@/components/status";
import { formatDate, pageParam, param } from "@/lib/utils";

export const metadata: Metadata = { title: "Quotes" };

export default async function QuotesPage({ searchParams }: PageProps<"/quotes">) {
  const actor = await requirePageActor();
  const sp = await searchParams;
  const statusRaw = param(sp.status);
  const status = QUOTE_STATUSES.includes(statusRaw as QuoteStatus) ? (statusRaw as QuoteStatus) : undefined;
  const q = param(sp.q) ?? "";
  const scope = param(sp.scope) === "mine" ? "mine" : "all";
  const page = pageParam(sp.page);

  const result = await quoteService.list(actor, { status, q, scope, page });
  const canReorder = can(actor.role, "cart:manage");
  const href = (o: Record<string, string | number | undefined>) =>
    withParams("/quotes", { status, q, scope: scope === "mine" ? "mine" : undefined, ...o });

  return (
    <>
      <PageHeader
        title="Quotations"
        description={
          result.seesAll && scope === "all"
            ? "All quotations raised in the portal."
            : "Quotations you have generated for procurement approval."
        }
        actions={
          can(actor.role, "cart:manage") ? (
            <LinkButton href="/catalogue">
              <Plus aria-hidden /> New quote
            </LinkButton>
          ) : undefined
        }
      />

      <Card>
        <form className="flex flex-wrap gap-2 border-b border-border p-4" role="search">
          <Input name="q" defaultValue={q} placeholder="Search reference, title or officer…" aria-label="Search quotes" className="min-w-0 flex-1 basis-60" />
          <AutoSubmitSelect name="status" defaultValue={status ?? ""} aria-label="Status" className="w-auto">
            <option value="">All statuses</option>
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {QUOTE_STATUS_LABEL[s]}
              </option>
            ))}
          </AutoSubmitSelect>
          {result.seesAll && can(actor.role, "quote:create") && (
            <AutoSubmitSelect name="scope" defaultValue={scope} aria-label="Scope" className="w-auto">
              <option value="all">Everyone&apos;s quotes</option>
              <option value="mine">My quotes</option>
            </AutoSubmitSelect>
          )}
          <Button type="submit" variant="secondary">
            Filter
          </Button>
        </form>

        {result.rows.length === 0 ? (
          <EmptyState icon={FileText} title="No quotations found" description="Generate a quote from your cart to get started." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>Reference</th>
                <th className={th}>Title</th>
                {result.seesAll && <th className={th}>Raised by</th>}
                <th className={th}>Valid until</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Total (incl. GST)</th>
                {canReorder && (
                  <th className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => (
                <tr key={r.id} className={tr}>
                  <td className={td}>
                    <Link href={`/quotes/${r.id}`} className="font-medium text-primary hover:underline">
                      {r.reference}
                    </Link>
                    <p className="text-xs text-muted">{formatDate(r.createdAt)}</p>
                  </td>
                  <td className={td}>{r.title}</td>
                  {result.seesAll && (
                    <td className={td}>
                      {r.createdByName}
                      {r.createdByDepartment && <p className="text-xs text-muted">{r.createdByDepartment}</p>}
                    </td>
                  )}
                  <td className={td}>{formatDate(r.validUntil)}</td>
                  <td className={td}>
                    <QuoteStatusBadge status={r.displayStatus} />
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{formatMoney(r.totalCents)}</td>
                  {canReorder && (
                    <td className={`${td} text-right`}>
                      <ReorderButton quoteId={r.id} variant="ghost" />
                    </td>
                  )}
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
