export const REASONS = ["laptop_fit", "smaller", "colour", "bracketing", "damaged", "other"] as const;
export type Reason = (typeof REASONS)[number];

export const REASON_LABEL: Record<Reason, string> = {
  laptop_fit: "Laptop fit",
  smaller: "Smaller than expected",
  colour: "Colour mismatch",
  bracketing: "Bracketing",
  damaged: "Damaged",
  other: "Other",
};

/** Reasons caused by what an ad or listing promised. */
export const CLAIM_DRIVEN: readonly Reason[] = ["laptop_fit", "smaller", "colour"];

export type ReasonMix = Record<Reason, number>;
/** A = unused, B = repack and sell at full price, C = seconds sale. Shares sum to 1. */
export type QcSplit = { A: number; B: number; C: number };

export type SourceType = "meta_ad" | "influencer_reel" | "marketplace_listing";
export const SOURCE_LABEL: Record<SourceType, string> = {
  meta_ad: "Meta ad",
  influencer_reel: "Influencer reel",
  marketplace_listing: "Marketplace listing",
};

export type AttributionMethod = "code" | "utm" | "survey";
export type Confidence = "High" | "Medium" | "Low";

export interface Creative {
  id: string;
  name: string;
  format: string;
  product: string;
  colour: string;
  /** Monthly spend, rupees. */
  spend: number;
  orders: number;
  grossRevenue: number;
  returnedOrders: number;
  returnedUnits: number;
  reasonMix: ReasonMix;
  qcSplit: QcSplit;
  attribution: { method: AttributionMethod; key: string };
  ticketIds: string[];
  sourceType: SourceType;
  claimText: string;
  /** One sentence on why returns look the way they do. */
  note: string;
}

export type Action = "Scale" | "Fix claim" | "Review";

export interface CreativeMetrics {
  aov: number;
  returnRate: number;
  reportedRoas: number;
  netRevenue: number;
  roasAfterReturns: number;
  reverseLogisticsCost: number;
  secondsLoss: number;
  topReason: Reason;
  claimDrivenShare: number;
  confidence: Confidence;
  action: Action;
}

export type CreativeWithMetrics = Creative & { metrics: CreativeMetrics };

export interface Ticket {
  id: string;
  orderId: string;
  creativeId: string;
  reason: Reason;
  quote: string;
}

export interface ProductColour {
  id: string;
  name: string;
  hex: string;
  trueDescription: string;
}

export interface Product {
  id: string;
  name: string;
  capacityL: number;
  maxLaptopIn: number;
  dimensionsCm: { h: number; w: number; d: number };
  compartment: string;
  zipInSleeve: boolean;
  colours: ProductColour[];
}

export interface ClaimExample {
  id: string;
  label: string;
  sourceType: SourceType;
  text: string;
}
