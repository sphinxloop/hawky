import type { Reason } from "@/lib/types";

export type Step = "items" | "reason" | "help" | "done";
export const STEP_ORDER: Step[] = ["items", "reason", "help", "done"];

export type Outcome = "kept_fit" | "exchange" | "keep_one" | "pickup";

export const OUTCOME_LABEL: Record<Outcome, string> = {
  kept_fit: "Kept: laptop fits, return avoided",
  exchange: "Exchanged, return avoided",
  keep_one: "Kept one, single pickup for the other",
  pickup: "Pickup booked",
};

/** Outcomes where at least one item stays with the customer. */
export const SAVED: Record<Outcome, boolean> = { kept_fit: true, exchange: true, keep_one: true, pickup: false };

/** The reasons offered to the customer, in the order shown. */
export const REASON_CHOICES: { id: Reason; label: string }[] = [
  { id: "laptop_fit", label: "My laptop doesn't fit" },
  { id: "smaller", label: "It's smaller than I expected" },
  { id: "colour", label: "The colour looks different" },
  { id: "bracketing", label: "I ordered more than one to choose" },
  { id: "damaged", label: "It arrived damaged" },
  { id: "other", label: "Something else" },
];

export const OTHER_MIN_CHARS = 5;

export interface FlowState {
  step: Step;
  selected: string[];
  reason: Reason | null;
  otherText: string;
  outcome: Outcome | null;
  /** What the outcome was, in words, for the confirmation screen. */
  detail: string;
}

export const initialState: FlowState = { step: "items", selected: [], reason: null, otherText: "", outcome: null, detail: "" };

export type Action =
  | { type: "toggle"; id: string }
  | { type: "to_reason" }
  | { type: "pick_reason"; reason: Reason }
  | { type: "other_text"; text: string }
  | { type: "to_help" }
  | { type: "resolve"; outcome: Outcome; detail: string }
  | { type: "back" }
  | { type: "restart" };

export function reasonReady(s: FlowState): boolean {
  if (!s.reason) return false;
  return s.reason !== "other" || s.otherText.trim().length >= OTHER_MIN_CHARS;
}

export function reducer(s: FlowState, a: Action): FlowState {
  switch (a.type) {
    case "toggle":
      return {
        ...s,
        selected: s.selected.includes(a.id) ? s.selected.filter((i) => i !== a.id) : [...s.selected, a.id],
      };
    case "to_reason":
      return s.selected.length > 0 ? { ...s, step: "reason" } : s;
    case "pick_reason":
      return { ...s, reason: a.reason };
    case "other_text":
      return { ...s, otherText: a.text };
    case "to_help":
      return reasonReady(s) ? { ...s, step: "help" } : s;
    case "resolve":
      return { ...s, step: "done", outcome: a.outcome, detail: a.detail };
    case "back":
      if (s.step === "reason") return { ...s, step: "items" };
      if (s.step === "help") return { ...s, step: "reason" };
      return s;
    case "restart":
      return initialState;
  }
}
