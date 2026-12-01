import Image from "next/image";
import { cn } from "@/lib/utils";

/** Exceed "X" mark — used where space is tight (collapsed sidebar, mobile). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/exceed-icon.png"
      alt="Exceed"
      width={256}
      height={256}
      className={cn("size-9 shrink-0 object-contain", className)}
      priority
    />
  );
}

/**
 * Portal wordmark: the Exceed logo with the portal name underneath.
 * `compact` shows just the X mark; `inverted` is for dark brand panels.
 */
export function BrandMark({
  className,
  inverted = false,
  compact = false,
  size = "md",
}: {
  className?: string;
  inverted?: boolean;
  compact?: boolean;
  size?: "md" | "lg";
}) {
  if (compact) return <LogoMark className={className} />;
  return (
    <div className={cn("flex min-w-0 flex-col justify-center gap-1", className)}>
      <Image
        src="/brand/exceed-logo.png"
        alt="Exceed"
        width={720}
        height={149}
        className={cn("w-auto max-w-full object-contain object-left", size === "lg" ? "h-9" : "h-6")}
        priority
      />
      <p
        className={cn(
          "truncate font-medium uppercase tracking-[0.12em]",
          size === "lg" ? "text-xs" : "text-[11px]",
          inverted ? "text-white/75" : "text-muted",
        )}
      >
        SIG ICT Procurement
      </p>
    </div>
  );
}
