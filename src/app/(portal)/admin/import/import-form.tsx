"use client";

import { useState } from "react";
import { ActionForm, FieldError, SubmitButton, useFormState } from "@/components/forms/action-form";
import { Alert, Input, Table, td, th } from "@/components/ui";
import { commitImportAction, previewImportAction } from "@/server/actions/admin.actions";
import { formatMoney } from "@/domain/money";
import type { CsvParseResult } from "@/lib/csv";

type Preview = CsvParseResult & { fileName: string; total: number };

function PreviewResult() {
  const { state } = useFormState();
  if (!state?.ok) return null;
  const p = state.data as Preview;
  return (
    <div className="mt-6 space-y-4">
      <Alert tone={p.errors.length ? "warning" : "success"} title={`${p.fileName}: ${p.rows.length} valid row(s), ${p.errors.length} error(s)`}>
        {p.errors.length
          ? "Fix the errors below in your spreadsheet and preview again. Nothing has been imported."
          : "Everything looks good. Choose the same file below and confirm to import."}
      </Alert>
      {p.errors.length > 0 && (
        <Table>
          <thead>
            <tr>
              <th className={th}>Line</th>
              <th className={th}>SKU</th>
              <th className={th}>Problem</th>
            </tr>
          </thead>
          <tbody>
            {p.errors.map((e, i) => (
              <tr key={i}>
                <td className={td}>{e.line}</td>
                <td className={`${td} font-mono`}>{e.sku ?? "—"}</td>
                <td className={`${td} text-danger`}>{e.messages.join("; ")}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {p.rows.length > 0 && (
        <Table>
          <thead>
            <tr>
              <th className={th}>SKU</th>
              <th className={th}>Name</th>
              <th className={th}>Category</th>
              <th className={`${th} text-right`}>Price</th>
            </tr>
          </thead>
          <tbody>
            {p.rows.slice(0, 50).map((r) => (
              <tr key={r.sku}>
                <td className={`${td} font-mono`}>{r.sku}</td>
                <td className={td}>
                  {r.brand} {r.name}
                </td>
                <td className={td}>{r.category}</td>
                <td className={`${td} text-right tabular-nums`}>{formatMoney(r.price)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

export function ImportForms() {
  const [step, setStep] = useState<"preview" | "commit">("preview");
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-2 text-base font-semibold">1. Preview</h2>
        <ActionForm action={previewImportAction} onChange={() => setStep("preview")}>
          <div className="flex flex-wrap items-start gap-2">
            <div className="flex-1">
              <Input type="file" name="file" accept=".csv,text/csv" className="py-1.5" aria-label="CSV file" />
              <FieldError name="file" />
            </div>
            <SubmitButton variant="secondary" pendingText="Checking…" onClick={() => setStep("commit")}>
              Preview import
            </SubmitButton>
          </div>
          <PreviewResult />
        </ActionForm>
      </section>
      <section className={step === "commit" ? undefined : "opacity-70"}>
        <h2 className="mb-2 text-base font-semibold">2. Import</h2>
        <p className="mb-3 text-sm text-muted">
          Products are matched by SKU: existing products are updated, new SKUs are created, and unknown categories are
          created automatically. The import is all-or-nothing.
        </p>
        <ActionForm action={commitImportAction} resetOnSuccess>
          <div className="flex flex-wrap items-start gap-2">
            <div className="flex-1">
              <Input type="file" name="file" accept=".csv,text/csv" className="py-1.5" aria-label="CSV file to import" />
              <FieldError name="file" />
            </div>
            <SubmitButton pendingText="Importing…">Import products</SubmitButton>
          </div>
        </ActionForm>
      </section>
    </div>
  );
}
