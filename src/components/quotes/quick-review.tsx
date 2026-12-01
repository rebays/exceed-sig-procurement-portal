"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, ExternalLink, Loader2 } from "lucide-react";
import type { QuoteReviewPayload } from "@/app/api/quotes/[id]/review/route";
import { Sheet } from "@/components/ui/sheet";
import { Alert, Button } from "@/components/ui";
import { TotalsPanel } from "@/components/totals";
import { formatMoney } from "@/domain/money";
import { formatDate, formatDateTime } from "@/lib/utils";
import { DecisionForm } from "./decision-form";

/**
 * Review button for the approvals list: opens a side panel with the quote's
 * items, totals and justification, and lets the approver decide without
 * leaving the list.
 */
export function QuickReviewButton({ quoteId, reference }: { quoteId: string; reference: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<QuoteReviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch(`/api/quotes/${quoteId}/review`, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 404 ? "This quote is no longer available." : "Could not load the quote.");
        setData((await r.json()) as QuoteReviewPayload);
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [open, quoteId]);

  return (
    <>
      <Button
        size="sm"
        onClick={() => {
          setError(null);
          setData(null); // never show a previous load while refetching
          setOpen(true);
        }}
        aria-haspopup="dialog"
      >
        <Eye aria-hidden /> Review
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={`Review ${reference}`}
        description={data?.title}
        className="w-[min(100vw-1rem,34rem)]"
        footer={
          data?.canDecide ? (
            <DecisionForm quoteId={quoteId} idPrefix={`qr-${quoteId}`} onDone={() => setOpen(false)} />
          ) : data ? (
            <p className="text-sm text-muted">You can’t decide on this quote (it may be your own request or already decided).</p>
          ) : undefined
        }
      >
        <div className="space-y-5 p-5">
          {error && <Alert tone="danger">{error}</Alert>}
          {!data && !error && (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Loading quote…
            </div>
          )}
          {data && (
            <>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="col-span-2 rounded-xl bg-surface-muted p-3">
                  <dt className="text-xs text-muted">Requested by</dt>
                  <dd className="font-medium">{data.requester.name}</dd>
                  <dd className="text-xs text-muted">
                    {[data.requester.position, data.requester.department].filter(Boolean).join(", ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Submitted</dt>
                  <dd>{formatDateTime(data.submittedAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Valid until</dt>
                  <dd>{formatDate(data.validUntil)}</dd>
                </div>
                {data.costCentre && (
                  <div className="col-span-2">
                    <dt className="text-xs text-muted">Cost centre</dt>
                    <dd>{data.costCentre}</dd>
                  </div>
                )}
              </dl>

              {data.justification && (
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Justification</p>
                  <p className="whitespace-pre-line rounded-xl border border-border p-3 text-sm">{data.justification}</p>
                </div>
              )}

              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">{data.items.length} line items</p>
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {data.items.map((i) => (
                    <li key={i.id} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium leading-snug">{i.name}</p>
                        <p className="text-xs text-muted">
                          {i.quantity} × {formatMoney(i.unitPriceCents)} · {i.brand}
                        </p>
                      </div>
                      <p className="font-medium tabular-nums">{formatMoney(i.lineTotalCents)}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <TotalsPanel
                subtotalCents={data.subtotalCents}
                gstCents={data.gstCents}
                totalCents={data.totalCents}
                gstBps={data.gstBps}
              />

              <Link href={`/quotes/${data.id}`} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                Open full quote <ExternalLink className="size-3.5" aria-hidden />
              </Link>
            </>
          )}
        </div>
      </Sheet>
    </>
  );
}
