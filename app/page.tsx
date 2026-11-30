import { ReturnRateChart } from "@/components/overview/ReturnRateChart";
import { BarList } from "@/components/shared/BarList";
import { BeforeAfterBar } from "@/components/shared/BeforeAfterBar";
import { ChartCard } from "@/components/shared/ChartCard";
import { CountUp } from "@/components/shared/CountUp";
import { InsightCallout } from "@/components/shared/InsightCallout";
import { KpiCard } from "@/components/shared/KpiCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { Term } from "@/components/shared/Term";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { overview, rtoShareOfWebsiteOrders } from "@/lib/data";
import { num, pct } from "@/lib/format";
import { CLAIM_DRIVEN, REASON_LABEL, REASONS } from "@/lib/types";

export default function OverviewPage() {
  const { kpis, monthly, events, channels, reasons, skus, customers } = overview;
  const rto = rtoShareOfWebsiteOrders;
  const together = kpis.websiteReturnRate + rto;
  const myntra = channels.find((c) => c.channel === "Myntra");

  // Chart takeaway, computed from the monthly series.
  const priorLast = [...monthly].reverse().find((m) => m.priorYear) ?? monthly[0];
  const latest = monthly[monthly.length - 1];
  let sharpest = { month: latest.month, rise: 0 };
  monthly.forEach((m, i) => {
    if (i === 0) return;
    const rise = m.rate - monthly[i - 1].rate;
    if (rise > sharpest.rise) sharpest = { month: m.month, rise };
  });
  const chartTakeaway = `Returns rose from ${pct(priorLast.rate)} last ${priorLast.month} to ${pct(latest.rate)} now, and ${sharpest.month} was the sharpest month at +${(sharpest.rise * 100).toFixed(1)} points`;

  const claimDrivenShare = CLAIM_DRIVEN.reduce((s, r) => s + reasons[r], 0);
  const reasonRows = [...REASONS]
    .sort((a, b) => reasons[b] - reasons[a])
    .map((r) => ({
      label: REASON_LABEL[r],
      value: reasons[r],
      valueLabel: pct(reasons[r], 0),
      soft: !CLAIM_DRIVEN.includes(r),
    }));

  const skuRows = skus.map((s) => ({ ...s, rate: s.returned / s.orders }));
  const topRate = skuRows.reduce((a, b) => (b.rate > a.rate ? b : a));
  const topVolume = skuRows.reduce((a, b) => (b.returned > a.returned ? b : a));
  const schoolBags = skuRows.find((s) => s.sku === "School bags");

  const first = customers.firstTime;
  const repeat = customers.repeat;
  const ratio = repeat.rate > 0 ? first.rate / repeat.rate : 0;

  const channelMax = Math.max(...channels.map((c) => c.rate));

  return (
    <div>
      <PageHeader
        title={'What is the "30% returns" really made of?'}
        why={'"30% returns" is really two problems, and they need different fixes.'}
      />

      <InsightCallout>
        The quoted 30% mixes two separate things: {pct(kpis.websiteReturnRate)} customer returns and {pct(rto)} cash-on-delivery parcels refused at the door.
        {myntra ? ` Myntra, at ${pct(myntra.rate, 0)}, pulls the figure towards 30%.` : ""} {pct(claimDrivenShare, 0)} of customer returns are about fit, size or colour.
      </InsightCallout>

      <section aria-label="The two problems inside the 30%" className="mb-6">
        <div data-tour="overview-split" className="mb-4 grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
          <KpiCard
            label="Customer returns"
            value={<CountUp value={kpis.websiteReturnRate} format="pct" />}
            sub={`Of website orders, back after delivery. Target under ${pct(kpis.returnTarget, 0)}.`}
            tone="bad"
          />
          <KpiCard
            label="Refused COD orders (RTO)"
            term="RTO"
            value={<CountUp value={rto} format="pct" />}
            sub={`Of website orders. ${pct(kpis.rtoRateOfCod)} of COD orders, and COD is ${pct(kpis.codShare, 0)} of orders. The parcel never reached the customer.`}
          />
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Together they are {pct(together)} of website orders. They are kept apart because the fixes differ.
        </p>
        <div className="grid gap-4 md:grid-cols-3 [&>*]:min-w-0">
          <KpiCard
            label="Contribution margin"
            term="Contribution margin"
            value={<CountUp value={kpis.margin} format="pct" />}
            sub={`Target ${pct(kpis.marginTarget, 0)}`}
            tone="bad"
          />
          <div data-tour="overview-qc">
            <KpiCard
              label="Returns graded A"
              term="QC grade"
              value={<CountUp value={kpis.gradeAShare} format="pct" />}
              sub="Unused, so quality is not the main issue"
            />
          </div>
          <KpiCard
            label="Commuter units in reverse transit"
            term="Reverse transit"
            value={`~${num(kpis.transitUnits)}`}
            sub="On the way back, not yet sellable"
          />
        </div>
      </section>

      <ChartCard
        className="mb-6"
        takeaway={chartTakeaway}
        description="Website customer return rate by month. Numbers match the events listed under the chart."
      >
        <ReturnRateChart monthly={monthly} events={events} target={kpis.returnTarget} />
        <p className="mt-4 text-sm text-muted-foreground">
          Free returns lifted conversion by {pct(kpis.freeReturnsConversionLift, 0)} and also encouraged <Term term="Bracketing" />, so both explanations are tested in the pilot.
        </p>
      </ChartCard>

      <div className="mb-6 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <ChartCard
          takeaway={`Amazon returns ${pct(channels.find((c) => c.channel === "Amazon")?.rate ?? 0)} while Myntra returns ${pct(myntra?.rate ?? 0)}`}
          description="Return rate by channel."
        >
          <BarList
            max={channelMax}
            rows={channels.map((c) => ({ label: c.channel, value: c.rate, valueLabel: pct(c.rate), note: c.note }))}
          />
        </ChartCard>
        <ChartCard
          takeaway={`${pct(claimDrivenShare, 0)} of customer returns are about fit, size or colour`}
          description="Darker bars are reasons an ad or listing can set wrong expectations about."
        >
          <BarList max={Math.max(...Object.values(reasons))} rows={reasonRows} />
        </ChartCard>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] [&>*]:min-w-0">
        <ChartCard
          takeaway={`${topRate.sku} has the highest rate (${pct(topRate.rate, 0)}); ${topVolume.sku} has the most returns (${num(topVolume.returned)})`}
          description={
            schoolBags ? `School bags sit near zero at ${pct(schoolBags.rate)}, so the problem is specific to the bags sold on promises.` : undefined
          }
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Returned</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                <TableHead aria-label="Flags" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {skuRows.map((s) => (
                <TableRow key={s.sku}>
                  <TableCell className="font-medium">{s.sku}</TableCell>
                  <TableCell className="text-right tabular-nums">{num(s.orders)}</TableCell>
                  <TableCell className="text-right tabular-nums">{num(s.returned)}</TableCell>
                  <TableCell className="text-right tabular-nums">{pct(s.rate)}</TableCell>
                  <TableCell className="space-x-1 text-right">
                    {s === topRate ? <Badge variant="outline">Highest rate</Badge> : null}
                    {s === topVolume ? <Badge variant="outline">Highest volume</Badge> : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartCard>
        <ChartCard
          takeaway={`First-time customers return ${ratio.toFixed(1)}x as often as repeat customers`}
          description={`First-time buyers are ${pct(first.orderShare, 0)} of orders, repeat buyers ${pct(repeat.orderShare, 0)}.`}
        >
          <BeforeAfterBar
            label="Return rate"
            beforeLabel="Repeat customers"
            before={repeat.rate}
            afterLabel="First-time customers"
            after={first.rate}
            max={Math.max(first.rate, repeat.rate) * 1.15}
            format="pct"
            afterTone="neutral"
          />
        </ChartCard>
      </div>
    </div>
  );
}
