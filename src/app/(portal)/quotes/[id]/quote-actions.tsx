"use client";

import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Input, Textarea } from "@/components/ui";
import {
  cancelQuoteAction,
  copyQuoteToCartAction,
  decideQuoteAction,
  submitQuoteAction,
} from "@/server/actions/quote.actions";
import { submitOrderAction } from "@/server/actions/order.actions";

export function SubmitForApprovalForm({ quoteId }: { quoteId: string }) {
  return (
    <ActionForm action={submitQuoteAction} className="space-y-3">
      <input type="hidden" name="quoteId" value={quoteId} />
      <p className="text-sm text-muted">Send this quotation to an Approving Officer for internal procurement approval.</p>
      <SubmitButton className="w-full" pendingText="Submitting…">
        Submit for approval
      </SubmitButton>
    </ActionForm>
  );
}

export function CancelQuoteForm({ quoteId }: { quoteId: string }) {
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm text-danger hover:underline">Cancel this quote…</summary>
      <ActionForm action={cancelQuoteAction} className="mt-3 space-y-3">
        <input type="hidden" name="quoteId" value={quoteId} />
        <Field label="Reason (optional)" name="comment" id="cancel-comment">
          <Textarea id="cancel-comment" name="comment" rows={2} maxLength={1000} />
        </Field>
        <SubmitButton variant="danger" size="sm" pendingText="Cancelling…">
          Confirm cancellation
        </SubmitButton>
      </ActionForm>
    </details>
  );
}

export function DecisionForm({ quoteId }: { quoteId: string }) {
  return (
    <ActionForm action={decideQuoteAction} className="space-y-3">
      <input type="hidden" name="quoteId" value={quoteId} />
      <Field label="Comment" name="comment" id="decision-comment" hint="Required when rejecting. Visible to the requesting officer.">
        <Textarea id="decision-comment" name="comment" rows={3} maxLength={1000} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <SubmitButton name="decision" value="APPROVE" variant="accent" pendingText="Saving…">
          Approve
        </SubmitButton>
        <SubmitButton name="decision" value="REJECT" variant="danger" pendingText="Saving…">
          Reject
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function SubmitOrderForm({ quoteId, defaultLocation }: { quoteId: string; defaultLocation?: string }) {
  return (
    <ActionForm action={submitOrderAction} className="space-y-3">
      <input type="hidden" name="quoteId" value={quoteId} />
      <p className="text-sm text-muted">
        This quote is approved. Submit it to Exceed Enterprise as a purchase order.
      </p>
      <Field label="Delivery location" name="deliveryLocation">
        <Input id="deliveryLocation" name="deliveryLocation" defaultValue={defaultLocation} maxLength={200} placeholder="e.g. ICTSD, Level 2, Honiara" />
      </Field>
      <Field label="Notes for Exceed (optional)" name="notes" id="order-notes">
        <Textarea id="order-notes" name="notes" rows={2} maxLength={1000} />
      </Field>
      <SubmitButton className="w-full" variant="accent" pendingText="Submitting order…">
        Submit purchase order
      </SubmitButton>
    </ActionForm>
  );
}

export function CopyToCartForm({ quoteId }: { quoteId: string }) {
  return (
    <ActionForm action={copyQuoteToCartAction}>
      <input type="hidden" name="quoteId" value={quoteId} />
      <SubmitButton variant="outline" className="w-full" pendingText="Copying…">
        Copy items to cart
      </SubmitButton>
    </ActionForm>
  );
}
