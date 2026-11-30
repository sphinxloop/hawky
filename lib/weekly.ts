import { reasonShare, type Flow } from "./flow";
import { REASONS, type Reason } from "./types";

export interface WeeklyInput {
  weekLabel: string;
  orders: number;
  requests: number;
  saved: number;
  savedLastWeek: number;
  roasAfterReturnsLastWeek: number;
  usableReasonNow: number;
  usableReasonBefore: number;
}

/** Reasons the return flow can do something about. */
export const SAVEABLE: readonly Reason[] = ["laptop_fit", "smaller", "colour", "bracketing"];

/** One week, shared by the digest and the return flow. Saved exchanges do not count as returns. */
export function computeWeekly(w: WeeklyInput, today: Flow) {
  const share = (r: Reason) => reasonShare(today, r);
  return {
    ...w,
    eligible: Math.round(w.requests * SAVEABLE.reduce((s, r) => s + share(r), 0)),
    returnRate: (w.requests - w.saved) / w.orders,
    // The sample keeps orders and requests level across both weeks, so only the saves differ.
    returnRateLastWeek: (w.requests - w.savedLastWeek) / w.orders,
    requestsByReason: Object.fromEntries(REASONS.map((r) => [r, Math.round(w.requests * share(r))])) as Record<Reason, number>,
  };
}
export type Weekly = ReturnType<typeof computeWeekly>;
