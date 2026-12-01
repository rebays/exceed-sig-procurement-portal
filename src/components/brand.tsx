import { cn } from "@/lib/utils";

/** Square logo mark: navy tile with the Solomon Islands flag diagonal. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9 shrink-0", className)} aria-hidden>
      <rect width="40" height="40" rx="10" fill="#0b3a6b" />
      <path d="M0 40 L40 0 L40 6 L6 40 Z" fill="#e6b800" />
      <path d="M6 40 L40 6 L40 30 Q40 40 30 40 Z" fill="#1f7a4d" />
      <text x="8" y="22" fontSize="13" fontWeight="700" fill="#ffffff" fontFamily="system-ui, sans-serif">
        Ex
      </text>
    </svg>
  );
}

/** Portal wordmark: Exceed Enterprise × SIG ICT Services. */
export function BrandMark({
  className,
  inverted = false,
  compact = false,
}: {
  className?: string;
  inverted?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className={cn("truncate text-sm font-semibold", inverted ? "text-white" : "text-foreground")}>SIG ICT Procurement</p>
          <p className={cn("truncate text-xs", inverted ? "text-white/75" : "text-muted")}>by Exceed Enterprise Limited</p>
        </div>
      )}
    </div>
  );
}
