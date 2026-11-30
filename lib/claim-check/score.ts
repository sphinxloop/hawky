import type { Claim, RiskBand } from "./schema";

/** Chance, per claim, that it sets a wrong expectation. Combined as independent risks. */
export const CONTRADICTION_WEIGHT = 0.65;
export const RISKY_WEIGHT = 0.35;
export const HIGH_FROM = 60;
export const MEDIUM_FROM = 30;

export function riskOf(claims: Claim[]): { riskScore: number; riskBand: RiskBand } {
  const safe = claims.reduce((p, c) => {
    if (c.verdict === "contradiction") return p * (1 - CONTRADICTION_WEIGHT);
    if (c.verdict === "risky") return p * (1 - RISKY_WEIGHT);
    return p;
  }, 1);
  const riskScore = Math.round((1 - safe) * 100);
  return { riskScore, riskBand: riskScore >= HIGH_FROM ? "High" : riskScore >= MEDIUM_FROM ? "Medium" : "Low" };
}

const ORDER = { contradiction: 0, risky: 1, match: 2 } as const;
export const sortClaims = (claims: Claim[]) => [...claims].sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict]);
