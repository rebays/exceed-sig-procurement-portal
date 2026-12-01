"use client";

import { useState } from "react";
import { ChevronDown, Send, Save } from "lucide-react";
import { ActionForm, Field, FormMessage, SubmitButton } from "@/components/forms/action-form";
import { Input, Textarea } from "@/components/ui";
import { generateQuoteAction } from "@/server/actions/quote.actions";
import type { CartLine } from "@/server/services/cart.service";
import { useCart } from "./cart-provider";
import { cn } from "@/lib/utils";
import { suggestQuoteTitle } from "@/lib/quote-title";


/**
 * Quote form used in the cart drawer and on the cart page. The primary action
 * generates the quote and submits it for approval in one step.
 */
export function QuoteComposer({ lines, disabled, idPrefix = "qc" }: { lines: CartLine[]; disabled?: boolean; idPrefix?: string }) {
  const suggested = suggestQuoteTitle(lines);
  const [title, setTitle] = useState<string | null>(null); // null = untouched → follow the suggestion
  const [showDetails, setShowDetails] = useState(false);
  const id = (name: string) => `${idPrefix}-${name}`;
  // Wait until every quantity change has reached the server, so the quote matches what is on screen.
  const { unsavedEdits } = useCart();
  const saving = unsavedEdits > 0;

  return (
    <ActionForm action={generateQuoteAction} hideMessage className="space-y-3">
      <FormMessage className="mb-0" />
      <Field label="Quote title" name="title" id={id("title")}>
        <Input
          id={id("title")}
          name="title"
          value={title ?? suggested}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          required
        />
      </Field>

      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        aria-expanded={showDetails}
      >
        <ChevronDown className={cn("size-4 transition-transform", showDetails && "rotate-180")} aria-hidden />
        {showDetails ? "Hide" : "Add"} justification &amp; cost centre
      </button>
      <div className={cn("space-y-3", !showDetails && "hidden")}>
        <Field label="Cost centre / budget code" name="costCentre" id={id("costCentre")}>
          <Input id={id("costCentre")} name="costCentre" maxLength={60} placeholder="Optional" />
        </Field>
        <Field label="Justification" name="justification" id={id("justification")} hint="Shown to the approving officer.">
          <Textarea id={id("justification")} name="justification" rows={3} maxLength={2000} />
        </Field>
      </div>

      <div className="grid gap-2 pt-1">
        <SubmitButton name="intent" value="submit" size="lg" className="w-full" disabled={disabled || saving} pendingText="Submitting…">
          <Send aria-hidden /> {saving ? "Saving cart…" : <>Generate &amp; submit for approval</>}
        </SubmitButton>
        <SubmitButton name="intent" value="draft" variant="ghost" className="w-full" disabled={disabled || saving} pendingText="Saving…">
          <Save aria-hidden /> Save as draft instead
        </SubmitButton>
      </div>
      <p className="text-xs text-muted">Prices are locked when the quote is generated, and your cart is emptied.</p>
    </ActionForm>
  );
}
