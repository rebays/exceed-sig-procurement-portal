"use client";

import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Input } from "@/components/ui";
import { updateSettingsAction } from "@/server/actions/admin.actions";

export function SettingsForm(props: { gstPercent: number; quoteValidityDays: number; allowedEmailDomains: string }) {
  return (
    <ActionForm action={updateSettingsAction} className="space-y-4">
      <Field label="GST rate (%)" name="gstPercent" hint="Applied to the subtotal of every new quote.">
        <Input id="gstPercent" name="gstPercent" type="number" step="0.01" min={0} max={100} defaultValue={props.gstPercent} className="w-32" />
      </Field>
      <Field label="Quote validity (days)" name="quoteValidityDays" hint="Quotes expire after this many days if not converted to an order.">
        <Input id="quoteValidityDays" name="quoteValidityDays" type="number" min={1} max={365} defaultValue={props.quoteValidityDays} className="w-32" />
      </Field>
      <Field
        label="Authorised email domains"
        name="allowedEmailDomains"
        hint="Comma-separated. Subdomains are included (gov.sb allows ict.gov.sb). Users outside these domains cannot sign in."
      >
        <Input id="allowedEmailDomains" name="allowedEmailDomains" defaultValue={props.allowedEmailDomains} />
      </Field>
      <div className="flex justify-end">
        <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
      </div>
    </ActionForm>
  );
}
