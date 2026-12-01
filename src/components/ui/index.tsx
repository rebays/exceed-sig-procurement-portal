import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// ---------- Button ----------
type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 whitespace-nowrap [&_svg]:shrink-0";
const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover",
  accent: "bg-accent text-accent-foreground shadow-sm hover:brightness-110",
  secondary: "bg-primary-soft text-primary hover:bg-primary-soft-border/60",
  outline: "border border-border bg-surface text-foreground shadow-sm hover:bg-surface-muted",
  ghost: "text-foreground hover:bg-surface-muted",
  danger: "bg-danger text-danger-foreground shadow-sm hover:brightness-110",
};
const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-sm [&_svg]:size-4",
  md: "h-10 px-4 text-sm [&_svg]:size-4",
  lg: "h-11 px-5 text-base [&_svg]:size-5",
  icon: "size-9 [&_svg]:size-4",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

// ---------- Form controls ----------
const control =
  "w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted/70 focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 disabled:bg-surface-muted disabled:opacity-70 aria-invalid:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-24 py-2", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "h-10 pr-8", className)} {...props} />;
}

// ---------- Layout ----------
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-border bg-surface shadow-soft", className)} {...props} />;
}

export function CardHeader({
  title,
  description,
  actions,
  icon: Icon,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {actions}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-sm text-muted">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** "← Back" style link used above page titles. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 hover:text-foreground">
      <ChevronLeft className="size-4" aria-hidden />
      {children}
    </Link>
  );
}

// ---------- Feedback ----------
type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "primary";
const tones: Record<Tone, string> = {
  neutral: "bg-surface-muted text-muted border-border",
  info: "bg-primary-soft text-primary border-primary-soft-border",
  primary: "bg-primary text-primary-foreground border-primary",
  success: "bg-accent-soft text-accent border-accent-soft-border",
  warning: "bg-warning-soft text-warning border-warning-soft-border",
  danger: "bg-danger-soft text-danger border-danger-soft-border",
};
const dots: Record<Tone, string> = {
  neutral: "bg-muted",
  info: "bg-primary",
  primary: "bg-primary-foreground",
  success: "bg-accent",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
  ...props
}: ComponentProps<"span"> & { tone?: Tone; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot && <span className={cn("size-1.5 rounded-full", dots[tone])} aria-hidden />}
      {children}
    </span>
  );
}

export function Alert({
  tone = "info",
  title,
  children,
  className,
  icon: Icon,
}: {
  tone?: Exclude<Tone, "primary">;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  icon?: LucideIcon;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm", tones[tone], className)}
    >
      {Icon && <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-0.5", "opacity-90")}>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-6" aria-hidden />
        </span>
      )}
      <p className="text-base font-medium">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  href,
  icon: Icon,
  tone = "info",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  icon?: LucideIcon;
  tone?: Exclude<Tone, "primary" | "neutral">;
}) {
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      </div>
      {Icon && (
        <span className={cn("flex size-10 items-center justify-center rounded-xl border", tones[tone])}>
          <Icon className="size-5" aria-hidden />
        </span>
      )}
    </div>
  );
  const cls = "block rounded-2xl border border-border bg-surface p-5 shadow-soft";
  return href ? (
    <Link href={href} className={cn(cls, "transition hover:-translate-y-0.5 hover:border-primary-soft-border hover:shadow-float")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// ---------- Tables ----------
export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full text-sm", className)} {...props} />
    </div>
  );
}
export const th =
  "border-b border-border bg-surface-muted/60 px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-muted";
export const td = "border-b border-border px-4 py-3 align-top";
/** Row hover style shared by list tables. */
export const tr = "transition-colors hover:bg-surface-muted/50";

// ---------- Pagination ----------
function PageLink({ href, children, label }: { href?: string; children: ReactNode; label: string }) {
  return href ? (
    <LinkButton variant="outline" size="sm" href={href} aria-label={label}>
      {children}
    </LinkButton>
  ) : (
    <Button variant="outline" size="sm" disabled aria-label={label}>
      {children}
    </Button>
  );
}

export function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
      <span className="text-muted">
        Page {page} of {pageCount}
      </span>
      <div className="flex gap-2">
        <PageLink href={page > 1 ? hrefFor(page - 1) : undefined} label="Previous page">
          <ChevronLeft aria-hidden /> Previous
        </PageLink>
        <PageLink href={page < pageCount ? hrefFor(page + 1) : undefined} label="Next page">
          Next <ChevronRight aria-hidden />
        </PageLink>
      </div>
    </nav>
  );
}

/** Builds a URL from a base path and params, dropping empty values and the default page=1. */
export function withParams(base: string, params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || (k === "page" && v === 1)) continue;
    sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Gold count bubble used for cart and approval counts. */
export function CountBadge({
  count,
  max = 99,
  size = "md",
  className,
}: {
  count: number;
  max?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-brand-gold font-bold text-brand-navy tabular-nums",
        size === "sm" ? "size-4 text-[10px]" : "min-w-5 px-1.5 py-px text-xs",
        className,
      )}
    >
      {count > max ? `${max}+` : count}
    </span>
  );
}

/** Keyboard shortcut hint, e.g. <Kbd>Ctrl K</Kbd>. */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "rounded-md border border-border bg-surface-muted px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
