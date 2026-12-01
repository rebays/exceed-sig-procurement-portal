import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui";
import { QUOTE_STATUS_LABEL, type QuoteStatus } from "@/domain/quote-state";
import { ORDER_PROGRESS, ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-state";
import { AVAILABILITY_LABEL, type Availability } from "@/domain/catalogue";
import { cn, formatDateTime } from "@/lib/utils";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const QUOTE_TONE: Record<QuoteStatus, Tone> = {
  DRAFT: "neutral",
  PENDING_APPROVAL: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  EXPIRED: "neutral",
  CANCELLED: "neutral",
  CONVERTED: "info",
};

const ORDER_TONE: Record<OrderStatus, Tone> = {
  SUBMITTED: "warning",
  PROCESSING: "info",
  ORDERED_FROM_SUPPLIER: "info",
  SHIPPED: "info",
  DELIVERED: "success",
  CANCELLED: "danger",
};

const AVAILABILITY_TONE: Record<Availability, Tone> = {
  IN_STOCK: "success",
  LOW_STOCK: "warning",
  ON_ORDER: "info",
  OUT_OF_STOCK: "danger",
};

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <Badge tone={QUOTE_TONE[status]} dot>
      {QUOTE_STATUS_LABEL[status]}
    </Badge>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={ORDER_TONE[status]} dot>
      {ORDER_STATUS_LABEL[status]}
    </Badge>
  );
}

export function AvailabilityBadge({ availability }: { availability: Availability }) {
  return (
    <Badge tone={AVAILABILITY_TONE[availability]} dot className="bg-surface/90 backdrop-blur">
      {AVAILABILITY_LABEL[availability]}
    </Badge>
  );
}

type Step = { label: string; state: "done" | "current" | "todo" | "failed" };

/** Horizontal stepper with numbered / ticked circles joined by a line. */
function Stepper({ steps, label }: { steps: Step[]; label: string }) {
  return (
    <ol className="flex items-start" aria-label={label}>
      {steps.map((s, i) => (
        <li
          key={s.label}
          className="flex flex-1 flex-col items-center gap-2 text-center last:flex-none sm:last:flex-1"
          aria-current={s.state === "current" ? "step" : undefined}
        >
          <div className="flex w-full items-center">
            <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : s.state === "todo" ? "bg-border" : "bg-accent")} />
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold",
                s.state === "done" && "border-accent bg-accent text-accent-foreground",
                s.state === "current" && "border-primary bg-primary-soft text-primary ring-4 ring-primary-soft",
                s.state === "todo" && "border-border bg-surface text-muted",
                s.state === "failed" && "border-danger bg-danger text-danger-foreground",
              )}
              aria-hidden
            >
              {s.state === "done" ? <Check className="size-4" /> : s.state === "failed" ? <X className="size-4" /> : i + 1}
            </span>
            <span
              className={cn(
                "h-0.5 flex-1",
                i === steps.length - 1 ? "bg-transparent" : steps[i + 1].state === "todo" ? "bg-border" : "bg-accent",
              )}
            />
          </div>
          <span
            className={cn(
              "px-1 text-xs leading-tight",
              s.state === "todo" ? "text-muted" : "font-medium text-foreground",
              s.state === "failed" && "text-danger",
            )}
          >
            <span className="sr-only">
              {s.state === "done" ? "Completed: " : s.state === "failed" ? "Stopped: " : s.state === "current" ? "Current: " : "Upcoming: "}
            </span>
            {s.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

const QUOTE_FLOW = ["Draft", "Pending approval", "Approved", "Ordered"] as const;

/** Where a quote is in the approval workflow. */
export function QuoteProgress({ status }: { status: QuoteStatus }) {
  const index: Record<QuoteStatus, number> = {
    DRAFT: 0,
    PENDING_APPROVAL: 1,
    APPROVED: 2,
    CONVERTED: 3,
    REJECTED: 2,
    EXPIRED: 1,
    CANCELLED: 1,
  };
  const at = index[status];
  const failed = status === "REJECTED" || status === "EXPIRED" || status === "CANCELLED";
  const steps: Step[] = QUOTE_FLOW.map((label, i) => {
    if (failed && i === at) return { label: QUOTE_STATUS_LABEL[status], state: "failed" };
    if (i < at || (status === "CONVERTED" && i === at)) return { label, state: "done" };
    if (i === at && !failed) return { label, state: "current" };
    return { label, state: "todo" };
  });
  return <Stepper steps={steps} label="Quote progress" />;
}

/** Order fulfilment tracker. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const cancelled = status === "CANCELLED";
  const current = ORDER_PROGRESS.indexOf(status);
  const steps: Step[] = ORDER_PROGRESS.map((s, i) => ({
    label: ORDER_STATUS_LABEL[s],
    state: cancelled ? "todo" : i < current || s === "DELIVERED" && i === current ? "done" : i === current ? "current" : "todo",
  }));
  if (cancelled) steps.push({ label: "Cancelled", state: "failed" });
  return <Stepper steps={steps} label="Order progress" />;
}

type TimelineEvent = {
  id: number;
  toStatus: string;
  label: string;
  createdAt: Date;
  actor: { name: string } | null;
  note: string | null;
};

export function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="relative space-y-5 border-l-2 border-border pl-6">
      {events.map((e, i) => (
        <li key={e.id} className="relative">
          <span
            className={cn(
              "absolute -left-[31px] top-0.5 size-3.5 rounded-full border-[3px] border-surface",
              i === events.length - 1 ? "bg-primary ring-4 ring-primary-soft" : "bg-border-strong",
            )}
          />
          <p className="text-sm font-medium">{e.label}</p>
          <p className="text-xs text-muted">
            {formatDateTime(e.createdAt)}
            {e.actor ? ` · ${e.actor.name}` : " · System"}
          </p>
          {e.note && <p className="mt-2 whitespace-pre-line rounded-lg bg-surface-muted px-3 py-2 text-sm">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
