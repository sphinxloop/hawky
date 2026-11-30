import type { Product, SourceType } from "../types";
import type { Claim } from "./schema";

const clean = (s: string) =>
  s
    .replace(/[‘’′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/''/g, '"')
    .replace(/[‐-―]/g, "-");

/** Sentences, without splitting decimals such as 15.6. */
export function sentences(text: string): string[] {
  return clean(text)
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/*
 * Negation is deliberately narrow. A missed negation costs a false alarm that a person dismisses.
 * A wrongly detected one would pass a false claim as correct, which is the failure that matters.
 */
const ADVERB = "(?:comfortably |easily |really |always )?";
const NOT = "(?:does not|doesn't|do not|don't|will not|won't|cannot|can't|is not|isn't|are not|aren't|not)";

const SUBJECT = "(?:it|this|this bag|this backpack|the bag|the backpack|(?:the |our )?(?:breltz )?commuter(?: 28l)?|please note|note)[ ,:]+";
const FILLER = "(?:a|an|any|your|the|laptops?|macbooks?|larger than|bigger than|over|above|up to|of)";
const EXCLUSION = new RegExp(
  "^(?:" + SUBJECT + "){0,3}" + NOT + " " + ADVERB + "(?:fit|hold|take|support|suit|meant for|designed for|made for|for)(?: " + FILLER + ")* $" +
    "|^(?:" + SUBJECT + "){0,3}(?:no|not for)(?: " + FILLER + ")* $",
  "i",
);
const AFFIRMS_LATER = /\b(?:but|however|does|can|will|ours|this one|problem|worr(?:y|ies))\b|\?/i;

/**
 * True only for a plain exclusion about this product: "Does not fit 16-inch laptops", "Not for 16-inch".
 * The whole text before the size must be that exclusion, so "bags that don't fit your 16-inch" does not qualify.
 */
function fitNegated(s: string, index: number): boolean {
  return EXCLUSION.test(s.slice(0, index)) && !AFFIRMS_LATER.test(s.slice(index));
}

/** A negation that sits directly before the phrase. */
function directlyNegated(s: string, index: number): boolean {
  if (/\bwhy not\b/i.test(s.slice(0, index))) return false;
  return /\b(?:no|not|without|isn't|is not|doesn't|does not|won't|will not|can't|cannot|not include|not have|n't have|n't include|come with no|not come with|n't come with|rather than|no longer|unlike)(?: a| an| any| the| our| old| separate| as| so| very| quite)*\s*$/i.test(
    s.slice(0, index),
  );
}

const VOYAGER_COMPARISON = /\b(?:not a|unlike|smaller than|bigger than|larger than|lighter than|like|vs\.?|versus|compared (?:to|with)) (?:the |our )?voyager(?: 40l?)?\b/gi;

/**
 * A claim belongs to the Voyager when it is the last product named before it, or when "in / for / of the Voyager"
 * or a plain "Voyager" heading follows straight after. A Voyager cross-sell later in the sentence does not count.
 */
function aboutVoyager(s: string, index: number): boolean {
  const before = [...s.slice(0, index).matchAll(/\b(voyager|commuter|this bag|this backpack)\b/gi)].at(-1);
  if (before) return before[1].toLowerCase() === "voyager";
  return (
    /^\S+(?:[ -]?(?:litres?|liters?|l|inch(?:es)?|"))?(?: laptops?)?,? (?:(?:in|for|of|with|choose|pick|see|get) (?:the |our )?)?voyager\b/i.test(s.slice(index)) ||
    /^if (?:your|you|the)\b/i.test(s) && /\b(?:choose|pick|see|get|go for|look at|try) (?:the |our )?voyager\b/i.test(s.slice(index))
  );
}

const FILTER_WORDS =
  /\b(golden[- ]hour|sunset|sunrise|warm (?:filters?|tones?|light|glow)|filter(?:ed|s)?|presets?|lightroom|vsco|cosy (?:cafe )?light|glow(?:ing|y)?)\b/i;
const NO_FILTER = /\b(no filters?|unfiltered|without (?:a |any )?filters?)\b/i;
const SENSITIVE_COLOUR = /\b(dusty rose|sage(?: green)?|rose|pink)\b/i;
const WRONG_ROSE = /\b(peachy pink|blush pink|baby pink|hot pink|bright pink|bubblegum|pastel pink|coral)\b/i;
const WRONG_SAGE = /\b(mint|emerald|olive|bright green|forest green|pastel green)\b/i;

const BIG = "(?:huge|massive|enormous|gigantic)";
const SCALE_WORDS = [
  /\bfits? (?:absolutely |literally )?(?:everything|it all|anything|my whole life|your whole life|all (?:of )?(?:your|my) (?:stuff|things|gear|essentials))\b/i,
  /\beverything fits\b/i,
  /\b(?:room|space) for everything\b/i,
  /\b(?:holds?|carries|takes) (?:everything|it all|anything)\b/i,
  /\b(?:so much|tons of|loads of|endless|unlimited) (?:room|space)\b/i,
  /\bstill (?:so much |lots of )?(?:room|space)(?: left)?\b/i,
  new RegExp(`\\b(?:it's|it is|this is|bag is|backpack is|commuter(?: 28l)? is) (?:so |absolutely |honestly |just )?${BIG}\\b(?! (?:sale|discount|savings?|offer|deal|thank))`, "i"),
  new RegExp(`\\b${BIG} (?:bag|backpack|inside|space|room|main|capacity|compartment|interior)\\b`, "i"),
  /\b(?:super |very |really )?(?:spacious|roomy)\b/i,
];

const CARRY_ITEM = /\b(lunch ?box|tiffin|jacket|hoodie|shoes|water bottle|gym clothes|umbrella)\b/gi;

const UNSUPPORTED = [
  { re: /\bwater[- ]?proof\b/i, what: "waterproofing" },
  { re: /\blifetime (?:warranty|guarantee)\b/i, what: "a lifetime warranty" },
  { re: /\b(?:cabin|airline)[- ](?:approved|size|ready)\b/i, what: "airline cabin approval" },
  { re: /\banti[- ]?theft\b/i, what: "anti-theft features" },
];

const WORD_SIZE: Record<string, number> = { fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18 };

interface SizeHit {
  size: number;
  index: number;
}

/** Laptop sizes mentioned in a sentence. Ignores people's heights (5'11") and bag dimensions ("18-inch tall"). */
function laptopSizes(s: string): SizeHit[] {
  const hits: SizeHit[] = [];
  const aboutLaptop = /\b(laptops?|macbooks?|notebooks?|fits?|screens?|devices?)\b/i.test(s);
  if (!aboutLaptop) return hits;
  const numeric = /(?<![\d.'])(\d{2}(?:\.\d{1,2})?)\s*-?\s*(?:inch(?:es)?\b|in(?=\s+(?:laptop|macbook|notebook)|[.,]|$)|")(?!\s*(?:tall|high|wide|deep|long|height|bag|backpack))/gi;
  for (const m of s.matchAll(numeric)) hits.push({ size: Number(m[1]), index: m.index });
  for (const m of s.matchAll(/\b(fourteen|fifteen|sixteen|seventeen|eighteen)[- ]inch(?:es)?\b/gi)) hits.push({ size: WORD_SIZE[m[1].toLowerCase()], index: m.index });
  for (const m of s.matchAll(/\bmacbook(?: pro| air)? (\d{2})\b(?!\s*-?\s*(?:inch|")|\.\d)/gi)) hits.push({ size: Number(m[1]), index: m.index });
  return hits.filter((h) => h.size >= 10 && h.size <= 19);
}

/** Deterministic checker. Always runs, with or without an LLM. */
export function checkWithRules(rawText: string, product: Product, sourceType: SourceType): Claim[] {
  const text = clean(rawText);
  const claims: Claim[] = [];
  const add = (c: Claim) => {
    if (!claims.some((x) => x.specField === c.specField && x.quote === c.quote && x.verdict === c.verdict)) claims.push(c);
  };
  const { maxLaptopIn, capacityL, name, dimensionsCm: d } = product;
  const dims = `${d.h} x ${d.w} x ${d.d} cm`;
  const all = sentences(text);
  const statesCompliantSize = all.some((s) => laptopSizes(s).some((h) => h.size <= maxLaptopIn && !aboutVoyager(s, h.index)));
  const honestScale = statesCompliantSize || /(?<!\d)[4-6]'\d|\btrue[- ]scale\b|\b1[4-9]\d\s*cm\b|\blight layer\b/i.test(text);
  let laptopSizeStated = false;
  let laptopMention: string | null = null;

  for (const quote of all) {
    // "Unlike the Voyager" is a comparison, not the subject. Blank it out, keeping positions.
    const s = quote.replace(VOYAGER_COMPARISON, (m) => " ".repeat(m.length));

    // Laptop size
    // Wrongly excluding a size that fits also misleads.
    for (const { size, index } of laptopSizes(s)) {
      if (aboutVoyager(s, index)) continue;
      laptopSizeStated = true;
      if (size <= maxLaptopIn) {
        add(
          fitNegated(s, index) && !/(?:larger|bigger) than|over|above/i.test(s)
            ? { quote, verdict: "contradiction", specField: "laptop", reason: `Says ${size}-inch does not fit, but the spec for max laptop is ${maxLaptopIn} inches.`, rewrite: `Fits laptops up to ${maxLaptopIn} inches.` }
            : { quote, verdict: "match", specField: "laptop", reason: `${size}" is within the ${maxLaptopIn}" max laptop spec.`, rewrite: "" },
        );
      } else if (fitNegated(s, index)) {
        add({ quote, verdict: "match", specField: "laptop", reason: `Correctly says ${size}" is not supported. The spec is up to ${maxLaptopIn}".`, rewrite: "" });
      } else {
        add({
          quote,
          verdict: "contradiction",
          specField: "laptop",
          reason: `Says ${size}-inch, but the spec for max laptop is ${maxLaptopIn} inches.`,
          rewrite: `Fits laptops up to ${maxLaptopIn} inches.`,
        });
      }
    }
    const anyLaptop = /\b(?:any|all|every)(?: size)? laptops?\b/i.exec(s);
    if (anyLaptop && !aboutVoyager(s, anyLaptop.index) && !fitNegated(s, anyLaptop.index)) {
      laptopSizeStated = true;
      add({ quote, verdict: "contradiction", specField: "laptop", reason: `Not every laptop fits. The spec for max laptop is ${maxLaptopIn} inches.`, rewrite: `Fits laptops up to ${maxLaptopIn} inches.` });
    }
    if (!laptopMention && !/\bvoyager\b/i.test(s) && /\b(my|your|the|a) (?:laptop|macbook)\b/i.test(s)) laptopMention = quote;

    // Capacity. Skips decimals such as 0.75L and Indian lakh counts such as "10L+ sold".
    for (const m of s.matchAll(/(?<![\d.])(\d{2}(?:\.\d)?)\s*-?\s*(?:litres?|liters?|ltrs?|l)\b(?!\+)(?!\s*(?:bags|sold|customers|orders|happy|people|followers|bottle))/gi)) {
      if (aboutVoyager(s, m.index)) continue;
      const litres = Number(m[1]);
      if (litres === capacityL) {
        add({ quote: m[0], verdict: "match", specField: "capacity", reason: `Matches the ${capacityL} litre capacity spec.`, rewrite: "" });
      } else if (!directlyNegated(s, m.index)) {
        add({ quote, verdict: "contradiction", specField: "capacity", reason: `Says ${litres} litres, but the capacity spec is ${capacityL} litres.`, rewrite: `${capacityL} litres (${dims}).` });
      }
    }
    const oldName = /\bcommuter 30\b(?!%)/i.exec(s);
    if (oldName && !directlyNegated(s, oldName.index)) {
      add({ quote, verdict: "contradiction", specField: "other", reason: `Names the discontinued Commuter 30. The current product is the ${name}.`, rewrite: `Breltz ${name} Laptop Backpack.` });
    }

    // Dimensions
    const dim = /(\d{2})\s*(?:cm)?\s*[x×]\s*(\d{2})\s*(?:cm)?\s*[x×]\s*(\d{2})\s*cm\b/i.exec(s);
    if (dim && !aboutVoyager(s, dim.index)) {
      const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b).join();
      const same = sorted([Number(dim[1]), Number(dim[2]), Number(dim[3])]) === sorted([d.h, d.w, d.d]);
      add(
        same
          ? { quote: dim[0], verdict: "match", specField: "dimensions", reason: `Matches the ${dims} spec.`, rewrite: "" }
          : { quote, verdict: "contradiction", specField: "dimensions", reason: `Says ${dim[0]}, but the spec is ${dims}.`, rewrite: `${dims}.` },
      );
    }

    // Sleeve
    const sleeve = /\b(?:zip[- ]?(?:in|out|on)|removable|detachable|zippable)\b[^.]{0,20}\bsleeve\b|\bsleeve\b[^.]{0,20}\bzips? (?:in|out|off)\b/i.exec(s);
    if (sleeve && !aboutVoyager(s, sleeve.index)) {
      if (directlyNegated(s, sleeve.index)) {
        add({ quote, verdict: "match", specField: "sleeve", reason: "Correctly says there is no zip-in sleeve.", rewrite: "" });
      } else if (!product.zipInSleeve) {
        add({ quote, verdict: "contradiction", specField: "sleeve", reason: `The ${name} has no zip-in sleeve. It has a built-in padded compartment.`, rewrite: "Built-in padded laptop compartment. Replace any photo that shows the zip-in sleeve." });
      }
    }

    // Compartment
    const comp = /\b(?:built-in )?padded (?:laptop )?compartment\b/i.exec(s);
    if (comp && !directlyNegated(s, comp.index)) {
      add({ quote: comp[0], verdict: "match", specField: "compartment", reason: "The spec lists a built-in padded compartment at the rear.", rewrite: "" });
    }

    // Colour words that are simply wrong
    const rose = WRONG_ROSE.exec(s);
    const sage = WRONG_SAGE.exec(s);
    if (rose && /\b(dusty rose|rose)\b/i.test(text) && !directlyNegated(s, rose.index)) {
      add({ quote, verdict: "contradiction", specField: "colour", reason: "Dusty Rose is a muted brownish pink in daylight. This describes a brighter pink.", rewrite: "Dusty Rose: a muted, brownish pink. Shown in daylight." });
    } else if (sage && /\bsage\b/i.test(text) && !directlyNegated(s, sage.index)) {
      add({ quote, verdict: "contradiction", specField: "colour", reason: "Sage Green is a greyish green in daylight. This describes a different green.", rewrite: "Sage Green: a greyish green. Shown in daylight." });
    }
    // Filters and warm light on sensitive colours
    const f = FILTER_WORDS.exec(s);
    if (f && SENSITIVE_COLOUR.test(text) && !NO_FILTER.test(s)) {
      const isSage = /\bsage\b/i.test(text);
      add({
        quote,
        verdict: "risky",
        specField: "colour",
        reason: `"${f[0]}" changes how ${isSage ? "Sage Green (a greyish green)" : "Dusty Rose (a muted brownish pink)"} looks. Colour is the top return reason for this shade.`,
        rewrite: "Keep the reel, and add a 2-second daylight end frame: \"True colour, no filter\".",
      });
    }

    // Scale
    const hit = SCALE_WORDS.map((re) => re.exec(s)).find((m) => m && !directlyNegated(s, m.index) && !aboutVoyager(s, m.index));
    if (hit) {
      add({
        quote,
        verdict: "risky",
        specField: "scale",
        reason: `"${hit[0].trim()}" makes the bag sound bigger than ${capacityL} litres (${dims}).`,
        rewrite: `${capacityL} litres: a laptop up to ${maxLaptopIn} inches, a lunch box and a light layer.`,
      });
    }
    const items = new Set([...s.matchAll(CARRY_ITEM)].map((m) => m[0].toLowerCase()));
    if (items.size >= 2 && !honestScale && !/\bvoyager\b/i.test(s)) {
      add({
        quote,
        verdict: "risky",
        specField: "scale",
        reason: "Shows several items going in without saying the laptop size or the creator's height, so the bag looks roomier than it is.",
        rewrite: "Say it on screen: \"I'm 5'2\", and this is a 13-inch laptop.\" Show a 15.6-inch laptop as well.",
      });
    }

    // Claims the spec does not support
    for (const u of UNSUPPORTED) {
      const m = u.re.exec(s);
      if (m && !directlyNegated(s, m.index)) {
        add({ quote, verdict: "risky", specField: "other", reason: `The spec does not list ${u.what}.`, rewrite: `Remove "${m[0]}" unless it has been tested.` });
      }
    }
  }

  if (laptopMention && !laptopSizeStated && sourceType !== "marketplace_listing") {
    add({
      quote: laptopMention,
      verdict: "risky",
      specField: "laptop",
      reason: `A laptop is shown but its size is not stated. Viewers with a ${maxLaptopIn}" laptop assume the same spare room.`,
      rewrite: `Add the laptop size, and say "fits up to ${maxLaptopIn} inches".`,
    });
  }
  return claims;
}
