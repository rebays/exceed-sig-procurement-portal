/** Builds an ILIKE "contains" pattern, escaping LIKE wildcards in user input. */
export function containsPattern(input: string): string {
  return `%${input.replace(/[%_\\]/g, (c) => "\\" + c)}%`;
}
