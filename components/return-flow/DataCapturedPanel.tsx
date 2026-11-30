import { CheckCircle2, Circle } from "lucide-react";
import { ConfidenceBadge } from "@/components/shared/ConfidenceBadge";
import { Badge } from "@/components/ui/badge";
import type { Confidence } from "@/lib/types";
import { OUTCOME_LABEL, SAVED, type Outcome } from "./flow";

export interface SessionEntry {
  n: number;
  items: string;
  reason: string;
  outcome: Outcome;
}

interface Props {
  orderId: string;
  items: string | null;
  reason: string | null;
  outcome: Outcome | null;
  source: string;
  confidence: Confidence;
  log: SessionEntry[];
}

export function DataCapturedPanel({ orderId, items, reason, outcome, source, confidence, log }: Props) {
  const rows: { label: string; value: string | null; empty: string }[] = [
    { label: "Order ID", value: orderId, empty: "" },
    { label: "Item", value: items, empty: "not selected yet" },
    { label: "Reason", value: reason, empty: "not captured yet" },
    { label: "Outcome", value: outcome ? OUTCOME_LABEL[outcome] : null, empty: "in progress" },
    { label: "Creative source", value: source, empty: "" },
  ];
  return (
    <div className="space-y-4">
      <section aria-label="Data captured" aria-live="polite" className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
        <h2 className="text-base font-semibold text-foreground">Data captured for this return</h2>
        <p className="mt-1 text-sm text-muted-foreground">Every step writes a field the team can use. It updates as the customer moves through the phone.</p>
        <dl className="mt-4 divide-y divide-border text-sm">
          {rows.map((r) => (
            <div key={r.label} className="flex items-baseline justify-between gap-4 py-2">
              <dt className="text-muted-foreground">{r.label}</dt>
              <dd className={`text-right ${r.value ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                {r.value ?? r.empty}
              </dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="text-muted-foreground">Attribution confidence</dt>
            <dd>
              <ConfidenceBadge confidence={confidence} />
            </dd>
          </div>
        </dl>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-foreground">
          {reason ? (
            <>
              <CheckCircle2 className="size-4 text-good" aria-hidden="true" />
              Usable reason captured
            </>
          ) : (
            <>
              <Circle className="size-4 text-muted-foreground" aria-hidden="true" />
              No usable reason yet
            </>
          )}
        </p>
      </section>

      <section aria-label="Session log" className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
        <h2 className="text-base font-semibold text-foreground">This session</h2>
        {log.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Finish a return in the phone and it is logged here. Demo only, the weekly numbers below do not change.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {log.map((e) => (
              <li key={e.n} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-muted/50 p-2.5 text-sm">
                <span className="text-muted-foreground tabular-nums">#{e.n}</span>
                <span className="font-medium text-foreground">{e.items}</span>
                <span className="text-muted-foreground">{e.reason}</span>
                <Badge variant="outline" className={SAVED[e.outcome] ? "border-good/30 bg-good-soft text-good" : ""}>
                  {SAVED[e.outcome] ? <CheckCircle2 aria-hidden="true" /> : null}
                  {OUTCOME_LABEL[e.outcome]}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
