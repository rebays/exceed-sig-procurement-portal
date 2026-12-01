"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, Trash2 } from "lucide-react";
import type { CartLine } from "@/server/services/cart.service";
import { removeFromCartAction, updateCartQuantityAction } from "@/server/actions/cart.actions";
import { formatMoney } from "@/domain/money";
import { QtyStepper } from "@/components/ui/qty-stepper";
import { ProductImage } from "@/components/product-image";
import { useCart } from "./cart-provider";
import { cn } from "@/lib/utils";

const DEBOUNCE_MS = 450;

function formData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

function saveQuantity(productId: string, quantity: number) {
  return updateCartQuantityAction(null, formData({ productId, quantity: String(quantity) }));
}

/**
 * One cart line with a debounced quantity stepper.
 *
 * - The stepper updates instantly; the server is called once clicking stops.
 * - While an edit is unsaved ("dirty") the line ignores server values, so a
 *   revalidation from an earlier save can't overwrite newer clicks.
 * - Unsaved lines are counted in the cart context, which keeps the quote
 *   buttons disabled until the server has every quantity.
 * - If the line unmounts (drawer closed, navigation) a pending save is sent
 *   immediately rather than dropped.
 */
function CartLineRow({ line, compact }: { line: CartLine; compact?: boolean }) {
  const { trackUnsaved } = useCart();
  const [qty, setQty] = useState(line.quantity);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestQty = useRef(line.quantity);
  const editSeq = useRef(0);
  const serverQty = useRef(line.quantity);

  useEffect(() => {
    serverQty.current = line.quantity;
  }, [line.quantity]);

  // Follow the server once there are no unsaved edits (adjusting state during render).
  if (!dirty && qty !== line.quantity) setQty(line.quantity);

  // Count this line as unsaved while dirty.
  useEffect(() => {
    if (!dirty) return;
    trackUnsaved(1);
    return () => trackUnsaved(-1);
  }, [dirty, trackUnsaved]);

  // Flush instead of dropping a pending save when the line unmounts.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        void saveQuantity(line.productId, latestQty.current);
      }
    },
    [line.productId],
  );

  function changeQty(next: number) {
    setQty(next);
    setDirty(true);
    latestQty.current = next;
    const seq = ++editSeq.current;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      startTransition(async () => {
        const res = await saveQuantity(line.productId, next);
        if (!res.ok) toast.error(res.error);
        // Only the latest edit may mark the line clean.
        if (seq === editSeq.current) {
          if (!res.ok) setQty(serverQty.current);
          setDirty(false);
        }
      });
    }, DEBOUNCE_MS);
  }

  function remove() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    startTransition(async () => {
      const res = await removeFromCartAction(null, formData({ productId: line.productId }));
      if (res.ok) toast.success(`${line.name} removed`);
      else toast.error(res.error);
    });
  }

  return (
    <li className={cn("flex gap-3 py-3 transition-opacity", pending && "opacity-60", line.unavailable && "opacity-80")}>
      <ProductImage src={line.imageUrl} alt="" className={cn("shrink-0 rounded-xl", compact ? "size-14" : "size-16")} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/catalogue/${line.slug}`} className="line-clamp-2 text-sm font-medium leading-snug hover:text-primary">
              {line.name}
            </Link>
            <p className="mt-0.5 text-xs text-muted">
              {line.brand} · {formatMoney(line.unitPriceCents)} each
            </p>
          </div>
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="rounded-md p-1 text-muted hover:bg-danger-soft hover:text-danger"
            aria-label={`Remove ${line.name}`}
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
        {line.unavailable ? (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-warning">
            <AlertTriangle className="size-3.5" aria-hidden /> No longer available — remove to continue
          </p>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-2">
            <QtyStepper size="sm" value={qty} onChange={changeQty} label={`Quantity of ${line.name}`} />
            <p className="text-sm font-semibold tabular-nums">{formatMoney(line.unitPriceCents * qty)}</p>
          </div>
        )}
      </div>
    </li>
  );
}

export function CartLines({ lines, compact }: { lines: CartLine[]; compact?: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {lines.map((l) => (
        <CartLineRow key={l.productId} line={l} compact={compact} />
      ))}
    </ul>
  );
}
