"use client";

import { useState } from "react";
import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Input, Select, Textarea } from "@/components/ui";
import { advanceOrderAction } from "@/server/actions/order.actions";
import { ORDER_ACTION_LABEL, type OrderAction, type OrderStatus } from "@/domain/order-state";

export function FulfilForm({
  orderId,
  options,
}: {
  orderId: string;
  options: { action: OrderAction; to: OrderStatus }[];
}) {
  const [to, setTo] = useState<OrderStatus>(options[0].to);
  const action = options.find((o) => o.to === to)?.action;
  return (
    <ActionForm action={advanceOrderAction} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <Field label="Update" name="toStatus">
        <Select id="toStatus" name="toStatus" value={to} onChange={(e) => setTo(e.target.value as OrderStatus)}>
          {options.map((o) => (
            <option key={o.to} value={o.to}>
              {ORDER_ACTION_LABEL[o.action]}
            </option>
          ))}
        </Select>
      </Field>
      {action === "PLACE_WITH_SUPPLIER" && (
        <Field label="Harvey Norman order / invoice ref" name="supplierRef">
          <Input id="supplierRef" name="supplierRef" maxLength={100} />
        </Field>
      )}
      {action === "SHIP" && (
        <Field label="Tracking / consignment ref" name="trackingRef">
          <Input id="trackingRef" name="trackingRef" maxLength={100} />
        </Field>
      )}
      <Field label={action === "CANCEL" ? "Reason for cancellation" : "Note to officer (optional)"} name="note">
        <Textarea id="note" name="note" rows={3} maxLength={1000} />
      </Field>
      <SubmitButton className="w-full" variant={action === "CANCEL" ? "danger" : "primary"} pendingText="Updating…">
        {action ? ORDER_ACTION_LABEL[action] : "Update"}
      </SubmitButton>
    </ActionForm>
  );
}
