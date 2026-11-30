import { AlertTriangle, CircleAlert, TrendingDown, TrendingUp } from "lucide-react";
import { CopyDigestButton } from "@/components/digest/CopyDigestButton";
import { ActionBadge } from "@/components/shared/ActionBadge";
import { InsightCallout } from "@/components/shared/InsightCallout";
import { PageHeader } from "@/components/shared/PageHeader";
import { Term } from "@/components/shared/Term";
import { creativesWithMetrics, digestData, tickets, weekly } from "@/lib/data";
import { buildDigest, digestToText } from "@/lib/digest";

export default function DigestPage() {
  const digest = buildDigest(digestData, weekly, creativesWithMetrics, tickets);
  const text = digestToText(digest);
  const better = digest.headlines.filter((h) => h.better).length;
  const [rate] = digest.headlines;

  return (
    <div>
      <PageHeader
        title="Your Monday meeting, without gut feelings"
        why="The Monday meeting runs on ad-dashboard ROAS and a blended 30%. This puts one set of numbers in front of everyone."
      />

      <InsightCallout>
        One page, one set of numbers. {better} of {digest.headlines.length} headline numbers improved on last week, and the website return rate is {rate.value} against{" "}
        {rate.previous}. The rate is returned orders out of all website orders; saved exchanges are not counted as returns. Each driver below carries a customer quote, and each action has an owner.
      </InsightCallout>

      <article className="max-w-[760px] rounded-2xl border border-border/60 bg-card shadow-sm" aria-label="Monday digest">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-6 py-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">Monday digest</p>
            <h2 className="mt-1 text-lg font-semibold text-foreground">Breltz returns: {digest.weekLabel}</h2>
          </div>
          <CopyDigestButton text={text} />
        </header>

        <section className="border-b border-border px-6 py-5" aria-label="Headline numbers">
          <h3 className="text-sm font-semibold text-foreground">Headline numbers vs last week</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {digest.headlines.map((h) => {
              // Return rate is better when it goes down; the other two are better when they go up.
              const lowerIsGood = h.label.includes("return rate");
              const Trend = (lowerIsGood ? h.better : !h.better) ? TrendingDown : TrendingUp;
              return (
                <div key={h.label} className="rounded-lg border border-border p-3">
                  <p className="text-sm text-muted-foreground">
                    {h.label === "ROAS after returns" ? <Term term="ROAS after returns">{h.label}</Term> : h.label}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{h.value}</p>
                  <p className={`mt-1 inline-flex items-center gap-1 text-sm font-medium ${h.better ? "text-good" : "text-bad"}`}>
                    <Trend className="size-3.5" aria-hidden="true" />
                    {h.better ? "Better" : "Worse"}, was {h.previous}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border-b border-border px-6 py-5" aria-label="Top return drivers">
          <h3 className="text-sm font-semibold text-foreground">Top 3 return drivers</h3>
          <ol className="mt-3 space-y-4">
            {digest.drivers.map((d, i) => (
              <li key={d.label} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold tabular-nums text-foreground">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {d.label} <span className="font-normal text-muted-foreground">· {d.requests} return requests · {d.source}</span>
                  </p>
                  <blockquote className="mt-1 border-l-2 border-border pl-3 text-sm text-muted-foreground">
                    &ldquo;{d.quote}&rdquo; <span className="text-sm">Order {d.orderId}</span>
                  </blockquote>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-4 border-b border-border px-6 py-5 sm:grid-cols-2" aria-label="Actions on ads">
          <div className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Fix this ad</h3>
              <ActionBadge action="Fix claim" />
            </div>
            <p className="mt-2 text-sm font-medium text-foreground">{digest.fix.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{digest.fix.why}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Scale this ad</h3>
              <ActionBadge action="Scale" />
            </div>
            <p className="mt-2 text-sm font-medium text-foreground">{digest.scale.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{digest.scale.why}</p>
          </div>
        </section>

        <section className="border-b border-border px-6 py-5" aria-label="Listing and claim alerts">
          <h3 className="text-sm font-semibold text-foreground">Listing and claim alerts</h3>
          <ul className="mt-3 space-y-2">
            {digest.alerts.map((a) => {
              const bad = a.level === "bad";
              const Icon = bad ? CircleAlert : AlertTriangle;
              return (
                <li key={a.title} className={`flex gap-2 rounded-lg p-3 text-sm ${bad ? "bg-bad-soft" : "bg-warn-soft"}`}>
                  <Icon className={`mt-0.5 size-4 shrink-0 ${bad ? "text-bad" : "text-warn"}`} aria-hidden="true" />
                  <p className="text-foreground">
                    <span className={`font-medium ${bad ? "text-bad" : "text-warn"}`}>{bad ? "Wrong now: " : "Watch: "}</span>
                    <span className="font-medium">{a.title}.</span> {a.detail}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="px-6 py-5" aria-label="Owners">
          <h3 className="text-sm font-semibold text-foreground">Who does what</h3>
          <ul className="mt-3 space-y-3">
            {digest.owners.map((o) => (
              <li key={o.name} className="text-sm">
                <p className="font-medium text-foreground">
                  {o.name} <span className="font-normal text-muted-foreground">· {o.role}</span>
                </p>
                <p className="mt-0.5 text-muted-foreground">{o.line}</p>
              </li>
            ))}
          </ul>
        </section>
      </article>

    </div>
  );
}
