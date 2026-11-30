import type { ReactNode } from "react";
import { Evidence } from "@/components/overview/Evidence";
import { HowWeGet } from "@/components/overview/HowWeGet";
import { NextLinks, type NextItem } from "@/components/overview/NextLinks";
import { OverviewFlow } from "@/components/overview/OverviewFlow";
import { bridge, claimExamples, commuter, creativesWithMetrics, digestData, flow, overview } from "@/lib/data";
import { num, pct, roas } from "@/lib/format";

function Section({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight md:text-[32px]">{title}</h2>
      {lead ? <p className="mt-2 text-base text-muted-foreground">{lead}</p> : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export default function OverviewPage() {
  const { kpis, monthly, events, channels } = overview;
  const { today, target } = flow;
  const rate = (name: string) => {
    const found = channels.find((c) => c.channel === name);
    if (!found) throw new Error(`No channel called ${name}`);
    return found.rate;
  };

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

  // Where to go next.
  const topCreative = creativesWithMetrics.reduce((a, b) => (b.metrics.reportedRoas > a.metrics.reportedRoas ? b : a));
  const claim16 = claimExamples.find((e) => e.id === "carousel16")?.text.match(/(\d+(?:\.\d+)?)-inch/)?.[1];
  if (!claim16) throw new Error("The 16-inch example no longer states a size");
  const items: NextItem[] = [
    {
      href: "/creatives",
      title: "Creatives",
      big: `${roas(topCreative.metrics.reportedRoas, 1)} → ${roas(topCreative.metrics.roasAfterReturns, 1)}`,
      question: "Which ads are actually profitable after returns?",
    },
    {
      href: "/claim-check",
      title: "Claim Checker",
      big: `${claim16}″ vs ${commuter.maxLaptopIn}″`,
      question: "Will this ad cause returns?",
    },
    {
      href: "/return-flow",
      title: "Return Flow",
      big: pct(today.groups.fit / today.returned, 0),
      question: "of returns are fit, size or colour. Can we save them before pickup?",
    },
    {
      href: "/digest",
      title: "Monday Digest",
      big: String(digestData.drivers.length),
      question: "return drivers to act on this week",
    },
    { href: "/setup", title: "Setup", big: "2 weeks", question: "What we need to start the pilot" },
  ];

  const evidenceRows = [
    `Contribution margin ${pct(kpis.margin, 0)} (target ${pct(kpis.marginTarget, 0)}): returns are the biggest leak, but not the only lever.`,
    `~${num(kpis.transitUnits)} Commuter units stuck in reverse transit`,
  ];
  const channelOrder = ["Amazon", "Website", "Myntra"];

  return (
    <div className="space-y-16 pb-16 md:space-y-24">
      <OverviewFlow today={today} target={target} codShare={kpis.codShare} returnTarget={kpis.returnTarget} gradeAShare={kpis.gradeAShare} />

      <Section title={`How we get to ${pct(kpis.returnTarget, 0)}`} lead={`Returns per ${num(today.orders)} website orders, today and at target.`}>
        <HowWeGet
          bridge={bridge}
          today={today}
          target={target}
          footer={`Amazon already sits at ${pct(rate("Amazon"))} by setting expectations well. These cuts are assumptions to validate in the pilot.`}
        />
      </Section>

      <Section title="Where to go next">
        <NextLinks items={items} />
      </Section>

      <Evidence
        monthly={monthly}
        events={events}
        target={kpis.returnTarget}
        takeaway={chartTakeaway}
        channels={channelOrder.map((name) => ({
          channel: name,
          value: pct(rate(name)),
          note: channels.find((c) => c.channel === name)?.note ?? "",
        }))}
        rows={evidenceRows}
      />
    </div>
  );
}
