import { pct } from "@/lib/format";
import type { Side } from "./placement";

export type TourStats = {
  /** Website customer return rate, 0-1. */
  returnRate: number;
  /** RTO as a share of website orders, 0-1. */
  rto: number;
  /** Share of returns graded A (unused), 0-1. */
  gradeA: number;
};

export type TourStep = {
  title: string;
  body: string;
  /** Full URL the step lives on, including the query string. */
  url: string;
  path: string;
  target: string;
  /** Sides to try first for the card, before the default order. */
  prefer?: Side[];
};

export function buildSteps(stats: TourStats): TourStep[] {
  return [
    {
      title: "The 30% is two different problems",
      body: `Customer returns are ${pct(stats.returnRate)} of website orders. Refused cash-on-delivery parcels (RTO) are another ${pct(stats.rto)}. They need different fixes, so we keep them apart.`,
      url: "/",
      path: "/",
      target: "overview-split",
    },
    {
      title: `It's not quality: ${pct(stats.gradeA, 0)} of returns are unused`,
      body: `${pct(stats.gradeA, 0)} of returned items come back graded A, as good as new. That points to what ads and pages promise, not to how the bag is made.`,
      url: "/",
      path: "/",
      target: "overview-qc",
    },
    {
      title: "Your best ads cause the most returns",
      body: "Meta counts the sale, never the refund. Switch to ROAS after returns and the ranking changes: the top-reported ads drop below the plain catalogue ad.",
      url: "/creatives?sort=after",
      path: "/creatives",
      target: "creatives-toggle",
    },
    {
      title: "Catch misleading claims before launch",
      body: "The 16-inch laptop example is running now. Every claim is checked against the product spec before the ad goes live.",
      url: "/claim-check?example=carousel16&run=1",
      path: "/claim-check",
      target: "claim-input",
      prefer: ["left"],
    },
    {
      title: "Save the return before the pickup",
      body: "Ask a better question, then help: a fit tip, an exchange, or one pickup instead of two. Try the flow on the phone.",
      url: "/return-flow",
      path: "/return-flow",
      target: "return-phone",
    },
  ];
}
