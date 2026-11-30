import { inr, num, pct, roas } from "@/lib/format";

export type ValueFormat = "pct" | "roas" | "inr" | "num";

/** Serializable alternative to passing a formatter function from a server component. */
export function formatValue(format: ValueFormat, v: number): string {
  switch (format) {
    case "pct":
      return pct(v);
    case "roas":
      return roas(v);
    case "inr":
      return inr(v);
    case "num":
      return num(v);
  }
}

export type Tone = "good" | "warn" | "bad" | "neutral";

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
  neutral: "text-foreground",
};
export const TONE_BAR: Record<Tone, string> = {
  good: "bg-good-fill",
  warn: "bg-warn-fill",
  bad: "bg-bad-fill",
  neutral: "bg-mark",
};
