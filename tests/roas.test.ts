import { describe, expect, it } from "vitest";
import { recommendAction } from "@/lib/actions";
import { bridge, creatives, creativesWithMetrics, digestData, flow, flowInputs, overview, tickets, weekly } from "@/lib/data";
import { buildDigest, digestToText } from "@/lib/digest";
import { laptopFit } from "@/lib/fit";
import { computeFlow, cutFor, rtoOfCod } from "@/lib/flow";
import { computeRoas, sortCreatives } from "@/lib/roas";
import { REASONS } from "@/lib/types";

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
  it("reconciles first-time and repeat customers to the headline rate", () => {
    const { firstTime, repeat } = overview.customers;
    expect(firstTime.rate * firstTime.orderShare + repeat.rate * repeat.orderShare).toBeCloseTo(flow.today.returnRate, 3);
  });
  it("uses one return rate everywhere", () => {
    expect(overview.channels.find((c) => c.channel === "Website")!.rate).toBeCloseTo(flow.today.returnRate, 4);
    expect(overview.monthly.at(-1)!.rate).toBeCloseTo(flow.today.returnRate, 4);
    expect(weekly.requests / weekly.orders).toBeCloseTo(flow.today.returnRate, 3);
  });
  it("links every ticket", () => {
    for (const c of creatives) for (const t of c.ticketIds) expect(tickets.some((x) => x.id === t)).toBe(true);
  });
});

describe("overview flow", () => {
  it("matches the approved numbers today", () => {
    const f = flow.today;
    expect([f.orders, f.rto, f.delivered, f.returned, f.kept]).toEqual([10000, 613, 9387, 2160, 7227]);
    expect(f.groups).toEqual({ fit: 1534, bracketing: 302, damagedOther: 324 });
    expect((f.returnRate * 100).toFixed(1)).toBe("21.6");
    expect((f.rtoRate * 100).toFixed(1)).toBe("6.1");
    expect(rtoOfCod(f, overview.kpis.codShare)).toBeCloseTo(0.175, 3);
    expect(Math.round((f.groups.fit / f.returned) * 100)).toBe(71);
  });
  it("matches the approved numbers for the target", () => {
    const f = flow.target;
    expect([f.orders, f.rto, f.delivered, f.returned, f.kept]).toEqual([10000, 420, 9580, 1186, 8394]);
    expect(f.groups).toEqual({ fit: 711, bracketing: 151, damagedOther: 324 });
    expect((f.returnRate * 100).toFixed(1)).toBe("11.9");
    expect((f.rtoRate * 100).toFixed(1)).toBe("4.2");
    expect(f.returnRate).toBeLessThan(overview.kpis.returnTarget);
  });
  it("conserves orders and keeps RTO out of the return rate", () => {
    for (const f of [flow.today, flow.target]) {
      expect(f.rto + f.kept + f.returned).toBe(f.orders);
      expect(f.groups.fit + f.groups.bracketing + f.groups.damagedOther).toBe(f.returned);
    }
    expect(computeFlow({ ...flowInputs.today, rto: 0 }).returnRate).toBe(flow.today.returnRate);
  });
  it("cuts each reason as planned", () => {
    expect(bridge.map((b) => b.reason)).toEqual([...REASONS]);
    expect(bridge.map((b) => Math.round(cutFor(flow.today, flow.target, b.reason) * 100) + 0)).toEqual([-60, -50, -50, -50, 0, 0]);
    for (const b of bridge) expect((b.fix ?? "").split(" ").length).toBeLessThanOrEqual(6);
  });
});

describe("weekly numbers", () => {
  it("drives the digest and the return flow", () => {
    expect((weekly.returnRate * 100).toFixed(1)).toBe("19.0");
    expect((weekly.returnRateLastWeek * 100).toFixed(1)).toBe("19.4");
    expect(weekly.eligible).toBe(336);
    expect(digestData.drivers.map((x) => weekly.requestsByReason[x.reason])).toEqual([103, 95, 83]);
  });
});

describe("digest and fit", () => {
  it("builds one digest for page and text", () => {
    const d = buildDigest(digestData, weekly, creativesWithMetrics, tickets);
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
