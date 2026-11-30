import { z } from "zod";
import claimExamplesJson from "@/data/claim-examples.json";
import creativesJson from "@/data/creatives.json";
import digestJson from "@/data/digest.json";
import overviewJson from "@/data/overview.json";
import productsJson from "@/data/products.json";
import returnFlowJson from "@/data/return-flow.json";
import setupJson from "@/data/setup.json";
import ticketsJson from "@/data/tickets.json";
import { withMetrics } from "./roas";
import { REASONS, type ClaimExample, type Creative, type Product, type Ticket } from "./types";

const reason = z.enum(REASONS);
const share = z.number().min(0).max(1);
const sumsToOne = (o: Record<string, number>) => Math.abs(Object.values(o).reduce((a, b) => a + b, 0) - 1) < 1e-6;
const reasonMix = z
  .object({ laptop_fit: share, smaller: share, colour: share, bracketing: share, damaged: share, other: share })
  .refine(sumsToOne, "reason mix must sum to 1");
const sourceType = z.enum(["meta_ad", "influencer_reel", "marketplace_listing"]);

const creativeSchema = z.object({
  id: z.string(),
  name: z.string(),
  format: z.string(),
  product: z.string(),
  colour: z.string(),
  spend: z.number().positive(),
  orders: z.number().int().positive(),
  grossRevenue: z.number().positive(),
  returnedOrders: z.number().int().min(0),
  returnedUnits: z.number().int().min(0),
  reasonMix,
  qcSplit: z.object({ A: share, B: share, C: share }).refine(sumsToOne, "QC split must sum to 1"),
  attribution: z.object({ method: z.enum(["code", "utm", "survey"]), key: z.string() }),
  ticketIds: z.array(z.string()),
  sourceType,
  claimText: z.string(),
  note: z.string(),
});

const ticketSchema = z.object({ id: z.string(), orderId: z.string(), creativeId: z.string(), reason, quote: z.string() });

const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  capacityL: z.number(),
  maxLaptopIn: z.number(),
  dimensionsCm: z.object({ h: z.number(), w: z.number(), d: z.number() }),
  compartment: z.string(),
  zipInSleeve: z.boolean(),
  colours: z.array(z.object({ id: z.string(), name: z.string(), hex: z.string(), trueDescription: z.string() })),
});

const overviewSchema = z.object({
  kpis: z.object({
    websiteReturnRate: share,
    returnTarget: share,
    codShare: share,
    rtoRateOfCod: share,
    margin: share,
    marginTarget: share,
    gradeAShare: share,
    transitUnits: z.number(),
    freeReturnsConversionLift: share,
  }),
  monthly: z.array(z.object({ id: z.string(), month: z.string(), priorYear: z.boolean(), rate: share })),
  events: z.array(z.object({ monthId: z.string(), label: z.string(), short: z.string() })),
  channels: z.array(z.object({ channel: z.string(), rate: share, note: z.string() })),
  reasons: reasonMix,
  skus: z.array(z.object({ sku: z.string(), orders: z.number(), returned: z.number() })),
  customers: z.object({
    firstTime: z.object({ rate: share, orderShare: share }),
    repeat: z.object({ rate: share, orderShare: share }),
  }),
});
export type Overview = z.infer<typeof overviewSchema>;

const returnFlowSchema = z.object({
  customer: z.object({ name: z.string(), maskedPhone: z.string() }),
  order: z.object({
    id: z.string(),
    placed: z.string(),
    delivered: z.string(),
    creativeId: z.string(),
    discountCode: z.string(),
    items: z.array(z.object({ id: z.string(), name: z.string(), colour: z.string(), hex: z.string(), price: z.number() })),
  }),
  stats: z.object({ savedThisWeek: z.number(), eligibleThisWeek: z.number(), usableReasonNow: share, usableReasonBefore: share }),
});
export type ReturnFlowData = z.infer<typeof returnFlowSchema>;

const digestSchema = z.object({
  weekLabel: z.string(),
  returnRate: share,
  returnRateLastWeek: share,
  roasAfterReturnsLastWeek: z.number(),
  returnsSaved: z.number(),
  returnsSavedLastWeek: z.number(),
  drivers: z.array(z.object({ reason, returns: z.number(), ticketId: z.string(), source: z.string() })),
  alerts: z.array(z.object({ level: z.enum(["bad", "warn"]), title: z.string(), detail: z.string() })),
  owners: z.array(z.object({ name: z.string(), role: z.string(), line: z.string() })),
});
export type DigestData = z.infer<typeof digestSchema>;

const setupSchema = z.object({
  join: z.array(z.object({ id: z.string(), system: z.string(), key: z.string(), detail: z.string() })),
  pilotData: z.array(z.object({ item: z.string(), fields: z.string(), owner: z.string() })),
  quickWins: z.array(z.object({ id: z.string(), text: z.string(), why: z.string(), owner: z.string() })),
  team: z.array(z.object({ name: z.string(), role: z.string() })),
});
export type SetupData = z.infer<typeof setupSchema>;

const exampleSchema = z.object({ id: z.string(), label: z.string(), sourceType, text: z.string() });

export const creatives: Creative[] = z.array(creativeSchema).parse(creativesJson);
export const creativesWithMetrics = creatives.map(withMetrics);
export const tickets: Ticket[] = z.array(ticketSchema).parse(ticketsJson);
export const products: Product[] = z.array(productSchema).parse(productsJson);
export const commuter: Product = products[0];
export const overview: Overview = overviewSchema.parse(overviewJson);
export const returnFlow: ReturnFlowData = returnFlowSchema.parse(returnFlowJson);
export const digestData: DigestData = digestSchema.parse(digestJson);
export const setup: SetupData = setupSchema.parse(setupJson);
export const claimExamples: ClaimExample[] = z.array(exampleSchema).parse(claimExamplesJson);

/** RTO as a share of website orders. Always shown apart from customer returns. */
export const rtoShareOfWebsiteOrders = overview.kpis.codShare * overview.kpis.rtoRateOfCod;

const catalogue = creativesWithMetrics.find((c) => c.id === "studio");
if (!catalogue) throw new Error("Seed data is missing the catalogue ad");
export const catalogueReturnRate = catalogue.metrics.returnRate;
