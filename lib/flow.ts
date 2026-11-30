import { CLAIM_DRIVEN, REASONS, type Reason } from "./types";

export const FLOW_VIEWS = ["today", "target"] as const;
export type FlowView = (typeof FLOW_VIEWS)[number];

export interface FlowInput {
  orders: number;
  rto: number;
  returns: Record<Reason, number>;
}

export interface Flow extends FlowInput {
  delivered: number;
  returned: number;
  kept: number;
  groups: { fit: number; bracketing: number; damagedOther: number };
  /** Returned orders divided by all website orders. The only return-rate definition in the app. */
  returnRate: number;
  /** Refused COD orders divided by all website orders. Never part of the return rate. */
  rtoRate: number;
}

export function computeFlow(i: FlowInput): Flow {
  const returned = REASONS.reduce((sum, r) => sum + i.returns[r], 0);
  const delivered = i.orders - i.rto;
  return {
    ...i,
    delivered,
    returned,
    kept: delivered - returned,
    groups: {
      fit: CLAIM_DRIVEN.reduce((sum, r) => sum + i.returns[r], 0),
      bracketing: i.returns.bracketing,
      damagedOther: i.returns.damaged + i.returns.other,
    },
    returnRate: returned / i.orders,
    rtoRate: i.rto / i.orders,
  };
}

/** RTO as a share of COD orders. */
export const rtoOfCod = (f: Flow, codShare: number) => f.rto / (f.orders * codShare);

export const reasonShare = (f: Flow, r: Reason) => f.returns[r] / f.returned;

/** Change from today to target for one reason, e.g. -0.6. */
export const cutFor = (today: Flow, target: Flow, r: Reason) => target.returns[r] / today.returns[r] - 1;
