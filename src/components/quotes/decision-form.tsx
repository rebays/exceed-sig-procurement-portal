"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Textarea } from "@/components/ui";
import { decideQuoteAction } from "@/server/actions/quote.actions";

/**
 * Approve / reject a quote. Rejecting requires a reason, so the Reject button
 * stays disabled until one is typed (the server enforces it too).
 */
export function DecisionForm({ quoteId, onDone, idPrefix = "decision" }: { quoteId: string; onDone?: () => void; idPrefix?: string }) {
  const [comment, setComment] = useState("");
  const id = `${idPrefix}-comment`;
  return (
    <ActionForm action={decideQuoteAction} className="space-y-3" onSuccess={() => onDone?.()}>
      <input type="hidden" name="quoteId" value={quoteId} />
      <Field label="Comment" name="comment" id={id} hint="Required when rejecting. The requesting officer will see it.">
        <Textarea id={id} name="comment" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <SubmitButton name="decision" value="APPROVE" variant="accent" pendingText="Saving…">
          <Check aria-hidden /> Approve
        </SubmitButton>
        <SubmitButton
          name="decision"
          value="REJECT"
          variant="danger"
          pendingText="Saving…"
          disabled={!comment.trim()}
          title={comment.trim() ? undefined : "Enter a reason to reject"}
        >
          <X aria-hidden /> Reject
        </SubmitButton>
      </div>
    </ActionForm>
  );
}
