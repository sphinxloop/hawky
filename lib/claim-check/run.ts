import type { Product, SourceType } from "../types";
import { mergeClaims } from "./merge";
import { checkWithRules } from "./rules";
import type { Claim, ClaimCheckResult } from "./schema";
import { riskOf, sortClaims } from "./score";

export type LlmCheck = (text: string, product: Product, sourceType: SourceType) => Promise<Claim[]>;

/** Rules always run. The LLM adds to them when it is available, and any LLM failure falls back to rules. */
export async function runClaimCheck(
  text: string,
  product: Product,
  sourceType: SourceType,
  llm: LlmCheck | null,
  onLlmError?: (errorName: string) => void,
): Promise<ClaimCheckResult> {
  const rules = checkWithRules(text, product, sourceType);
  let claims = rules;
  let engine: ClaimCheckResult["engine"] = "rules";
  if (llm) {
    try {
      claims = mergeClaims(await llm(text, product, sourceType), rules, text);
      engine = "llm";
    } catch (e) {
      // The name only: messages can carry request details.
      onLlmError?.(e instanceof Error ? e.name : "UnknownError");
    }
  }
  return { engine, claims: sortClaims(claims), ...riskOf(claims) };
}
