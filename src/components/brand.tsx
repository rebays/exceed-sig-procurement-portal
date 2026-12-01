import { cn } from "@/lib/utils";

/** Portal wordmark: Exceed Enterprise × SIG ICT Services. */
export function BrandMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden>
        <rect width="40" height="40" rx="8" fill={inverted ? "#ffffff" : "#0b3a6b"} />
        <path d="M0 40 L40 0 L40 6 L6 40 Z" fill="#e6b800" />
        <path d="M6 40 L40 6 L40 40 Z" fill="#1f7a4d" />
        <text x="9" y="22" fontSize="13" fontWeight="700" fill={inverted ? "#0b3a6b" : "#ffffff"} fontFamily="system-ui, sans-serif">
          Ex
        </text>
      </svg>
      <div className="leading-tight">
        <p className={cn("text-sm font-semibold", inverted ? "text-white" : "text-foreground")}>SIG ICT Procurement</p>
        <p className={cn("text-xs", inverted ? "text-white/75" : "text-muted")}>by Exceed Enterprise Limited</p>
      </div>
    </div>
  );
}
