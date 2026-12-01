import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FilePen,
  FileText,
  Hourglass,
  PackageCheck,
  Store,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { requirePageActor } from "@/server/auth/session";
import { dashboardService } from "@/server/services/dashboard.service";
import { can, ROLE_LABEL } from "@/domain/roles";
import { formatMoney } from "@/domain/money";
import { Card, CardHeader, EmptyState, LinkButton, Stat, Table, td, th, tr } from "@/components/ui";
import { OrderStatusBadge, QuoteStatusBadge } from "@/components/status";
import { ReorderButton } from "@/components/quotes/reorder-button";
import { formatDate } from "@/lib/utils";

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-AU", { hour: "numeric", hour12: false, timeZone: "Pacific/Guadalcanal" }).format(new Date()),
  );
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/** Prominent "you have something to do" card. */
function ActionCard({
  href,
  icon: Icon,
  title,
  description,
  tone,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  tone: "primary" | "accent" | "warning";
}) {
  const tones = {
    primary: "from-primary/12 border-primary-soft-border text-primary",
    accent: "from-accent/12 border-accent-soft-border text-accent",
    warning: "from-warning/12 border-warning-soft-border text-warning",
  };
  return (
    <Link
      href={href}
      className={`group flex items-center gap-4 rounded-2xl border bg-gradient-to-br to-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-float ${tones[tone]}`}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface shadow-sm">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">{title}</span>
        <span className="block text-sm text-muted">{description}</span>
      </span>
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

export default async function DashboardPage() {
  const actor = await requirePageActor();
  const s = await dashboardService.summary(actor);
  const isAdmin = actor.role === "ADMIN";
  const canBuy = can(actor.role, "cart:manage");
  const scope = s.scopeToSelf ? "Your" : "All";

  const actions: React.ComponentProps<typeof ActionCard>[] = [];
  if (actor.role === "APPROVER" && s.quotes.pending > 0) {
    actions.push({
      href: "/approvals",
      icon: ClipboardCheck,
      title: `${s.quotes.pending} quote${s.quotes.pending === 1 ? "" : "s"} awaiting approval`,
      description: "Review and decide from the approvals queue",
      tone: "warning",
    });
  }
  if (canBuy && s.quotes.approved > 0) {
    actions.push({
      href: "/quotes?status=APPROVED",
      icon: CheckCircle2,
      title: `${s.quotes.approved} approved quote${s.quotes.approved === 1 ? "" : "s"} ready to order`,
      description: "Submit them to Exceed as purchase orders",
      tone: "accent",
    });
  }
  if (canBuy && s.quotes.draft > 0) {
    actions.push({
      href: "/quotes?status=DRAFT",
      icon: FilePen,
      title: `${s.quotes.draft} draft quote${s.quotes.draft === 1 ? "" : "s"}`,
      description: "Submit for approval when you're ready",
      tone: "primary",
    });
  }
  if (isAdmin && s.orders.awaitingFulfilment > 0) {
    actions.push({
      href: "/orders?status=SUBMITTED",
      icon: Truck,
      title: `${s.orders.awaitingFulfilment} new order${s.orders.awaitingFulfilment === 1 ? "" : "s"} to process`,
      description: "Start processing and place them with Harvey Norman",
      tone: "warning",
    });
  }

  return (
    <>
      {/* Hero */}
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-brand-hero p-6 text-white shadow-float sm:p-8">
        <div aria-hidden className="absolute -right-16 -top-24 size-72 rounded-full bg-brand-green/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-10 right-24 h-1.5 w-96 -rotate-12 rounded-full bg-brand-gold/70" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-white/70">{ROLE_LABEL[actor.role]}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              {greeting()}, {actor.name.split(" ")[0]}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-white/80">
              {isAdmin
                ? "Manage the catalogue and fulfil procurement orders from the SIG ICT Services Department."
                : "Find ICT products, send quotes for approval in one step and track every order to delivery."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canBuy && (
              <LinkButton href="/catalogue" className="bg-white text-brand-navy hover:bg-white/90">
                <Store aria-hidden /> Start a quote
              </LinkButton>
            )}
            {isAdmin && (
              <LinkButton href="/orders?status=SUBMITTED" className="bg-white text-brand-navy hover:bg-white/90">
                <Truck aria-hidden /> Orders to fulfil
              </LinkButton>
            )}
          </div>
        </div>
      </section>

      {actions.length > 0 && (
        <section aria-label="Needs your attention" className="mb-6 grid gap-4 md:grid-cols-2">
          {actions.map((a) => (
            <ActionCard key={a.href} {...a} />
          ))}
        </section>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {isAdmin ? (
          <>
            <Stat icon={Truck} tone="warning" label="New orders" value={s.orders.awaitingFulfilment} href="/orders?status=SUBMITTED" />
            <Stat icon={PackageCheck} label="Open orders" value={s.orders.open} href="/orders" />
            <Stat icon={Hourglass} tone="warning" label="Quotes pending approval" value={s.quotes.pending} href="/quotes?status=PENDING_APPROVAL" />
            <Stat icon={Wallet} tone="success" label="Order value" value={formatMoney(s.orders.committedCents)} hint="Excluding cancelled" />
          </>
        ) : (
          <>
            <Stat icon={FilePen} label={`${scope} drafts`} value={s.quotes.draft} href="/quotes?status=DRAFT" />
            <Stat
              icon={Hourglass}
              tone="warning"
              label="Pending approval"
              value={s.quotes.pending}
              href={actor.role === "APPROVER" ? "/approvals" : "/quotes?status=PENDING_APPROVAL"}
            />
            <Stat icon={CheckCircle2} tone="success" label="Ready to order" value={s.quotes.approved} href="/quotes?status=APPROVED" />
            <Stat icon={Truck} label={`${scope} open orders`} value={s.orders.open} href="/orders" hint={`${s.orders.delivered} delivered`} />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            icon={FileText}
            title={isAdmin ? "Latest quotes" : "Your recent quotes"}
            actions={
              <Link className="text-sm font-medium text-primary hover:underline" href="/quotes">
                View all
              </Link>
            }
          />
          {s.recentQuotes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No quotes yet"
              description="Add products to your cart and generate a quote for approval."
              action={canBuy ? <LinkButton href="/catalogue">Browse catalogue</LinkButton> : undefined}
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th className={th}>Quote</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Total</th>
                  {canBuy && (
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {s.recentQuotes.map((q) => (
                  <tr key={q.id} className={tr}>
                    <td className={td}>
                      <Link href={`/quotes/${q.id}`} className="font-medium text-primary hover:underline">
                        {q.reference}
                      </Link>
                      <p className="line-clamp-1 text-xs text-muted">
                        {q.title} · {formatDate(q.createdAt)}
                      </p>
                    </td>
                    <td className={td}>
                      <QuoteStatusBadge status={q.status} />
                    </td>
                    <td className={`${td} text-right tabular-nums`}>{formatMoney(q.totalCents)}</td>
                    {canBuy && (
                      <td className={`${td} text-right`}>
                        <ReorderButton quoteId={q.id} variant="ghost" />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader
            icon={Truck}
            title={s.scopeToSelf ? "Your recent orders" : "Latest orders"}
            actions={
              <Link className="text-sm font-medium text-primary hover:underline" href="/orders">
                View all
              </Link>
            }
          />
          {s.recentOrders.length === 0 ? (
            <EmptyState icon={Truck} title="No orders yet" description="Approved quotes can be submitted as purchase orders." />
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
                  <tr key={o.id} className={tr}>
                    <td className={td}>
                      <Link href={`/orders/${o.id}`} className="font-medium text-primary hover:underline">
                        {o.reference}
                      </Link>
                      <p className="line-clamp-1 text-xs text-muted">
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
    </>
  );
}
