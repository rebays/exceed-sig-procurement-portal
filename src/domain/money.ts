/**
 * Money is always handled as integer minor units (SBD cents). Never use floats
 * for arithmetic; only convert at the edges (parsing input, formatting output).
 */
export const CURRENCY = "SBD";

const formatter = new Intl.NumberFormat("en-SB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 123456 -> "SBD 1,234.56" */
export function formatMoney(cents: number, opts: { symbol?: boolean } = {}): string {
  const { symbol = true } = opts;
  const sign = cents < 0 ? "-" : "";
  const value = formatter.format(Math.abs(cents) / 100);
  return symbol ? `${sign}SBD ${value}` : `${sign}${value}`;
}

/**
 * Parses a user-entered amount ("1,234.5", "SBD 99", "12.30") into cents.
 * Returns null when the input is not a valid non-negative amount with at most 2 decimals.
 */
export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/sbd|\$|,|\s/gi, "");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const cents = whole * 100 + fraction;
  return Number.isSafeInteger(cents) ? cents : null;
}

/** Formats cents as a plain decimal string for form inputs: 123450 -> "1234.50" */
export function centsToDecimalString(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Basis points to percentage label: 1000 -> "10%", 1250 -> "12.5%" */
export function formatBps(bps: number): string {
  return `${Number((bps / 100).toFixed(2))}%`;
}
