"use client";

import { ChevronDown, Info, RotateCcw, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { BeforeAfterBar } from "@/components/shared/BeforeAfterBar";
import { ChartCard } from "@/components/shared/ChartCard";
import { InsightCallout } from "@/components/shared/InsightCallout";
import { KpiCard } from "@/components/shared/KpiCard";
import { Term } from "@/components/shared/Term";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Slider } from "@/components/ui/slider";
import { inr, num, pct } from "@/lib/format";
import { IMPACT, NO_CHANGE, PILOT_DEFAULTS, projectImpact, STRONG_EXECUTION, type Levers } from "@/lib/impact";
import { QC_REPACK_COST, RETURN_HANDLING_COST, REVERSE_PICKUP_COST, SECONDS_LOSS_OF_AOV, SECONDS_SHARE } from "@/lib/roas";
import { REASON_LABEL, REASONS, type Creative, type ReasonMix } from "@/lib/types";
import { MarginBridge } from "./MarginBridge";

interface Props {
  creatives: Creative[];
  reasons: ReasonMix;
  catalogueReturnRate: number;
}

interface SliderDef {
  key: keyof Levers;
  label: string;
  min: number;
  max: number;
  step: number;
  group: "returns" | "rto";
}

const toSlider = (v: number) => Math.round(v * 1000) / 10;
const fromSlider = (v: number) => Math.round(v * 10) / 1000;

const SLIDERS: SliderDef[] = [
  { key: "claimGapClosure", label: "Claim gap closed", min: 0, max: 100, step: 1, group: "returns" },
  { key: "budgetShift", label: "Budget shifted to Scale ads", min: 0, max: 50, step: 1, group: "returns" },
  { key: "saveRate", label: "Returns saved in the return flow", min: 0, max: 40, step: 1, group: "returns" },
  { key: "myntraRate", label: "Myntra return rate", min: 15, max: toSlider(IMPACT.MYNTRA_RETURN_RATE), step: 1, group: "returns" },
  { key: "pdpSmallerCut", label: 'Fewer "smaller than expected" returns', min: 0, max: 40, step: 1, group: "returns" },
  { key: "rtoRate", label: "RTO as a share of COD orders", min: 10, max: toSlider(IMPACT.RTO_RATE_OF_COD), step: 0.5, group: "rto" },
];
const same = (a: Levers, b: Levers) => (Object.keys(a) as (keyof Levers)[]).every((k) => Math.abs(a[k] - b[k]) < 1e-9);
const signedNum = (v: number) => `${v < 0 ? "−" : "+"}${num(Math.abs(v))}`;
const lakh = (v: number) => `₹${(Math.abs(v) / 1e5).toFixed(2)} L`;
const signedInr = (v: number) => (v < 0 ? `−${lakh(v)}` : `+${lakh(v)}`);

export function ImpactExplorer({ creatives, reasons, catalogueReturnRate }: Props) {
  const [levers, setLevers] = useState<Levers>(PILOT_DEFAULTS);
  const A = IMPACT;

  const r = useMemo(() => projectImpact(levers, creatives, reasons, catalogueReturnRate), [levers, creatives, reasons, catalogueReturnRate]);
  const noShift = useMemo(
    () => projectImpact({ ...levers, budgetShift: 0 }, creatives, reasons, catalogueReturnRate),
    [levers, creatives, reasons, catalogueReturnRate],
  );

  const todayRto = A.COD_SHARE * A.RTO_RATE_OF_COD;
  const reached = r.websiteReturnRate < A.RETURN_TARGET;
  const gapTotal = A.MARGIN_TARGET - A.MARGIN_TODAY;
  const closed = (r.margin.projected - A.MARGIN_TODAY) / gapTotal;
  const shiftOrders = r.adOrdersDelta - noShift.adOrdersDelta;
  const shiftMargin = r.margin.projected - noShift.margin.projected;

  const set = (k: keyof Levers, v: number) => setLevers((l) => ({ ...l, [k]: v }));

  const assumption: Record<keyof Levers, string> = {
    claimGapClosure: `Closes this share of the gap between each "Fix claim" ad and the catalogue ad's ${pct(catalogueReturnRate)} return rate. A fully honest claim may convert ${pct(A.CLAIM_FIX_CONVERSION_LOSS, 0)} less.`,
    budgetShift: `Moves this share of "Fix claim" spend to "Scale" ads at the same total spend. Moved budget earns ${pct(A.SCALE_EFFICIENCY, 0)} of each ad's reported ROAS.`,
    saveRate: `Share of fit, size, colour and bracketing returns saved. ${pct(A.EXCHANGE_SHARE, 0)} of saves are exchanges, where a pickup still happens.`,
    myntraRate: `Once the listing is corrected. Today it is ${pct(A.MYNTRA_RETURN_RATE, 0)}. Myntra is kept apart from the website rate.`,
    pdpSmallerCut: `A size image with a person and reviews with photos cut "smaller than expected" returns by this share (currently ${pct(reasons.smaller, 0)} of returns).`,
    rtoRate: `Today ${pct(A.RTO_RATE_OF_COD)} of COD orders, and COD is ${pct(A.COD_SHARE, 0)} of orders. ${pct(A.RTO_DELIVERED_SHARE, 0)} of avoided RTO gets delivered, the rest is cancelled before dispatch. Each refused parcel costs ₹${A.RTO_COST}.`,
  };

  const renderSlider = (d: SliderDef) => {
    const v = toSlider(levers[d.key]);
    return (
      <div key={d.key} className="py-3">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-medium text-foreground">{d.label}</span>
          <span className="font-semibold tabular-nums text-foreground">{v}%</span>
        </div>
        <Slider
          className="mt-2"
          aria-label={d.label}
          min={d.min}
          max={d.max}
          step={d.step}
          value={[v]}
          onValueChange={(val) => set(d.key, fromSlider(Array.isArray(val) ? val[0] : val))}
        />
        <p className="mt-2 text-xs leading-snug text-muted-foreground">{assumption[d.key]}</p>
        {d.key === "budgetShift" ? (
          <div className="mt-2 space-y-2">
            <p className="text-xs font-medium text-foreground">Fix the claim first, then scale.</p>
            {levers.budgetShift > 0 ? (
              <p className="flex gap-2 rounded-lg bg-warn-soft p-2 text-xs leading-snug text-warn">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Versus no shift, website orders {shiftOrders < 0 ? "fall" : "rise"} by {num(Math.abs(shiftOrders))} a month and margin{" "}
                  {shiftMargin < 0 ? "falls" : "rises"} by {Math.abs(shiftMargin * 100).toFixed(1)} points.
                </span>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  };

  const money: { label: string; note: string; value: number }[] = [
    { label: "Reverse logistics", note: `${inr(RETURN_HANDLING_COST)} per pickup avoided`, value: r.savings.reverseLogistics },
    { label: "Seconds-sale loss avoided", note: `${pct(SECONDS_SHARE, 0)} of returns sell as seconds at ${pct(SECONDS_LOSS_OF_AOV, 0)} off`, value: r.savings.seconds },
    { label: "Recovered revenue", note: "revenue, not profit", value: r.savings.recoveredRevenue },
    { label: "RTO freight", note: `₹${A.RTO_COST} per refused parcel avoided`, value: r.savings.rtoFreight },
    { label: "RTO revenue", note: "delivered instead of refused, revenue not profit", value: r.savings.rtoRevenue },
  ];
  const moneyMax = Math.max(...money.map((m) => Math.abs(m.value)), 1);

  const presetBtn = (label: string, l: Levers) => (
    <Button variant={same(levers, l) ? "default" : "outline"} size="sm" aria-pressed={same(levers, l)} onClick={() => setLevers(l)}>
      {label}
    </Button>
  );

  const assumptions: [string, string][] = [
    ["Monthly revenue", inr(A.MONTHLY_REVENUE)],
    ["Website share of revenue", pct(A.WEBSITE_REVENUE_SHARE, 0)],
    ["Myntra share of revenue", pct(A.MYNTRA_REVENUE_SHARE, 0)],
    ["Website average order value", inr(A.WEBSITE_AOV)],
    ["Myntra average order value", inr(A.MYNTRA_AOV)],
    ["Product gross margin", pct(A.PRODUCT_GROSS_MARGIN, 0)],
    ["Website customer return rate today", pct(A.WEBSITE_RETURN_RATE)],
    ["Return target", pct(A.RETURN_TARGET, 0)],
    ["Catalogue ad return rate", pct(catalogueReturnRate)],
    ["Site return reasons", REASONS.map((x) => `${REASON_LABEL[x]} ${pct(reasons[x], 0)}`).join(", ")],
    ["Myntra return rate today", pct(A.MYNTRA_RETURN_RATE, 0)],
    ["Contribution margin today", pct(A.MARGIN_TODAY, 0)],
    ["Contribution margin target", pct(A.MARGIN_TARGET, 0)],
    ["Commuter units in reverse transit today", num(A.TRANSIT_UNITS)],
    ["Extra orders from moved budget, versus reported ROAS", pct(A.SCALE_EFFICIENCY, 0)],
    ["Orders lost on a fully fixed claim", pct(A.CLAIM_FIX_CONVERSION_LOSS, 0)],
    ["Saved returns that are exchanges", pct(A.EXCHANGE_SHARE, 0)],
    ["COD share of orders", pct(A.COD_SHARE, 0)],
    ["RTO rate of COD orders today", pct(A.RTO_RATE_OF_COD)],
    ["Freight lost per refused COD order", `₹${A.RTO_COST}`],
    ["Avoided RTO that gets delivered", pct(A.RTO_DELIVERED_SHARE, 0)],
    ["Reverse pickup, per return", inr(REVERSE_PICKUP_COST)],
    ["QC and repack, per return", inr(QC_REPACK_COST)],
    ["Returns sold as seconds", pct(SECONDS_SHARE, 0)],
    ["Price loss on a second", pct(SECONDS_LOSS_OF_AOV, 0)],
  ];

  return (
    <div>
      <p className="mb-4 inline-flex items-center gap-2 rounded-lg border border-warn bg-warn-soft px-3 py-1.5 text-sm font-medium text-warn">
        <Info className="size-4" aria-hidden="true" />
        Directional estimate. To be validated in a 2-week pilot.
      </p>

      <InsightCallout>
        {reached
          ? `At these settings the website customer return rate falls from ${pct(A.WEBSITE_RETURN_RATE)} to ${pct(r.websiteReturnRate)}, under the ${pct(A.RETURN_TARGET, 0)} target.`
          : `At these settings the website customer return rate moves from ${pct(A.WEBSITE_RETURN_RATE)} to ${pct(r.websiteReturnRate)}, still above the ${pct(A.RETURN_TARGET, 0)} target.`}{" "}
        Margin moves from {pct(A.MARGIN_TODAY, 0)} to {pct(r.margin.projected)},{" "}
        {closed < 0
          ? `so margin falls by ${(Math.abs(r.margin.projected - A.MARGIN_TODAY) * 100).toFixed(1)} points and moves away from ${pct(A.MARGIN_TARGET, 0)}.`
          : `which closes ${Math.round(closed * 100)}% of the ${(gapTotal * 100).toFixed(0)}-point gap to ${pct(A.MARGIN_TARGET, 0)}.`}
      </InsightCallout>

      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        <aside className="self-start rounded-xl border border-border bg-card p-5 xl:sticky xl:top-12" aria-label="Levers">
          <div className="flex flex-wrap gap-2">
            {presetBtn("Pilot defaults", PILOT_DEFAULTS)}
            {presetBtn("Strong execution", STRONG_EXECUTION)}
            <Button variant="ghost" size="sm" onClick={() => setLevers(NO_CHANGE)}>
              <RotateCcw aria-hidden="true" />
              Reset to today
            </Button>
          </div>
          <h2 className="mt-5 text-sm font-semibold text-foreground">Returns levers</h2>
          <div className="divide-y divide-border">{SLIDERS.filter((s) => s.group === "returns").map(renderSlider)}</div>
          <h2 className="mt-4 text-sm font-semibold text-foreground">
            <Term term="RTO" /> lever
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">WhatsApp COD confirmation before dispatch + prepaid nudge</p>
          <div>{SLIDERS.filter((s) => s.group === "rto").map(renderSlider)}</div>
        </aside>

        <div className="min-w-0 space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4">
              <BeforeAfterBar
                label="Website customer return rate"
                beforeLabel="Today"
                before={A.WEBSITE_RETURN_RATE}
                afterLabel="Projected"
                after={r.websiteReturnRate}
                stacked
                max={0.3}
                format="pct"
                target={A.RETURN_TARGET}
                afterTone={reached ? "good" : "warn"}
              />
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <BeforeAfterBar
                label="Myntra return rate (separate)"
                beforeLabel="Today"
                before={A.MYNTRA_RETURN_RATE}
                afterLabel="Projected"
                after={r.myntraReturnRate}
                stacked
                max={0.4}
                format="pct"
                afterTone={r.myntraReturnRate < A.MYNTRA_RETURN_RATE ? "good" : "neutral"}
              />
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <BeforeAfterBar
                label="Refused COD orders (RTO), % of website orders"
                beforeLabel="Today"
                before={todayRto}
                afterLabel="Projected"
                after={r.rtoShareOfWebsiteOrders}
                stacked
                max={0.07}
                format="pct"
                afterTone={r.rtoShareOfWebsiteOrders < todayRto ? "good" : "neutral"}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4">
              <BeforeAfterBar
                label="Commuter units in reverse transit"
                beforeLabel="Today"
                before={A.TRANSIT_UNITS}
                afterLabel="Projected"
                after={r.transitUnits}
                stacked
                max={A.TRANSIT_UNITS * 1.1}
                format="num"
                afterTone={r.transitUnits < A.TRANSIT_UNITS ? "good" : "neutral"}
              />
            </div>
            <KpiCard
              label="Monthly impact"
              value={signedInr(r.savings.total)}
              tone={r.savings.total >= 0 ? "neutral" : "bad"}
              sub="Per month, from the breakdown below. Includes recovered revenue, which is not profit."
            />
            <div className="flex h-full flex-col rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">Orders effect, per month</p>
              <dl className="mt-2 space-y-1.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">From ad levers</dt>
                  <dd className="font-semibold tabular-nums text-foreground">{signedNum(r.adOrdersDelta)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">From fewer RTO</dt>
                  <dd className="font-semibold tabular-nums text-foreground">{signedNum(r.rtoOrdersDelta)}</dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-muted-foreground">Website orders. Shown apart so ads and RTO are never blended.</p>
            </div>
          </div>

          <ChartCard
            takeaway={`The levers add up to ${signedInr(r.savings.total)} a month, ${
              r.savings.recoveredRevenue + r.savings.rtoRevenue < 0
                ? `with revenue down ${lakh(r.savings.recoveredRevenue + r.savings.rtoRevenue)}`
                : `${lakh(r.savings.recoveredRevenue + r.savings.rtoRevenue)} of it recovered revenue`
            }`}
            description="Recovered revenue is revenue, not profit. The rest is cost avoided."
          >
            <ul className="space-y-3">
              {money.map((m) => (
                <li key={m.label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
                  <span className="text-foreground">
                    {m.label} <span className="text-xs text-muted-foreground">({m.note})</span>
                  </span>
                  <span className="text-right font-medium tabular-nums text-foreground">{signedInr(m.value)}</span>
                  <div className="col-span-2 h-2 rounded-r-[4px] bg-muted">
                    <div
                      className={`h-2 rounded-r-[4px] ${m.value < 0 ? "bg-bad" : "bg-mark"}`}
                      style={{ width: `${(Math.abs(m.value) / moneyMax) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </ChartCard>

          <ChartCard
            takeaway={`Margin goes from ${pct(A.MARGIN_TODAY, 0)} to ${pct(r.margin.projected)}, ${r.margin.gap > 0 ? `${(r.margin.gap * 100).toFixed(1)} points short of ${pct(A.MARGIN_TARGET, 0)}` : `past the ${pct(A.MARGIN_TARGET, 0)} target`}`}
            description="Contribution margin bridge for one projected month."
          >
            <MarginBridge
              today={A.MARGIN_TODAY}
              returnsDelta={r.margin.returnsDelta}
              rtoDelta={r.margin.rtoDelta}
              projected={r.margin.projected}
              target={A.MARGIN_TARGET}
            />
            <p className="mt-4 text-sm text-muted-foreground">
              The rest of the gap is out of pilot scope: ad efficiency from reallocating spend by <Term term="ROAS after returns" /> once claims are fixed, and pricing
              and discount discipline on creator codes.
            </p>
          </ChartCard>

          <Collapsible className="rounded-xl border border-border bg-card">
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 rounded-xl p-4 text-left text-sm font-semibold text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              Assumptions behind every number
              <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <dl className="grid gap-x-8 gap-y-1.5 border-t border-border p-4 text-sm sm:grid-cols-2">
                {assumptions.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-border/60 py-1">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium tabular-nums text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
              <ul className="list-disc space-y-1 border-t border-border p-4 pl-8 text-sm text-muted-foreground">
                <li>Exchanges count as saved, but the bag still travels back.</li>
                <li>Levers apply in sequence: ads, then product page, then return flow.</li>
              </ul>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>
    </div>
  );
}
