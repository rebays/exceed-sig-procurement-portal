const monthYear = new Intl.DateTimeFormat("en-AU", { month: "short", year: "numeric", timeZone: "Pacific/Guadalcanal" });

/** Suggested quote title from the cart, e.g. "HP ProBook 440 G10 + 2 more · Dec 2026". */
export function suggestQuoteTitle(lines: { name: string }[], now = new Date()): string {
  if (lines.length === 0) return "";
  const first = lines[0].name.length > 60 ? `${lines[0].name.slice(0, 57)}…` : lines[0].name;
  const more = lines.length > 1 ? ` + ${lines.length - 1} more` : "";
  return `${first}${more} · ${monthYear.format(now)}`;
}
