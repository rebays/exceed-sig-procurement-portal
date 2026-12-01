import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { quoteService } from "@/server/services/quote.service";
import { formatMoney } from "@/domain/money";
import { ClipboardCheck } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Table, td, th, tr } from "@/components/ui";
import { QuickReviewButton } from "@/components/quotes/quick-review";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  const actor = await requirePagePermission("quote:decide");
  const pending = await quoteService.listPendingForApproval(actor);
  const totalCents = pending.filter((q) => q.canDecide).reduce((n, q) => n + q.totalCents, 0);

  return (
    <>
      <PageHeader
        title="Approvals"
        description="Quotations submitted by ICT officers awaiting internal procurement approval. Review and decide without leaving this page."
      />
      <Card>
        {pending.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="All caught up" description="New quotations submitted for approval will appear here." />
        ) : (
          <>
            <div className="border-b border-border px-5 py-3 text-sm text-muted">
              {pending.length} quotation{pending.length === 1 ? "" : "s"} pending · {formatMoney(totalCents)} awaiting your decision
            </div>
            <Table>
              <thead>
                <tr>
                  <th className={th}>Reference</th>
                  <th className={th}>Title</th>
                  <th className={th}>Requested by</th>
                  <th className={th}>Submitted</th>
                  <th className={`${th} text-right`}>Total</th>
                  <th className={th}>
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pending.map((q) => (
                  <tr key={q.id} className={tr}>
                    <td className={td}>
                      <Link href={`/quotes/${q.id}`} className="font-medium text-primary hover:underline">
                        {q.reference}
                      </Link>
                      <p className="text-xs text-muted">Valid until {formatDate(q.validUntil)}</p>
                    </td>
                    <td className={td}>{q.title}</td>
                    <td className={td}>
                      {q.createdByName}
                      {q.createdByDepartment && <p className="text-xs text-muted">{q.createdByDepartment}</p>}
                    </td>
                    <td className={td}>{formatDateTime(q.submittedAt)}</td>
                    <td className={`${td} text-right font-medium tabular-nums`}>{formatMoney(q.totalCents)}</td>
                    <td className={`${td} text-right`}>
                      {q.expired ? (
                        <Badge>Expired</Badge>
                      ) : q.canDecide ? (
                        <QuickReviewButton quoteId={q.id} reference={q.reference} />
                      ) : (
                        <Badge tone="neutral" title="You cannot approve a quote you raised">
                          Your request
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}
      </Card>
    </>
  );
}
