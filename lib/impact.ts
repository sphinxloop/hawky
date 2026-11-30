import { metricsFor, RETURN_HANDLING_COST, SECONDS_LOSS_OF_AOV, SECONDS_SHARE } from "./roas";
import { CLAIM_DRIVEN, REASONS, type Creative, type Reason, type ReasonMix } from "./types";

/** Every number the projection depends on. The page's Assumptions panel reads this object. */
export const IMPACT = {
  MONTHLY_REVENUE: 38e7 / 12,
  WEBSITE_REVENUE_SHARE: 0.55,
  MYNTRA_REVENUE_SHARE: 0.15,
  WEBSITE_AOV: 2200,
  MYNTRA_AOV: 1900,
  PRODUCT_GROSS_MARGIN: 0.5,
  WEBSITE_RETURN_RATE: 0.216,
  RETURN_TARGET: 0.12,
  MYNTRA_RETURN_RATE: 0.31,
  MARGIN_TODAY: 0.09,
  MARGIN_TARGET: 0.18,
  TRANSIT_UNITS: 300,
  /** Extra orders from moved budget, versus the ad's current reported ROAS. */
  SCALE_EFFICIENCY: 0.8,
  /** Orders lost on a fully fixed ad, because an honest claim may convert less. */
  CLAIM_FIX_CONVERSION_LOSS: 0.1,
  /** Share of saved returns that are exchanges, where a pickup still happens. */
  EXCHANGE_SHARE: 0.4,
  COD_SHARE: 0.35,
  RTO_RATE_OF_COD: 0.175,
  /** Forward and return freight lost on one refused COD order, rupees. */
  RTO_COST: 150,
  /** Of the RTO avoided, this share gets delivered. The rest is cancelled before dispatch. */
  RTO_DELIVERED_SHARE: 0.5,
} as const;

export interface Levers {
  /** 0 to 1: how much of the gap to the catalogue ad's return rate is closed. */
  claimGapClosure: number;
  /** 0 to 1: share of "Fix claim" budget moved to "Scale" ads, same total spend. */
  budgetShift: number;
  /** 0 to 1: share of fit, size, colour and bracketing returns saved in the return flow. */
  saveRate: number;
  /** Myntra return rate once the listing is corrected. */
  myntraRate: number;
  /** 0 to 1: drop in "smaller than expected" returns from a size visual and reviews. */
  pdpSmallerCut: number;
  /** RTO as a share of COD orders after WhatsApp confirmation and a prepaid nudge. */
  rtoRate: number;
}

export const NO_CHANGE: Levers = {
  claimGapClosure: 0,
  budgetShift: 0,
  saveRate: 0,
  myntraRate: IMPACT.MYNTRA_RETURN_RATE,
  pdpSmallerCut: 0,
  rtoRate: IMPACT.RTO_RATE_OF_COD,
};
export const PILOT_DEFAULTS: Levers = {
  claimGapClosure: 0.6,
  budgetShift: 0,
  saveRate: 0.15,
  myntraRate: 0.2,
  pdpSmallerCut: 0.15,
  rtoRate: 0.12,
};
export const STRONG_EXECUTION: Levers = {
  claimGapClosure: 0.9,
  budgetShift: 0,
  saveRate: 0.25,
  myntraRate: 0.2,
  pdpSmallerCut: 0.25,
  rtoRate: 0.12,
};

export interface ImpactResult {
  websiteReturnRate: number;
  myntraReturnRate: number;
  /** Change in website orders placed, from the ad levers. */
  adOrdersDelta: number;
  /** Extra delivered orders from avoided RTO. */
  rtoOrdersDelta: number;
  rtoAvoided: number;
  rtoShareOfWebsiteOrders: number;
  transitUnits: number;
  savings: {
    reverseLogistics: number;
    seconds: number;
    recoveredRevenue: number;
    rtoFreight: number;
    rtoRevenue: number;
    total: number;
  };
  margin: {
    today: number;
    afterReturns: number;
    projected: number;
    target: number;
    returnsDelta: number;
    rtoDelta: number;
    gap: number;
  };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function marginWith(addedRevenue: number, addedContribution: number): number {
  const base = IMPACT.MONTHLY_REVENUE;
  return (base * IMPACT.MARGIN_TODAY + addedContribution) / (base + addedRevenue);
}

/**
 * One projected month. Levers apply in sequence (ads, then product page, then return flow). Returns are
 * tracked by reason, so a return already avoided by an earlier lever cannot be avoided again. RTO is calculated on its own and never enters
 * the customer return rate.
 */
export function projectImpact(
  levers: Levers,
  creatives: Creative[],
  siteMix: ReasonMix,
  catalogueReturnRate: number,
): ImpactResult {
  const A = IMPACT;
  const webOrders = (A.MONTHLY_REVENUE * A.WEBSITE_REVENUE_SHARE) / A.WEBSITE_AOV;
  const webReturns = webOrders * A.WEBSITE_RETURN_RATE;

  // 1. Ads: fix claims, then move budget at the same total spend.
  const tagged = creatives.map((c) => ({ c, m: metricsFor(c) }));
  const spendOn = (action: string) => sum(tagged.filter((t) => t.m.action === action).map((t) => t.c.spend));
  const moved = spendOn("Fix claim") * levers.budgetShift;
  const scaleSpend = spendOn("Scale");
  const projected = tagged.map(({ c, m }) => {
    let orders = c.orders;
    let rate = m.returnRate;
    if (m.action === "Fix claim") {
      rate -= Math.max(0, m.returnRate - catalogueReturnRate) * levers.claimGapClosure;
      orders *= (1 - levers.budgetShift) * (1 - A.CLAIM_FIX_CONVERSION_LOSS * levers.claimGapClosure);
    } else if (m.action === "Scale" && scaleSpend > 0) {
      orders += (moved * (c.spend / scaleSpend) * m.reportedRoas * A.SCALE_EFFICIENCY) / m.aov;
    }
    return { c, m, orders, rate, gross: orders * m.aov };
  });
  const adOrdersDelta = sum(projected.map((p) => p.orders)) - sum(creatives.map((c) => c.orders));
  const adGrossDelta = sum(projected.map((p) => p.gross)) - sum(creatives.map((c) => c.grossRevenue));
  const orders = webOrders + adOrdersDelta;

  // Returns left for each reason. A fixed claim removes claim-driven returns; a change in orders scales the ad's whole mix.
  const left = Object.fromEntries(REASONS.map((r) => [r, webReturns * siteMix[r]])) as Record<Reason, number>;
  for (const { c, m, orders: o, rate } of projected) {
    const claimAvoided = o * (m.returnRate - rate);
    const volumeChange = (o - c.orders) * m.returnRate;
    for (const r of REASONS) {
      left[r] += volumeChange * c.reasonMix[r];
      if (CLAIM_DRIVEN.includes(r) && m.claimDrivenShare > 0) left[r] -= (claimAvoided * c.reasonMix[r]) / m.claimDrivenShare;
    }
  }

  // 2. Product page: fewer "smaller than expected" returns.
  left.smaller *= 1 - levers.pdpSmallerCut;

  // 3. Return flow: saves a share of the fit, size, colour and bracketing returns that remain.
  const saved = (left.laptop_fit + left.smaller + left.colour + left.bracketing) * levers.saveRate;
  const returns = sum(REASONS.map((r) => left[r])) - saved;
  // Exchanges count as saved, but the bag still travels back.
  const bagsTravelling = returns + saved * A.EXCHANGE_SHARE;
  const webAvoided = webReturns - returns;
  const pickupsAvoided = webReturns - bagsTravelling;

  // Myntra never affects the website rate.
  const myntraOrders = (A.MONTHLY_REVENUE * A.MYNTRA_REVENUE_SHARE) / A.MYNTRA_AOV;
  const myntraAvoided = myntraOrders * (A.MYNTRA_RETURN_RATE - levers.myntraRate);

  const reverseLogistics = (pickupsAvoided + myntraAvoided) * RETURN_HANDLING_COST;
  const seconds = (pickupsAvoided * A.WEBSITE_AOV + myntraAvoided * A.MYNTRA_AOV) * SECONDS_SHARE * SECONDS_LOSS_OF_AOV;
  const recoveredRevenue = adGrossDelta + webAvoided * A.WEBSITE_AOV + myntraAvoided * A.MYNTRA_AOV;
  const returnsContribution = reverseLogistics + seconds + recoveredRevenue * A.PRODUCT_GROSS_MARGIN;

  // RTO is a separate problem, calculated separately.
  const websiteReturnRate = returns / orders;
  const rtoAvoided = webOrders * A.COD_SHARE * (A.RTO_RATE_OF_COD - levers.rtoRate);
  const rtoOrdersDelta = rtoAvoided * A.RTO_DELIVERED_SHARE;
  const rtoFreight = rtoAvoided * A.RTO_COST;
  const rtoRevenue = rtoOrdersDelta * A.WEBSITE_AOV * (1 - websiteReturnRate);
  const rtoContribution = rtoFreight + rtoRevenue * A.PRODUCT_GROSS_MARGIN;

  const afterReturns = marginWith(recoveredRevenue, returnsContribution);
  const projectedMargin = marginWith(recoveredRevenue + rtoRevenue, returnsContribution + rtoContribution);

  return {
    websiteReturnRate,
    myntraReturnRate: levers.myntraRate,
    adOrdersDelta,
    rtoOrdersDelta,
    rtoAvoided,
    rtoShareOfWebsiteOrders: A.COD_SHARE * levers.rtoRate,
    transitUnits: A.TRANSIT_UNITS * (bagsTravelling / webReturns),
    savings: {
      reverseLogistics,
      seconds,
      recoveredRevenue,
      rtoFreight,
      rtoRevenue,
      total: reverseLogistics + seconds + recoveredRevenue + rtoFreight + rtoRevenue,
    },
    margin: {
      today: A.MARGIN_TODAY,
      afterReturns,
      projected: projectedMargin,
      target: A.MARGIN_TARGET,
      returnsDelta: afterReturns - A.MARGIN_TODAY,
      rtoDelta: projectedMargin - afterReturns,
      gap: Math.max(0, A.MARGIN_TARGET - projectedMargin),
    },
  };
}
