import { describe, expect, it } from "vitest";
import { mergeClaims } from "@/lib/claim-check/merge";
import { checkWithRules } from "@/lib/claim-check/rules";
import { runClaimCheck } from "@/lib/claim-check/run";
import type { Claim } from "@/lib/claim-check/schema";
import { riskOf } from "@/lib/claim-check/score";
import { claimExamples, commuter, creatives } from "@/lib/data";
import type { SourceType } from "@/lib/types";

const rules = (text: string, s: SourceType = "meta_ad") => checkWithRules(text, commuter, s);
const has = (cs: Claim[], verdict: Claim["verdict"], field: Claim["specField"]) => cs.some((c) => c.verdict === verdict && c.specField === field);
const example = (id: string) => {
  const e = claimExamples.find((x) => x.id === id)!;
  return rules(e.text, e.sourceType);
};
const creative = (id: string) => {
  const c = creatives.find((x) => x.id === id)!;
  return rules(c.claimText, c.sourceType);
};

describe("preloaded examples", () => {
  it("16-inch carousel", () => {
    const cs = example("carousel16");
    expect(has(cs, "contradiction", "laptop")).toBe(true);
    expect(has(cs, "match", "capacity")).toBe(true);
    expect(has(cs, "match", "compartment")).toBe(true);
    expect(riskOf(cs).riskBand).toBe("High");
  });
  it("Riya video script", () => {
    const cs = example("riya");
    expect(has(cs, "risky", "scale")).toBe(true);
    expect(has(cs, "risky", "laptop")).toBe(true);
    expect(riskOf(cs).riskBand).toBe("High");
  });
  it("Myntra listing", () => {
    const cs = example("myntra");
    expect(has(cs, "contradiction", "capacity")).toBe(true);
    expect(has(cs, "contradiction", "sleeve")).toBe(true);
    expect(has(cs, "contradiction", "other")).toBe(true);
    expect(has(cs, "match", "laptop")).toBe(true);
    expect(riskOf(cs).riskBand).toBe("High");
  });
  it("Ananya reel", () => {
    const cs = example("ananya");
    expect(has(cs, "risky", "colour")).toBe(true);
    expect(has(cs, "contradiction", "colour")).toBe(true);
    expect(riskOf(cs).riskBand).toBe("High");
  });
  it("gives every non-match a reason and a rewrite", () => {
    for (const e of claimExamples)
      for (const c of rules(e.text, e.sourceType).filter((x) => x.verdict !== "match")) {
        expect(c.reason.length).toBeGreaterThan(0);
        expect(c.rewrite.length).toBeGreaterThan(0);
      }
  });
  it("rates the Scale creatives as low risk", () => {
    for (const id of ["studio", "comparison", "reviews"]) expect(riskOf(creative(id)).riskBand, id).toBe("Low");
  });
});

describe("rule details", () => {
  it.each(["Fits up to 16-inch laptops", "Fits a 16 inch laptop", 'Fits 16" laptops', "Fits 16″ laptops", "Fits up to 15.7-inch laptops", "Fits any laptop"])("contradiction: %s", (t) => {
    expect(has(rules(t), "contradiction", "laptop")).toBe(true);
  });
  it.each(["Fits laptops up to 15.6 inches", "Fits a 14-inch laptop", "Does not fit 16-inch laptops"])("no laptop contradiction: %s", (t) => {
    expect(has(rules(t), "contradiction", "laptop")).toBe(false);
    expect(has(rules(t), "match", "laptop")).toBe(true);
  });
  it.each([
    "Don't worry about your 16-inch laptop, it fits.",
    "No more squeezing: fits 16-inch laptops",
    "You'll never need another bag for your 16-inch laptop",
    "Not only fits 16-inch laptops but your lunch too",
    "Without a doubt it fits a 16-inch MacBook",
    "Fits laptops larger than 16 inches",
    "Fits the MacBook Pro 16",
    "Fits 16'' laptops",
    "Fits a sixteen-inch laptop",
    "Unlike the Voyager, the Commuter fits 16-inch laptops",
    "Fits 16-inch laptops, unlike the Voyager",
    "Tired of bags that don't fit your 16-inch laptop?",
    "If your old bag doesn't fit your 16-inch laptop, the Commuter 28L does.",
    "Other bags can't hold a 16-inch laptop but ours can",
    "Most backpacks won't fit 16-inch laptops and this one will",
    "Don't take chances with your 16-inch MacBook.",
    "Fits up to 16-inch laptops, or pick the Voyager 40L for travel",
    "The Commuter 28L backpack for work fits up to 16-inch laptops, and the Voyager is for travel",
    "Smaller than the Voyager yet fits 16-inch laptops",
    "Not a Voyager, but it fits 16-inch laptops",
    "Pick the Voyager for trips and this bag for 16-inch laptops",
  ])("is not fooled: %s", (t) => {
    expect(has(rules(t), "contradiction", "laptop")).toBe(true);
    expect(has(rules(t), "match", "laptop")).toBe(false);
  });
  it.each([    "Not for 16-inch laptops", "The Commuter does not fit 16-inch laptops", "Commuter 28L: does not fit 16-inch laptops.", "This bag won't fit a 16-inch laptop", "If your laptop is 16 inches, choose the Voyager", "The Voyager fits 16-inch laptops", "Won't comfortably fit a 16-inch laptop", "No laptops over 16 inches"])("honest exclusion: %s", (t) => {
    expect(has(rules(t), "contradiction", "laptop")).toBe(false);
  });
  it.each([
    "Need more? The Voyager holds 40 litres.",
    "Commuter 28L. Need more? The Voyager holds 40 litres.",
    "Voyager (40L) is for travel",
    "Dusty Rose is a muted brownish pink, not a peachy pink.",
    "Fits a 15.6-inch laptop, a lunch box and a water bottle.",
    "Huge Diwali sale!",
    "A massive thank you to our customers",
    "Side pocket takes a 0.75L bottle",
    "10L+ bags sold",
    "This is not the Commuter 30.",
    "Riya is 5'11\" and it fits well",
    "An 18-inch tall bag that fits under the seat",
    "48 x 32 x 18 cm",
  ])("no false alarm: %s", (t) => {
    expect(rules(t).filter((c) => c.verdict !== "match")).toEqual([]);
  });
  it.each([
    ["Don't miss the 30L version", "capacity"],
    ["No extra cost for the removable laptop sleeve", "sleeve"],
    ["Why not a removable laptop sleeve?", "sleeve"],
    ["Does not fit a 14-inch laptop", "laptop"],
    ["A laptop sleeve that zips out", "sleeve"],
    ["Measures 55 x 40 x 20 cm", "dimensions"],
  ] as const)("contradiction: %s", (t, field) => {
    expect(has(rules(t), "contradiction", field)).toBe(true);
  });
  it.each(["Everything fits", "Room for everything", "Fits all your stuff", "It's huge"])("scale: %s", (t) => {
    expect(has(rules(t), "risky", "scale")).toBe(true);
  });
  it("flags the oversize half of a mixed sentence", () => {
    const cs = rules("Does not fit just 14-inch but 16-inch laptops");
    expect(has(cs, "contradiction", "laptop")).toBe(true);
    expect(cs.some((c) => c.reason.startsWith("Correctly says"))).toBe(false);
  });
  it("handles litres", () => {
    expect(has(rules("30L backpack"), "contradiction", "capacity")).toBe(true);
    expect(has(rules("28 litres"), "match", "capacity")).toBe(true);
    expect(has(rules("For more space, see the Voyager 40L"), "contradiction", "capacity")).toBe(false);
  });
  it.each(["note:", "this bag, ", "fits 16-inch laptops ", "Voyager 40L ", "no no not a ", "\"", "15 ", "it ", "without a "])("stays fast on repeated %s", (part) => {
    const start = performance.now();
    rules(part.repeat(Math.floor(4000 / part.length)));
    expect(performance.now() - start).toBeLessThan(1000);
  });
  it("handles sleeve negation", () => {
    expect(has(rules("There is no zip-in sleeve."), "contradiction", "sleeve")).toBe(false);
    expect(has(rules("Comes with a removable laptop sleeve."), "contradiction", "sleeve")).toBe(true);
  });
  it("ignores filters on Black and unfiltered copy", () => {
    expect(has(rules("Golden hour with my black Commuter"), "risky", "colour")).toBe(false);
    expect(has(rules("Dusty Rose, no filter, shot in daylight."), "risky", "colour")).toBe(false);
  });
  it("returns nothing for copy without claims", () => {
    expect(rules("Hello Bengaluru! Sale ends Sunday.")).toEqual([]);
  });
});

describe("LLM merge and fallback", () => {
  const text = "Fits up to 16-inch laptops. A bag for rainy days.";
  const soft: Claim = { quote: "Fits up to 16-inch laptops", verdict: "match", specField: "laptop", reason: "ok", rewrite: "" };
  const extra: Claim = { quote: "A bag for rainy days", verdict: "risky", specField: "other", reason: "Implies rain protection.", rewrite: "Remove it." };
  const invented: Claim = { quote: "Holds a surfboard", verdict: "contradiction", specField: "scale", reason: "x", rewrite: "y" };

  it("cannot be softened by the LLM, and drops invented quotes", () => {
    const m = mergeClaims([soft, extra, invented], rules(text), text);
    expect(has(m, "contradiction", "laptop")).toBe(true);
    expect(has(m, "match", "laptop")).toBe(false);
    expect(m).toContainEqual(extra);
    expect(m).not.toContainEqual(invented);
  });
  it("removes every softer LLM claim on the same words, and keeps Hindi quotes", () => {
    const split: Claim[] = [soft, { ...soft, quote: "16-inch laptops" }];
    expect(has(mergeClaims(split, rules(text), text), "match", "laptop")).toBe(false);
    const hindi: Claim = { quote: "सब कुछ आ जाता है", verdict: "risky", specField: "scale", reason: "x", rewrite: "y" };
    expect(mergeClaims([hindi], [], "इस बैग में सब कुछ आ जाता है।")).toEqual([hindi]);
  });
  it("uses the LLM when it answers", async () => {
    const r = await runClaimCheck(text, commuter, "meta_ad", async () => [extra]);
    expect(r.engine).toBe("llm");
    expect(r.claims).toHaveLength(2);
  });
  it("falls back to rules on error and passes only the error name", async () => {
    const seen: string[] = [];
    const r = await runClaimCheck(text, commuter, "meta_ad", async () => { throw new Error("secret detail"); }, (n) => seen.push(n));
    expect(r.engine).toBe("rules");
    expect(has(r.claims, "contradiction", "laptop")).toBe(true);
    expect(seen).toEqual(["Error"]);
  });
});
