import { pct } from "@/lib/format";
import type { Side } from "./placement";

export type TourStats = {
  /** Website customer return rate today, 0-1. */
  returnRate: number;
  /** RTO as a share of website orders today, 0-1. */
  rto: number;
  /** Customer return rate in the target view, 0-1. */
  targetRate: number;
  /** The returns target line, 0-1. */
  targetLine: number;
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
      title: "Two different problems",
      body: `Customer returns are ${pct(stats.returnRate)} of website orders. Refused cash-on-delivery parcels (RTO) are another ${pct(stats.rto)}. They need different fixes, so we keep them apart.`,
      url: "/",
      path: "/",
      target: "overview-sankey",
      prefer: ["bottom"],
    },
    {
      title: "Here's the target",
      body: `Cutting fit, size, colour and ordered-two returns by half or more brings returns to ${pct(stats.targetRate)}, under the ${pct(stats.targetLine, 0)} target. This is an assumption the pilot will validate, not a forecast.`,
      url: "/?view=target",
      path: "/",
      target: "overview-toggle",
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
