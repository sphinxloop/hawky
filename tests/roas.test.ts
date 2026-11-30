import { describe, expect, it } from "vitest";
import { recommendAction } from "@/lib/actions";
import { catalogueReturnRate, creatives, creativesWithMetrics, digestData, overview, returnFlow, tickets } from "@/lib/data";
import { buildDigest, digestToText } from "@/lib/digest";
import { laptopFit } from "@/lib/fit";
import { IMPACT, NO_CHANGE, PILOT_DEFAULTS, projectImpact, STRONG_EXECUTION } from "@/lib/impact";
import { computeRoas, sortCreatives } from "@/lib/roas";

const ids = (by: "reported" | "after") => sortCreatives(creativesWithMetrics, by).map((c) => c.id);
const action = (id: string) => creativesWithMetrics.find((c) => c.id === id)!.metrics.action;

describe("ROAS after returns", () => {
  it("follows the formula", () => {
    const r = computeRoas({ spend: 1000, orders: 10, grossRevenue: 20000, returnedOrders: 2, returnedUnits: 2 });
    // 20000*0.8 - 2*200 - 2*0.12*0.4*2000
    expect(r.netRevenue).toBeCloseTo(16000 - 400 - 192);
    expect(r.roasAfterReturns).toBeCloseTo(15.408);
  });
  it("survives zero spend and zero orders", () => {
    expect(computeRoas({ spend: 0, orders: 0, grossRevenue: 0, returnedOrders: 0, returnedUnits: 0 }).roasAfterReturns).toBe(0);
  });
  it("flips the ranking", () => {
    expect(ids("reported").slice(0, 4)).toEqual(["riya", "carousel16", "ananya", "sage"]);
    expect(ids("after").slice(0, 4)).toEqual(["studio", "reviews", "comparison", "riya"]);
    expect(ids("after").at(-1)).toBe("ananya");
  });
  it("recommends the planned actions", () => {
    for (const id of ["riya", "carousel16", "ananya", "sage"]) expect(action(id)).toBe("Fix claim");
    for (const id of ["studio", "comparison", "reviews"]) expect(action(id)).toBe("Scale");
    expect(action("voyager")).toBe("Review");
    expect(recommendAction({ roasAfterReturns: 2.5, returnRate: 0.12, claimDrivenShare: 0.9 })).toBe("Scale");
  });
});

describe("seed data", () => {
  it("reconciles SKU and customer splits to the headline rate", () => {
    const orders = overview.skus.reduce((s, x) => s + x.orders, 0);
    const returned = overview.skus.reduce((s, x) => s + x.returned, 0);
    expect(returned / orders).toBeCloseTo(overview.kpis.websiteReturnRate, 3);
    const { firstTime, repeat } = overview.customers;
    expect(firstTime.rate * firstTime.orderShare + repeat.rate * repeat.orderShare).toBeCloseTo(0.216, 3);
  });
  it("keeps creative orders inside their SKU totals", () => {
    for (const [sku, test] of [
      ["Commuter 28L Dusty Rose", "Dusty Rose"],
      ["Commuter 28L Sage Green", "Sage Green"],
      ["Commuter 28L Black", "Black"],
    ]) {
      const row = overview.skus.find((s) => s.sku === sku)!;
      const cs = creatives.filter((c) => c.product === "Commuter 28L" && c.colour === test);
      expect(cs.reduce((s, c) => s + c.orders, 0)).toBeLessThan(row.orders);
      expect(cs.reduce((s, c) => s + c.returnedOrders, 0)).toBeLessThan(row.returned);
    }
  });
  it("links every ticket and the shared weekly numbers", () => {
    for (const c of creatives) for (const t of c.ticketIds) expect(tickets.some((x) => x.id === t)).toBe(true);
    expect(digestData.returnsSaved).toBe(returnFlow.stats.savedThisWeek);
    expect(IMPACT.WEBSITE_RETURN_RATE).toBe(overview.kpis.websiteReturnRate);
  });
});

describe("impact", () => {
  const run = (l: typeof NO_CHANGE) => projectImpact(l, creatives, overview.reasons, catalogueReturnRate);
  it("changes nothing with no levers", () => {
    const r = run(NO_CHANGE);
    expect(r.websiteReturnRate).toBeCloseTo(0.216);
    expect(r.margin.projected).toBeCloseTo(0.09);
    expect(r.savings.total).toBeCloseTo(0);
    expect(r.transitUnits).toBeCloseTo(300);
  });
  it("matches the approved scenarios", () => {
    expect(run(PILOT_DEFAULTS).websiteReturnRate).toBeCloseTo(0.14, 3);
    expect(run(PILOT_DEFAULTS).margin.projected).toBeCloseTo(0.119, 3);
    expect(run(STRONG_EXECUTION).websiteReturnRate).toBeCloseTo(0.108, 3);
    expect(run(STRONG_EXECUTION).margin.projected).toBeCloseTo(0.126, 3);
    expect(run(STRONG_EXECUTION).websiteReturnRate).toBeLessThan(IMPACT.RETURN_TARGET);
  });
  it("keeps RTO out of the customer return rate", () => {
    const a = run({ ...PILOT_DEFAULTS, rtoRate: IMPACT.RTO_RATE_OF_COD });
    const b = run({ ...PILOT_DEFAULTS, rtoRate: 0.12 });
    expect(b.websiteReturnRate).toBe(a.websiteReturnRate);
    expect(b.margin.returnsDelta).toBe(a.margin.returnsDelta);
    expect(b.margin.projected).toBeGreaterThan(a.margin.projected);
    expect(b.rtoOrdersDelta).toBeGreaterThan(0);
  });
  it("keeps exchanged bags in reverse transit", () => {
    const r = run({ ...NO_CHANGE, saveRate: 0.2 });
    const onlyRefundsAvoided = 300 * ((r.websiteReturnRate / 0.216));
    expect(r.transitUnits).toBeGreaterThan(onlyRefundsAvoided);
    expect(r.transitUnits).toBeLessThan(300);
  });
  it("never goes negative at full levers", () => {
    const r = run({ claimGapClosure: 1, budgetShift: 0.5, saveRate: 0.4, myntraRate: 0.15, pdpSmallerCut: 0.4, rtoRate: 0.1 });
    expect(r.websiteReturnRate).toBeGreaterThan(0.05);
    expect(r.transitUnits).toBeGreaterThan(0);
  });
  it("keeps Myntra out of the website rate", () => {
    expect(run({ ...NO_CHANGE, myntraRate: 0.2 }).websiteReturnRate).toBeCloseTo(0.216);
  });
  it("adds up to the margin target", () => {
    for (const l of [PILOT_DEFAULTS, STRONG_EXECUTION]) {
      const m = run(l).margin;
      expect(m.today + m.returnsDelta + m.rtoDelta + m.gap).toBeCloseTo(m.target);
    }
  });
});

describe("digest and fit", () => {
  it("builds one digest for page and text", () => {
    const d = buildDigest(digestData, creativesWithMetrics, tickets);
    const text = digestToText(d);
    expect(d.fix.name).toContain("Riya");
    expect(d.scale.name).toContain("Studio");
    for (const o of d.owners) expect(text).toContain(`${o.name} (${o.role})`);
    for (const x of d.drivers) expect(x.quote.length).toBeGreaterThan(0);
  });
  it("answers will my laptop fit", () => {
    expect([13, 14, 15.6, 16].map((s) => laptopFit(s, 15.6))).toEqual(["fits", "fits", "tight", "no"]);
  });
});
