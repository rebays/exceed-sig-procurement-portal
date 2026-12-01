export type ReferencePrefix = "QT" | "ORD";

/** formatReference("QT", 2026, 7) -> "QT-2026-0007" */
export function formatReference(prefix: ReferencePrefix, year: number, seq: number): string {
  if (!Number.isInteger(seq) || seq < 1) throw new Error("Sequence must be a positive integer");
  return `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
}

/** Key of the per-year counter row, e.g. "QT-2026". */
export function sequenceKey(prefix: ReferencePrefix, year: number): string {
  return `${prefix}-${year}`;
}

/** Solomon Islands time is UTC+11 all year (no daylight saving). */
export const PORTAL_UTC_OFFSET_HOURS = 11;

/** Validity date: end of the day (Honiara time) `days` days after `from`. */
export function validUntilFrom(from: Date, days: number): Date {
  const offsetMs = PORTAL_UTC_OFFSET_HOURS * 3_600_000;
  // Shift into local wall-clock time, take end of that day, shift back to UTC.
  const local = new Date(from.getTime() + offsetMs);
  local.setUTCDate(local.getUTCDate() + days);
  local.setUTCHours(23, 59, 59, 999);
  return new Date(local.getTime() - offsetMs);
}
