import type { Action } from "./types";

export const SCALE_MIN_ROAS = 2.5;
export const SCALE_MAX_RETURN_RATE = 0.12;
export const FIX_MIN_CLAIM_SHARE = 0.6;

export function recommendAction(m: { roasAfterReturns: number; returnRate: number; claimDrivenShare: number }): Action {
  if (m.roasAfterReturns >= SCALE_MIN_ROAS && m.returnRate <= SCALE_MAX_RETURN_RATE) return "Scale";
  if (m.claimDrivenShare >= FIX_MIN_CLAIM_SHARE) return "Fix claim";
  return "Review";
}

export const ACTION_WHY: Record<Action, string> = {
  Scale: "Holds its revenue after returns, with a low return rate.",
  "Fix claim": "Most returns trace back to what the ad promised. Correct the claim and keep the ad.",
  Review: "Returns are not caused by the claim, so new copy will not help. Look at audience and product match.",
};
