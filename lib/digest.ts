import { ACTION_WHY } from "./actions";
import type { DigestData } from "./data";
import { pct, roas } from "./format";
import { blended, sortCreatives } from "./roas";
import { REASON_LABEL, type CreativeWithMetrics, type Ticket } from "./types";
import type { Weekly } from "./weekly";

export interface Headline {
  label: string;
  value: string;
  previous: string;
  better: boolean;
}

export interface Digest {
  weekLabel: string;
  headlines: Headline[];
  drivers: { label: string; requests: number; source: string; quote: string; orderId: string }[];
  fix: { name: string; why: string };
  scale: { name: string; why: string };
  alerts: DigestData["alerts"];
  owners: DigestData["owners"];
}

/** One object feeds both the page and the copied text, so they cannot drift apart. */
export function buildDigest(d: DigestData, w: Weekly, creatives: CreativeWithMetrics[], tickets: Ticket[]): Digest {
  const now = blended(creatives);
  const fixable = creatives.filter((c) => c.metrics.action === "Fix claim");
  const lost = (c: CreativeWithMetrics) => c.grossRevenue - c.metrics.netRevenue;
  const fix = [...fixable].sort((a, b) => lost(b) - lost(a))[0];
  const scale = sortCreatives(creatives.filter((c) => c.metrics.action === "Scale"), "after")[0];
  return {
    weekLabel: w.weekLabel,
    headlines: [
      { label: "Website return rate", value: pct(w.returnRate), previous: pct(w.returnRateLastWeek), better: w.returnRate < w.returnRateLastWeek },
      { label: "ROAS after returns", value: roas(now.roasAfterReturns), previous: roas(w.roasAfterReturnsLastWeek), better: now.roasAfterReturns > w.roasAfterReturnsLastWeek },
      { label: "Returns saved", value: String(w.saved), previous: String(w.savedLastWeek), better: w.saved > w.savedLastWeek },
    ],
    drivers: d.drivers.map((x) => {
      const t = tickets.find((t) => t.id === x.ticketId);
      return { label: REASON_LABEL[x.reason], requests: w.requestsByReason[x.reason], source: x.source, quote: t?.quote ?? "", orderId: t?.orderId ?? "" };
    }),
    fix: {
      name: fix.name,
      why: `Reported ${roas(fix.metrics.reportedRoas)}, ${roas(fix.metrics.roasAfterReturns)} after returns. ${pct(fix.metrics.returnRate, 0)} come back. The top reason is ${REASON_LABEL[fix.metrics.topReason].toLowerCase()}, at ${pct(fix.reasonMix[fix.metrics.topReason], 0)} of returns. ${ACTION_WHY["Fix claim"]}`,
    },
    scale: {
      name: scale.name,
      why: `Reported ${roas(scale.metrics.reportedRoas)}, ${roas(scale.metrics.roasAfterReturns)} after returns, the best in the account. Only ${pct(scale.metrics.returnRate, 0)} come back.`,
    },
    alerts: d.alerts,
    owners: d.owners,
  };
}

export function digestToText(d: Digest): string {
  return [
    `Breltz returns: ${d.weekLabel}`,
    "Sample data modelled on the Breltz discovery call. Illustrative, not real.",
    "",
    "HEADLINES (vs last week)",
    ...d.headlines.map((h) => `- ${h.label}: ${h.value} (was ${h.previous})`),
    "",
    "TOP RETURN DRIVERS",
    ...d.drivers.map((x, i) => `${i + 1}. ${x.label}: ${x.requests} return requests. ${x.source}. "${x.quote}" (${x.orderId})`),
    "",
    `FIX THIS AD: ${d.fix.name}. ${d.fix.why}`,
    `SCALE THIS AD: ${d.scale.name}. ${d.scale.why}`,
    "",
    "LISTING AND CLAIM ALERTS",
    ...d.alerts.map((a) => `- ${a.title}. ${a.detail}`),
    "",
    "OWNERS",
    ...d.owners.map((o) => `- ${o.name} (${o.role}): ${o.line}`),
  ].join("\n");
}
