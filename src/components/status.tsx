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
  return <Badge tone={QUOTE_TONE[status]}>{QUOTE_STATUS_LABEL[status]}</Badge>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={ORDER_TONE[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
}

export function AvailabilityBadge({ availability }: { availability: Availability }) {
  return <Badge tone={AVAILABILITY_TONE[availability]}>{AVAILABILITY_LABEL[availability]}</Badge>;
}

/** Horizontal tracking stepper for an order's happy path. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const cancelled = status === "CANCELLED";
  const current = ORDER_PROGRESS.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label="Order progress">
      {ORDER_PROGRESS.map((step, i) => {
        const done = !cancelled && i <= current;
        return (
          <li key={step} className="flex flex-col gap-2">
            <span className={cn("h-1.5 rounded-full", done ? "bg-accent" : "bg-border", cancelled && "bg-danger/30")} />
            <span className={cn("text-xs", done ? "font-medium text-foreground" : "text-muted")}>
              {ORDER_STATUS_LABEL[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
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
    <ol className="relative space-y-5 border-l border-border pl-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-surface bg-primary" />
          <p className="text-sm font-medium">{e.label}</p>
          <p className="text-xs text-muted">
            {formatDateTime(e.createdAt)}
            {e.actor ? ` · ${e.actor.name}` : " · System"}
          </p>
          {e.note && <p className="mt-1 whitespace-pre-line rounded bg-surface-muted px-3 py-2 text-sm">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
