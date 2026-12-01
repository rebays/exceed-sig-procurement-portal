"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_LINE_QUANTITY } from "@/domain/pricing";
import { cn } from "@/lib/utils";

/** Controlled −/+ quantity input, clamped to 1..999 (min can be 0 to allow removal). */
export function QtyStepper({
  value,
  onChange,
  min = 1,
  max = MAX_LINE_QUANTITY,
  label,
  size = "md",
  disabled,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Accessible name, e.g. "Quantity of HP ProBook". */
  label: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? Math.trunc(n) : min));
  const h = size === "sm" ? "h-8" : "h-10";
  const btn = cn(
    "flex items-center justify-center text-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-40",
    size === "sm" ? "w-7" : "w-9",
  );
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-stretch overflow-hidden rounded-lg border border-border bg-surface shadow-sm focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30",
        h,
        className,
      )}
    >
      <button
        type="button"
        className={btn}
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        onFocus={(e) => e.currentTarget.select()}
        className="w-10 border-x border-border bg-transparent text-center text-sm tabular-nums [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        className={btn}
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
