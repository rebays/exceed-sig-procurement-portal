import { ValidationError } from "./errors";

export type PricedLine = { unitPriceCents: number; quantity: number };

export type Totals = {
  subtotalCents: number;
  gstCents: number;
  totalCents: number;
  itemCount: number;
};

export const MAX_LINE_QUANTITY = 999;

function assertLine(line: PricedLine): void {
  if (!Number.isInteger(line.unitPriceCents) || line.unitPriceCents < 0) {
    throw new ValidationError("Unit price must be a non-negative whole number of cents.");
  }
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_LINE_QUANTITY) {
    throw new ValidationError(`Quantity must be a whole number between 1 and ${MAX_LINE_QUANTITY}.`);
  }
}

export function lineTotal(line: PricedLine): number {
  assertLine(line);
  return line.unitPriceCents * line.quantity;
}

/**
 * Computes order totals. GST is applied once on the subtotal and rounded
 * half-up to the nearest cent, so the sum of displayed lines always equals the subtotal.
 */
export function computeTotals(lines: readonly PricedLine[], gstBps: number): Totals {
  if (!Number.isInteger(gstBps) || gstBps < 0 || gstBps > 10_000) {
    throw new ValidationError("GST rate must be between 0% and 100%.");
  }
  let subtotalCents = 0;
  let itemCount = 0;
  for (const line of lines) {
    subtotalCents += lineTotal(line);
    itemCount += line.quantity;
  }
  const gstCents = Math.round((subtotalCents * gstBps) / 10_000);
  return { subtotalCents, gstCents, totalCents: subtotalCents + gstCents, itemCount };
}
