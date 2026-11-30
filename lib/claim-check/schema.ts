import { z } from "zod";

export const VERDICTS = ["match", "contradiction", "risky"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const SPEC_FIELDS = ["laptop", "capacity", "sleeve", "compartment", "dimensions", "colour", "scale", "other"] as const;
export type SpecField = (typeof SPEC_FIELDS)[number];

export const SPEC_FIELD_LABEL: Record<SpecField, string> = {
  laptop: "Max laptop",
  capacity: "Capacity",
  sleeve: "Zip-in sleeve",
  compartment: "Compartment",
  dimensions: "Dimensions",
  colour: "True colour",
  scale: "Scale",
  other: "Other",
};

export const VERDICT_LABEL: Record<Verdict, string> = {
  match: "Matches spec",
  contradiction: "Contradicts spec",
  risky: "Risky: likely to mislead",
};

/** Kept flat on purpose: Gemini rejects large or deeply nested schemas. */
export const claimSchema = z.object({
  quote: z.string().describe("Exact words copied from the text"),
  verdict: z.enum(VERDICTS),
  specField: z.enum(SPEC_FIELDS),
  reason: z.string().describe("One sentence that cites the spec value"),
  rewrite: z.string().describe("Suggested replacement copy. Empty string when the verdict is match"),
});
export type Claim = z.infer<typeof claimSchema>;

export const llmOutputSchema = z.object({ claims: z.array(claimSchema) });

export const MAX_TEXT = 4000;
export const requestSchema = z.object({
  text: z.string().trim().min(1, "Paste some copy to check.").max(MAX_TEXT, `Keep it under ${MAX_TEXT} characters.`),
  sourceType: z.enum(["meta_ad", "influencer_reel", "marketplace_listing"]),
});

export type RiskBand = "Low" | "Medium" | "High";
export interface ClaimCheckResult {
  engine: "llm" | "rules";
  claims: Claim[];
  riskScore: number;
  riskBand: RiskBand;
}
