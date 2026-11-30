"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { ReturnRateChart, type ChartEvent, type MonthPoint } from "./ReturnRateChart";

export interface EvidenceProps {
  monthly: MonthPoint[];
  events: ChartEvent[];
  target: number;
  takeaway: string;
  channels: { channel: string; value: string; note: string }[];
  rows: string[];
}

/** Closed by default. The content is not mounted until the visitor opens it. */
export function Evidence({ monthly, events, target, takeaway, channels, rows }: EvidenceProps) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? "overview-evidence" : undefined}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 rounded-2xl bg-card px-8 py-6 text-left text-xl font-semibold shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
      >
        See the evidence
        <ChevronDown className={`size-6 shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open ? (
        <div id="overview-evidence" className="mt-6 space-y-6">
          <div className="rounded-2xl bg-card p-6 shadow-sm md:p-10">
            <h3 className="mb-6 text-xl font-semibold leading-snug">{takeaway}</h3>
            <ReturnRateChart monthly={monthly} events={events} target={target} />
          </div>
          <div className="grid gap-6 md:grid-cols-3 [&>*]:min-w-0">
            {channels.map((c) => (
              <div key={c.channel} className="rounded-2xl bg-card p-8 shadow-sm">
                <p className="text-lg font-semibold">{c.channel}</p>
                <p className="mt-3 text-5xl font-bold tabular-nums">{c.value}</p>
                <p className="mt-3 text-base text-muted-foreground">{c.note}</p>
              </div>
            ))}
          </div>
          <div className="divide-y divide-border rounded-2xl bg-card px-8 shadow-sm">
            {rows.map((r) => (
              <p key={r} className="py-5 text-base">
                {r}
              </p>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
