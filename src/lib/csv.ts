import Papa from "papaparse";
import { z } from "zod";
import { csvProductRowSchema, type CsvProductRow } from "@/domain/schemas";

export const CSV_COLUMNS = [
  "sku",
  "name",
  "brand",
  "category",
  "price",
  "short_description",
  "description",
  "specs",
  "image_url",
  "supplier_url",
  "availability",
] as const;

export const REQUIRED_CSV_COLUMNS = ["sku", "name", "brand", "category", "price"] as const;

export type CsvRowError = { line: number; sku?: string; messages: string[] };
export type CsvParseResult = { rows: CsvProductRow[]; errors: CsvRowError[] };

/**
 * Parses and validates a product CSV. Line numbers are 1-based and include the
 * header, so they match what users see in a spreadsheet.
 */
export function parseProductCsv(text: string): CsvParseResult {
  const result = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
  });

  const errors: CsvRowError[] = [];
  const headers = result.meta.fields ?? [];
  const missing = REQUIRED_CSV_COLUMNS.filter((c) => !headers.includes(c));
  if (missing.length) {
    return { rows: [], errors: [{ line: 1, messages: [`Missing required column(s): ${missing.join(", ")}`] }] };
  }

  const rows: CsvProductRow[] = [];
  const seen = new Set<string>();
  result.data.forEach((raw, i) => {
    const line = i + 2;
    const parsed = csvProductRowSchema.safeParse(raw);
    if (!parsed.success) {
      const flat = z.flattenError(parsed.error);
      const messages = [
        ...flat.formErrors,
        ...Object.entries(flat.fieldErrors).map(([field, msgs]) => `${field}: ${(msgs as string[]).join(", ")}`),
      ];
      errors.push({ line, sku: raw.sku, messages });
      return;
    }
    if (seen.has(parsed.data.sku)) {
      errors.push({ line, sku: parsed.data.sku, messages: ["Duplicate SKU in file"] });
      return;
    }
    seen.add(parsed.data.sku);
    rows.push(parsed.data);
  });

  for (const e of result.errors) {
    errors.push({ line: (e.row ?? 0) + 2, messages: [e.message] });
  }
  return { rows, errors };
}
