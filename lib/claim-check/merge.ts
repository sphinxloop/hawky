import type { Claim } from "./schema";

/** Letters, marks and digits only, in any script, so Hindi quotes survive. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

const SEVERITY = { match: 0, risky: 1, contradiction: 2 } as const;

function overlaps(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  return x.length > 0 && y.length > 0 && (x.includes(y) || y.includes(x));
}

/**
 * Combines LLM claims with rule claims.
 * - LLM quotes that do not appear in the text are dropped.
 * - A rule verdict of contradiction or risky always survives. Every softer LLM verdict on the same
 *   words and field is removed, and so is a "match" on exactly the same quote under another field.
 * - Rule matches are added only when the LLM said nothing about them.
 */
export function mergeClaims(llm: Claim[], rules: Claim[], text: string): Claim[] {
  const haystack = norm(text);
  let merged = llm
    .filter((c) => norm(c.quote).length > 0 && haystack.includes(norm(c.quote)))
    .map((c) => ({ ...c, rewrite: c.verdict === "match" ? "" : c.rewrite }));
  for (const r of rules) {
    const sameClaim = (c: Claim) => c.specField === r.specField && overlaps(c.quote, r.quote);
    merged = merged.filter((c) => {
      const softer = SEVERITY[c.verdict] < SEVERITY[r.verdict];
      const sameWords = norm(c.quote) === norm(r.quote) && c.verdict === "match";
      return !(softer && (sameClaim(c) || sameWords));
    });
    if (!merged.some((c) => sameClaim(c) && SEVERITY[c.verdict] >= SEVERITY[r.verdict])) merged.push(r);
  }
  return merged;
}
