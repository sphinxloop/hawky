import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { num } from "@/lib/format";
import { cutFor, type Flow } from "@/lib/flow";
import type { BridgeRow } from "@/lib/data";

const cutLabel = (c: number) => (Math.round(c * 100) === 0 ? "0%" : `−${Math.round(-c * 100)}%`);

/** Six reasons, today vs target per 10,000 orders, on one shared bar scale. */
export function HowWeGet({ bridge, today, target, footer }: { bridge: BridgeRow[]; today: Flow; target: Flow; footer: string }) {
  const max = Math.max(...bridge.map((b) => today.returns[b.reason]));
  const width = (v: number) => `${(v / max) * 100}%`;

  return (
    <div className="rounded-2xl bg-card p-6 shadow-sm md:p-8">
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-6 rounded-full bg-bad-fill" aria-hidden="true" />
          Today
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-6 rounded-full bg-saved-fill" aria-hidden="true" />
          Target
        </span>
      </div>
      <ul className="divide-y divide-border">
        {bridge.map((b) => {
          const t = today.returns[b.reason];
          const g = target.returns[b.reason];
          const grey = b.fix === null;
          return (
            <li
              key={b.reason}
              className="grid gap-x-5 gap-y-3 py-5 xl:grid-cols-[150px_minmax(0,1fr)_120px_64px_320px] xl:items-center"
            >
              <p className={`text-base font-semibold ${grey ? "text-muted-foreground" : ""}`}>{b.label}</p>
              <div className="space-y-1.5" aria-hidden="true">
                <div className={`h-3 rounded-full ${grey ? "bg-mark-soft" : "bg-bad-fill"}`} style={{ width: width(t) }} />
                <div className={`h-3 rounded-full ${grey ? "bg-mark-soft" : "bg-saved-fill"}`} style={{ width: width(g) }} />
              </div>
              <p className={`text-base tabular-nums ${grey ? "text-muted-foreground" : ""}`}>
                {num(t)} → {num(g)}
              </p>
              <p className={`text-base font-semibold tabular-nums ${grey ? "text-muted-foreground" : "text-saved"}`}>{cutLabel(cutFor(today, target, b.reason))}</p>
              {b.href && b.fix ? (
                <Link href={b.href} className="inline-flex items-center gap-2 xl:whitespace-nowrap text-base font-medium text-foreground underline-offset-4 hover:underline">
                  {b.fix}
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                <p className="text-base text-muted-foreground">No change assumed</p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-base text-muted-foreground">{footer}</p>
    </div>
  );
}
