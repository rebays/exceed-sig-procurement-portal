export type Specs = Record<string, string>;

/**
 * Parses specs written as "Key: Value" pairs separated by newlines or semicolons.
 * Blank entries are ignored; the first ":" splits key from value.
 */
export function parseSpecs(text: string): Specs {
  const specs: Specs = {};
  for (const raw of text.split(/\r?\n|;/)) {
    const entry = raw.trim();
    if (!entry) continue;
    const idx = entry.indexOf(":");
    if (idx <= 0) continue;
    const key = entry.slice(0, idx).trim();
    const value = entry.slice(idx + 1).trim();
    if (key && value) specs[key] = value;
  }
  return specs;
}

export function formatSpecs(specs: Specs, separator: "\n" | "; " = "\n"): string {
  return Object.entries(specs)
    .map(([k, v]) => `${k}: ${v}`)
    .join(separator);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
