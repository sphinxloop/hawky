export type FitVerdict = "fits" | "tight" | "no";

/** Laptops within this many inches of the limit go in, but snugly. */
export const TIGHT_MARGIN_IN = 0.6;

export function laptopFit(sizeIn: number, maxIn: number): FitVerdict {
  if (sizeIn > maxIn) return "no";
  return maxIn - sizeIn < TIGHT_MARGIN_IN ? "tight" : "fits";
}
