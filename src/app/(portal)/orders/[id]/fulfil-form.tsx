"use client";

import { ArrowRight, Ban } from "lucide-react";
import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Input, Textarea } from "@/components/ui";
import { advanceOrderAction } from "@/server/actions/order.actions";
import { ORDER_ACTION_LABEL, ORDER_STATUS_LABEL, type OrderAction, type OrderStatus } from "@/domain/order-state";

type Option = { action: OrderAction; to: OrderStatus };

/**
 * Exceed fulfilment controls: one primary "next step" button (with the
 * reference field that step needs), and cancellation tucked away separately.
 */
export function FulfilForm({ orderId, options }: { orderId: string; options: Option[] }) {
  const next = options.find((o) => o.action !== "CANCEL");
  const cancel = options.find((o) => o.action === "CANCEL");

  return (
    <div className="space-y-5">
      {next && (
        <ActionForm action={advanceOrderAction} className="space-y-3">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="toStatus" value={next.to} />
          <p className="text-sm text-muted">
            Next step: <span className="font-medium text-foreground">{ORDER_STATUS_LABEL[next.to]}</span>
          </p>
          {next.action === "PLACE_WITH_SUPPLIER" && (
            <Field label="Harvey Norman order / invoice ref" name="supplierRef">
              <Input id="supplierRef" name="supplierRef" maxLength={100} placeholder="e.g. HN-PO-558213" />
            </Field>
          )}
          {next.action === "SHIP" && (
            <Field label="Tracking / consignment ref" name="trackingRef">
              <Input id="trackingRef" name="trackingRef" maxLength={100} />
            </Field>
          )}
          <Field label="Note to officer (optional)" name="note" id="advance-note">
            <Textarea id="advance-note" name="note" rows={2} maxLength={1000} />
          </Field>
          <SubmitButton className="w-full" size="lg" pendingText="Updating…">
            {ORDER_ACTION_LABEL[next.action]} <ArrowRight aria-hidden />
          </SubmitButton>
        </ActionForm>
      )}

      {cancel && (
        <details className="border-t border-border pt-4">
          <summary className="flex cursor-pointer items-center gap-1.5 text-sm text-danger hover:underline">
            <Ban className="size-4" aria-hidden /> Cancel this order…
          </summary>
          <ActionForm action={advanceOrderAction} className="mt-3 space-y-3">
            <input type="hidden" name="orderId" value={orderId} />
            <input type="hidden" name="toStatus" value={cancel.to} />
            <Field label="Reason for cancellation" name="note" id="cancel-note">
              <Textarea id="cancel-note" name="note" rows={2} maxLength={1000} required />
            </Field>
            <SubmitButton variant="danger" size="sm" pendingText="Cancelling…">
              Cancel order
            </SubmitButton>
          </ActionForm>
        </details>
      )}
    </div>
  );
}
