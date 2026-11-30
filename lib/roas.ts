import { recommendAction } from "./actions";
import {
  CLAIM_DRIVEN,
  REASONS,
  type AttributionMethod,
  type Confidence,
  type Creative,
  type CreativeMetrics,
  type CreativeWithMetrics,
  type Reason,
} from "./types";

/** Rupees per returned order. */
export const REVERSE_PICKUP_COST = 160;
export const QC_REPACK_COST = 40;
export const RETURN_HANDLING_COST = REVERSE_PICKUP_COST + QC_REPACK_COST;
/** Share of returned units sold as seconds, and the share of AOV lost on each. */
export const SECONDS_SHARE = 0.12;
export const SECONDS_LOSS_OF_AOV = 0.4;

export interface RoasInput {
  spend: number;
  orders: number;
  grossRevenue: number;
  returnedOrders: number;
  returnedUnits: number;
}

export function computeRoas(i: RoasInput) {
  const aov = i.orders > 0 ? i.grossRevenue / i.orders : 0;
  const returnRate = i.orders > 0 ? i.returnedOrders / i.orders : 0;
  const reverseLogisticsCost = i.returnedOrders * RETURN_HANDLING_COST;
  const secondsLoss = i.returnedUnits * SECONDS_SHARE * SECONDS_LOSS_OF_AOV * aov;
  const netRevenue = i.grossRevenue * (1 - returnRate) - reverseLogisticsCost - secondsLoss;
  return {
    aov,
    returnRate,
    reverseLogisticsCost,
    secondsLoss,
    netRevenue,
    reportedRoas: i.spend > 0 ? i.grossRevenue / i.spend : 0,
    roasAfterReturns: i.spend > 0 ? netRevenue / i.spend : 0,
  };
}

const CONFIDENCE: Record<AttributionMethod, Confidence> = { code: "High", utm: "Medium", survey: "Low" };

export function topReasonOf(mix: Record<Reason, number>): Reason {
  return REASONS.reduce<Reason>((best, r) => (mix[r] > mix[best] ? r : best), REASONS[0]);
}

export function metricsFor(c: Creative): CreativeMetrics {
  const m = computeRoas(c);
  const claimDrivenShare = CLAIM_DRIVEN.reduce((sum, r) => sum + c.reasonMix[r], 0);
  return {
    ...m,
    topReason: topReasonOf(c.reasonMix),
    claimDrivenShare,
    confidence: CONFIDENCE[c.attribution.method],
    action: recommendAction({ roasAfterReturns: m.roasAfterReturns, returnRate: m.returnRate, claimDrivenShare }),
  };
}

export const withMetrics = (c: Creative): CreativeWithMetrics => ({ ...c, metrics: metricsFor(c) });

export type RoasSort = "reported" | "after";

export function sortCreatives(list: CreativeWithMetrics[], by: RoasSort): CreativeWithMetrics[] {
  const value = (c: CreativeWithMetrics) => (by === "reported" ? c.metrics.reportedRoas : c.metrics.roasAfterReturns);
  return [...list].sort((a, b) => value(b) - value(a));
}

/** Totals across a set of creatives. ROAS is spend-weighted. */
export function blended(list: Creative[]) {
  const sum = (f: (c: Creative) => number) => list.reduce((s, c) => s + f(c), 0);
  const spend = sum((c) => c.spend);
  const orders = sum((c) => c.orders);
  const returned = sum((c) => c.returnedOrders);
  return {
    spend,
    orders,
    returned,
    returnRate: orders > 0 ? returned / orders : 0,
    reportedRoas: spend > 0 ? sum((c) => c.grossRevenue) / spend : 0,
    roasAfterReturns: spend > 0 ? sum((c) => computeRoas(c).netRevenue) / spend : 0,
  };
}
