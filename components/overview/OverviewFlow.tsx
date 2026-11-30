"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { pct } from "@/lib/format";
import type { Flow } from "@/lib/flow";
import { FlowSankey } from "./FlowSankey";
import { useTween } from "./useTween";

type View = "today" | "target";

export interface OverviewFlowProps {
  today: Flow;
  target: Flow;
  codShare: number;
  returnTarget: number;
  gradeAShare: number;
}

const noop = () => {};

/** The view lives in the URL (?view=target) so the tour can flip it. The fallback is the full Today state. */
export function OverviewFlow(props: OverviewFlowProps) {
  return (
    <Suspense fallback={<FlowView {...props} view="today" onView={noop} />}>
      <WithUrlView {...props} />
    </Suspense>
  );
}

function WithUrlView(props: OverviewFlowProps) {
  const router = useRouter();
  const pathname = usePathname();
  const view: View = useSearchParams().get("view") === "target" ? "target" : "today";
  return <FlowView {...props} view={view} onView={(v) => router.replace(v === "target" ? `${pathname}?view=target` : pathname, { scroll: false })} />;
}

const valuesOf = (f: Flow) => [f.rto, f.kept, f.groups.fit, f.groups.bracketing, f.groups.damagedOther];

function FlowView({ today, target, codShare, returnTarget, gradeAShare, view, onView }: OverviewFlowProps & { view: View; onView: (v: View) => void }) {
  const [rto, kept, fit, bracketing, damagedOther] = useTween(valuesOf(view === "target" ? target : today));
  const orders = today.orders;
  const returnRate = (fit + bracketing + damagedOther) / orders;
  const rtoRate = rto / orders;
  const maxDelivered = Math.max(today.delivered, target.delivered);
  const targetLabel = `Target: under ${pct(returnTarget, 0)}`;

  const seg = "rounded-full px-5 py-2.5 text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

  return (
    <>
      <section>
        <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight md:text-[40px]">
          Out of every {orders.toLocaleString("en-IN")} website orders…
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">{`"30% returns" is two different problems.`}</p>

        <div className="mt-5">
          <div data-tour="overview-toggle" className="inline-flex gap-1 rounded-full bg-card p-1 shadow-sm" role="group" aria-label="View">
            <button
              type="button"
              aria-pressed={view === "today"}
              onClick={() => onView("today")}
              className={`${seg} ${view === "today" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Today
            </button>
            <button
              type="button"
              aria-pressed={view === "target"}
              onClick={() => onView("target")}
              className={`${seg} ${view === "target" ? "bg-saved text-white" : "text-muted-foreground hover:text-foreground"}`}
            >
              {targetLabel}
            </button>
          </div>
        </div>
        <p className="mt-3 text-base text-muted-foreground">What it takes: halve fit, size and colour returns.</p>

        <div data-tour="overview-sankey" className="mt-4 overflow-x-auto rounded-2xl bg-card p-4 shadow-sm md:p-5">
          <FlowSankey
            values={{ orders, rto, kept, fit, bracketing, damagedOther }}
            maxDelivered={maxDelivered}
            codShare={codShare}
          />
        </div>
      </section>

      <section aria-label="Key numbers" className="grid gap-6 md:grid-cols-3 [&>*]:min-w-0">
        <div className="rounded-2xl bg-bad-soft p-8 shadow-sm md:p-8">
          <h2 className="min-h-14 text-lg font-semibold">Customer returns</h2>
          <p className="mt-4 text-6xl font-bold tabular-nums text-bad md:text-[64px]">{pct(returnRate)}</p>
          <div className="relative mt-8 h-3 rounded-full bg-card">
            <div className="h-3 rounded-full bg-bad-fill" style={{ width: `${Math.min(100, (returnRate / 0.25) * 100)}%` }} />
            <div
              className="absolute -top-1.5 h-6 w-1 -translate-x-1/2 rounded-full bg-saved-fill"
              style={{ left: `${(returnTarget / 0.25) * 100}%` }}
              aria-hidden="true"
            />
          </div>
          <div className="relative mt-3 h-6">
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap text-sm font-semibold text-saved"
              style={{ left: `${(returnTarget / 0.25) * 100}%` }}
            >
              {pct(returnTarget, 0)} target
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-warn-soft p-8 shadow-sm md:p-8">
          <h2 className="min-h-14 text-lg font-semibold">Never delivered (RTO)</h2>
          <p className="mt-4 text-6xl font-bold tabular-nums text-warn md:text-[64px]">{pct(rtoRate)}</p>
          <p className="mt-6 text-sm font-medium text-foreground">Not part of the {pct(returnTarget, 0)} returns target</p>
          <p className="mt-4 text-[15px] tracking-tight text-muted-foreground">WhatsApp COD check + prepaid nudge</p>
        </div>

        <div className="rounded-2xl bg-good-soft p-8 shadow-sm md:p-8">
          <h2 className="min-h-14 text-lg font-semibold">Returns that were unused (grade A)</h2>
          <p className="mt-4 text-6xl font-bold tabular-nums text-good md:text-[64px]">{pct(gradeAShare, 0)}</p>
          <p className="mt-6 text-base text-muted-foreground">It&apos;s not quality. It&apos;s expectations.</p>
        </div>
      </section>
    </>
  );
}
