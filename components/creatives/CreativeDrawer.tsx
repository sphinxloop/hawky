"use client";

import Link from "next/link";
import { useRef } from "react";
import { ShieldCheck } from "lucide-react";
import { ActionBadge } from "@/components/shared/ActionBadge";
import { BarList } from "@/components/shared/BarList";
import { BeforeAfterBar } from "@/components/shared/BeforeAfterBar";
import { ConfidenceBadge } from "@/components/shared/ConfidenceBadge";
import { Term } from "@/components/shared/Term";
import type { Tone } from "@/components/shared/format-value";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ACTION_WHY } from "@/lib/actions";
import { inr, pct, roas } from "@/lib/format";
import { REASON_LABEL, REASONS, type Action, type AttributionMethod, type CreativeWithMetrics, type Ticket } from "@/lib/types";

const ACTION_TONE: Record<Action, Tone> = { Scale: "good", "Fix claim": "bad", Review: "warn" };
const METHOD_LABEL: Record<AttributionMethod, string> = { code: "Creator discount code", utm: "UTM link", survey: "Survey answer" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <li className={`flex items-baseline justify-between gap-4 py-1.5 text-sm ${strong ? "border-t border-border font-semibold" : ""}`}>
      <span className={strong ? "text-foreground" : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums text-foreground">{value}</span>
    </li>
  );
}

const QC = [
  { key: "A", label: "A, unused", cls: "bg-good-fill" },
  { key: "B", label: "B, repack and resell", cls: "bg-warn-fill" },
  { key: "C", label: "C, sold as seconds", cls: "bg-bad-fill" },
] as const;

export function CreativeDrawer({
  creative,
  tickets,
  onClose,
}: {
  creative: CreativeWithMetrics | null;
  tickets: Ticket[];
  onClose: () => void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const c = creative;
  const m = c?.metrics;
  return (
    <Sheet open={c !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent initialFocus={titleRef} className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-[560px]">
        {c && m ? (
          <>
            <SheetHeader className="pr-12">
              <SheetTitle ref={titleRef} tabIndex={-1} className="text-lg outline-none">{c.name}</SheetTitle>
              <SheetDescription>
                {c.format} · {c.product} · {c.colour}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-6 px-4 pb-6">
              <p className="text-sm leading-relaxed text-foreground">{c.note}</p>

              <BeforeAfterBar
                label="ROAS, as Meta reports it and after returns"
                beforeLabel="Reported (Meta)"
                before={m.reportedRoas}
                afterLabel="After returns"
                after={m.roasAfterReturns}
                max={Math.max(m.reportedRoas, m.roasAfterReturns) * 1.1}
                format="roas"
                afterTone={ACTION_TONE[m.action]}
              />

              <Section title="Where the revenue went">
                <ul>
                  <Line label="Gross revenue (what Meta counts)" value={inr(c.grossRevenue)} />
                  <Line label={`Returned revenue (${pct(m.returnRate)} of orders)`} value={`−${inr(c.grossRevenue * m.returnRate)}`} />
                  <Line label="Reverse pickup and repacking" value={`−${inr(m.reverseLogisticsCost)}`} />
                  <Line label="Seconds-sale loss" value={`−${inr(m.secondsLoss)}`} />
                  <Line label="Net revenue" value={inr(m.netRevenue)} strong />
                  <Line label="Ad spend" value={inr(c.spend)} />
                </ul>
                <p className="mt-1 text-sm text-muted-foreground">
                  {inr(m.netRevenue)} of net revenue on {inr(c.spend)} of spend is {roas(m.roasAfterReturns)}.
                </p>
              </Section>

              <Section title="Why customers returned">
                <BarList
                  max={Math.max(...REASONS.map((r) => c.reasonMix[r]))}
                  rows={[...REASONS]
                    .sort((a, b) => c.reasonMix[b] - c.reasonMix[a])
                    .map((r) => ({ label: REASON_LABEL[r], value: c.reasonMix[r], valueLabel: pct(c.reasonMix[r], 0) }))}
                />
              </Section>

              {tickets.length > 0 ? (
                <Section title="What customers wrote">
                  <ul className="space-y-2">
                    {tickets.map((t) => (
                      <li key={t.id} className="rounded-lg border border-border p-3 text-sm">
                        <p className="text-foreground">&ldquo;{t.quote}&rdquo;</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Order {t.orderId} · {REASON_LABEL[t.reason]}
                        </p>
                      </li>
                    ))}
                  </ul>
                </Section>
              ) : null}

              <Section title="Condition of returned bags">
                <div className="flex gap-0.5" role="img" aria-label={`Returned bags by grade: ${QC.map((q) => `${q.key} ${pct(c.qcSplit[q.key], 0)}`).join(", ")}`}>
                  {QC.map((q) => (
                    <div key={q.key} className={`h-3 first:rounded-l-[4px] last:rounded-r-[4px] ${q.cls}`} style={{ width: `${c.qcSplit[q.key] * 100}%` }} />
                  ))}
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  {QC.map((q) => (
                    <li key={q.key} className="inline-flex items-center gap-1.5">
                      <span className={`size-2.5 rounded-sm ${q.cls}`} aria-hidden="true" />
                      {q.label} {pct(c.qcSplit[q.key], 0)}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-sm text-muted-foreground">
                  Uses the <Term term="QC grade">QC grade</Term> from the warehouse.
                </p>
              </Section>

              <Section title="How we know these orders came from this ad">
                <p className="flex flex-wrap items-center gap-2 text-sm text-foreground">
                  {METHOD_LABEL[c.attribution.method]}: <span className="font-mono">{c.attribution.key}</span>
                  <ConfidenceBadge confidence={m.confidence} />
                </p>
              </Section>

              <Section title="Recommended action">
                <div className="flex items-start gap-3">
                  <ActionBadge action={m.action} />
                  <p className="text-sm text-muted-foreground">{ACTION_WHY[m.action]}</p>
                </div>
              </Section>

              <Link href={`/claim-check?creative=${c.id}`} className={buttonVariants({ size: "lg" })}>
                <ShieldCheck aria-hidden="true" />
                Check this creative&apos;s claims
              </Link>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
