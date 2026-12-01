"use client";

import type { ReactNode } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Slide-over panel (Radix Dialog): focus trap, Esc/overlay to close and focus
 * return are handled by Radix.
 */
export function Sheet({
  open,
  onOpenChange,
  side = "right",
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right";
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <Dialog.Content
          // No description: opt out of Radix aria-describedby rather than repeating the title.
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-y-2 z-50 flex w-[min(100vw-1rem,28rem)] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-float focus:outline-none",
            side === "right" ? "right-2 data-[state=open]:animate-slide-in-right" : "left-2 data-[state=open]:animate-slide-in-left",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-0.5 text-sm text-muted">{description}</Dialog.Description>}
            </div>
            <Dialog.Close className="-mr-1 rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground" aria-label="Close">
              <X className="size-5" aria-hidden />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="max-h-[60vh] overflow-y-auto border-t border-border bg-surface-muted/40 px-5 py-4">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
