export const pct = (v: number, dp = 1) => `${(v * 100).toFixed(dp)}%`;
export const roas = (v: number, dp = 2) => `${v.toFixed(dp)}x`;
export const num = (v: number) => Math.round(v).toLocaleString("en-IN");
export const signed = (v: number, dp = 1) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(dp)}`;

/** Rupees, shown in lakh or crore when large. */
export function inr(v: number): string {
  const a = Math.abs(v);
  const s = v < 0 ? "−" : "";
  if (a >= 1e7) return `${s}₹${(a / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `${s}₹${(a / 1e5).toFixed(1)} L`;
  return `${s}₹${Math.round(a).toLocaleString("en-IN")}`;
}
