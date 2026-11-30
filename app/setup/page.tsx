import { ArrowDown, ArrowRight, Link2 } from "lucide-react";
import { Fragment } from "react";
import { QuickWins } from "@/components/setup/QuickWins";
import { InsightCallout } from "@/components/shared/InsightCallout";
import { PageHeader } from "@/components/shared/PageHeader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { setup } from "@/lib/data";

/** Systems in the order an ad becomes a return, with the key that joins each to the next. */
const CHAIN: { id: string; joinToNext?: string }[] = [
  { id: "meta", joinToNext: "UTM, discount code or survey" },
  { id: "shopify", joinToNext: "Order ID" },
  { id: "unicommerce", joinToNext: "Order ID + SKU" },
  { id: "returns", joinToNext: "Order ID or phone" },
  { id: "freshdesk" },
];

function Arrow() {
  return (
    <div className="flex items-center justify-center py-0.5">
      <ArrowDown className="size-4 text-muted-foreground lg:hidden" aria-hidden="true" />
      <ArrowRight className="hidden size-4 text-muted-foreground lg:block" aria-hidden="true" />
    </div>
  );
}

export default function SetupPage() {
  const steps = CHAIN.flatMap((c) => {
    const s = setup.join.find((j) => j.id === c.id);
    return s ? [{ ...s, joinToNext: c.joinToNext }] : [];
  });

  return (
    <div>
      <PageHeader title="What do we need to start a 2-week pilot?" why="Shopify, Unicommerce, Shiprocket, the returns sheet, Freshdesk and Meta each hold a piece, and nobody has joined ads to returns." />

      <InsightCallout>
        The join already exists in the data. The order ID ties the returns sheet to Shopify, and Shopify holds the discount code or UTM that points to the creative.{" "}
        {setup.pilotData.length} exports and {setup.quickWins.length} quick wins get the pilot started.
      </InsightCallout>

      <section className="mb-6 rounded-2xl border border-border/60 bg-card shadow-sm p-5" aria-label="How the data joins">
        <h2 className="text-base font-semibold text-foreground">From an ad to a return, system by system</h2>
        <p className="mt-1 text-sm text-muted-foreground">Each card shows the key that joins it to the next system.</p>

        <div className="mt-4 grid items-stretch gap-1 lg:grid-cols-[1fr_24px_1fr_24px_1fr_24px_1fr_24px_1fr]">
          {steps.map((c, i) => (
            <Fragment key={c.id}>
              <div className="flex flex-col rounded-lg border border-border bg-card p-3">
                <p className="text-sm font-semibold text-foreground">{c.system}</p>
                <p className="mt-1 text-sm text-muted-foreground">{c.detail}</p>
                {c.joinToNext && i < steps.length - 1 ? (
                  <div className="mt-auto pt-3">
                    <p className="text-sm text-muted-foreground">Joins the next on</p>
                    <span className="mt-1 inline-block rounded-md border border-border bg-muted/50 px-2 py-0.5 text-sm font-medium text-foreground">{c.joinToNext}</span>
                  </div>
                ) : null}
              </div>
              {i < steps.length - 1 ? <Arrow /> : null}
            </Fragment>
          ))}
        </div>

        <div className="mt-5 flex gap-3 rounded-lg border border-border bg-muted/50 p-3">
          <Link2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">
            Key insight: returns sheet → order ID → Shopify → discount code (RIYA15, ANANYA15) or UTM gives creative-level attribution.
          </p>
        </div>
      </section>

      <div className="mb-6 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="rounded-2xl border border-border/60 bg-card shadow-sm p-5" aria-label="Pilot data">
          <h2 className="text-base font-semibold text-foreground">Minimum data for a 2-week pilot</h2>
          <div className="mt-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Fields</TableHead>
                  <TableHead>Owner</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {setup.pilotData.map((p) => (
                  <TableRow key={p.item}>
                    <TableCell className="font-medium">{p.item}</TableCell>
                    <TableCell className="whitespace-normal text-muted-foreground">{p.fields}</TableCell>
                    <TableCell className="whitespace-normal">{p.owner}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        <section className="rounded-2xl border border-border/60 bg-card shadow-sm p-5" aria-label="Quick wins">
          <h2 className="text-base font-semibold text-foreground">Quick wins this week</h2>
          <div className="mt-3">
            <QuickWins wins={setup.quickWins} />
          </div>
        </section>
      </div>

      <p className="text-sm text-muted-foreground">Pilot team: {setup.team.map((t) => `${t.name} (${t.role})`).join(" and ")}.</p>
    </div>
  );
}
