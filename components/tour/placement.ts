export type Rect = { top: number; left: number; width: number; height: number };

export type Placement =
  | { kind: "pos"; left: number; top: number }
  | { kind: "docked" };

export type Side = "top" | "bottom" | "left" | "right";

export const SPOT_PAD = 8;
const MARGIN = 12;
const GAP = 14;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Pick a spot for the card next to the target without covering it and without leaving the viewport.
 * Tall targets prefer the sides. If nothing fits (a phone-sized target on a phone), dock the card
 * to the bottom of the viewport.
 */
export function placeCard(rect: Rect, vw: number, vh: number, cw: number, ch: number, prefer: Side[] = []): Placement {
  const l = rect.left - SPOT_PAD;
  const t = rect.top - SPOT_PAD;
  const r = rect.left + rect.width + SPOT_PAD;
  const b = rect.top + rect.height + SPOT_PAD;
  const tall = rect.height > vh * 0.6;

  const visTop = Math.max(t, MARGIN);
  const visBottom = Math.min(b, vh - MARGIN);
  const midTop = clamp((visTop + visBottom) / 2 - ch / 2, MARGIN, Math.max(MARGIN, vh - ch - MARGIN));
  const alignLeft = clamp(l, MARGIN, Math.max(MARGIN, vw - cw - MARGIN));

  const options: Record<string, { left: number; top: number; fits: boolean }> = {
    bottom: { left: alignLeft, top: b + GAP, fits: b + GAP + ch <= vh - MARGIN },
    top: { left: alignLeft, top: t - GAP - ch, fits: t - GAP - ch >= MARGIN },
    right: { left: r + GAP, top: midTop, fits: r + GAP + cw <= vw - MARGIN },
    left: { left: l - GAP - cw, top: midTop, fits: l - GAP - cw >= MARGIN },
  };
  const base: Side[] = tall ? ["right", "left", "bottom", "top"] : ["bottom", "top", "right", "left"];
  const order = [...prefer, ...base.filter((s) => !prefer.includes(s))];
  for (const key of order) {
    const o = options[key];
    if (o.fits) return { kind: "pos", left: o.left, top: o.top };
  }
  return { kind: "docked" };
}
