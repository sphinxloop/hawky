"use client";

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ActionBadge } from "@/components/shared/ActionBadge";
import { ConfidenceBadge } from "@/components/shared/ConfidenceBadge";
import { Term } from "@/components/shared/Term";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { pct, roas } from "@/lib/format";
import { sortCreatives, type RoasSort } from "@/lib/roas";
import { REASON_LABEL, type CreativeWithMetrics, type Ticket } from "@/lib/types";
import { CreativeDrawer } from "./CreativeDrawer";
import { FormulaPopover } from "./FormulaPopover";

interface Props {
  creatives: CreativeWithMetrics[];
  /** Tickets keyed by creative id. */
  tickets: Record<string, Ticket[]>;
}

function RankChange({ change }: { change: number }) {
  if (change === 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-sm text-muted-foreground" role="img" aria-label="No change in rank">
        <Minus className="size-3" aria-hidden="true" />0
      </span>
    );
  const Icon = change > 0 ? ArrowUp : ArrowDown;
  return (
    <span
      className="inline-flex items-center gap-0.5 text-sm text-muted-foreground"
      role="img"
      aria-label={`${change > 0 ? "Up" : "Down"} ${Math.abs(change)} places`}
    >
      <Icon className="size-3" aria-hidden="true" />
      {Math.abs(change)}
    </span>
  );
}

function View({ creatives, tickets, sort, onSort }: Props & { sort: RoasSort; onSort: (s: RoasSort) => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const reportedOrder = sortCreatives(creatives, "reported").map((c) => c.id);
  const sorted = sortCreatives(creatives, sort);
  const maxRoas = Math.max(...creatives.map((c) => c.metrics.reportedRoas));
  const open = creatives.find((c) => c.id === openId) ?? null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div data-tour="creatives-toggle" role="group" aria-label="Sort creatives by" className="inline-flex rounded-lg border border-border bg-muted p-0.5">
          {(
            [
              ["reported", "Sort by reported ROAS"],
              ["after", "Sort by ROAS after returns"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={sort === value}
              onClick={() => onSort(value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                sort === value ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-background"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <FormulaPopover />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card shadow-sm">
        <Table className="min-w-[960px] text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Rank</TableHead>
              <TableHead>Creative</TableHead>
              <TableHead className="text-right">Spend</TableHead>
              <TableHead className="text-right">
                <Term term="ROAS">Reported ROAS</Term> (Meta)
              </TableHead>
              <TableHead className="text-right">Return rate</TableHead>
              <TableHead className="min-w-40">
                <Term term="ROAS after returns">ROAS after returns</Term>
              </TableHead>
              <TableHead>Top return reason</TableHead>
              <TableHead>Confidence</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((c, i) => {
              const m = c.metrics;
              return (
                <TableRow
                  key={c.id}
                  onClick={(e) => {
                    // Buttons and links inside the row (the name, glossary tooltips) handle their own clicks.
                    if (e.target instanceof Element && e.target.closest("button, a")) return;
                    setOpenId(c.id);
                  }}
                  className="cursor-pointer"
                >
                  <TableCell>
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 font-medium tabular-nums">{i + 1}</span>
                      {sort === "after" ? <RankChange change={reportedOrder.indexOf(c.id) - i} /> : null}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-64 whitespace-normal">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setOpenId(c.id)}
                      className="rounded-sm text-left font-medium text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {c.name}
                    </button>
                    <p className="text-sm text-muted-foreground">
                      {c.format} · {c.product} · {c.colour}
                    </p>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{`₹${(c.spend / 1e5).toFixed(1)} L`}</TableCell>
                  <TableCell className="text-right tabular-nums">{roas(m.reportedRoas)}</TableCell>
                  <TableCell className="text-right tabular-nums">{pct(m.returnRate)}</TableCell>
                  <TableCell>
                    <p className="font-semibold tabular-nums text-foreground">{roas(m.roasAfterReturns)}</p>
                    <div
                      className="relative mt-1 h-1.5 w-28 rounded-r-[4px] bg-muted"
                      role="img"
                      aria-label={`Reported ${roas(m.reportedRoas)}, after returns ${roas(m.roasAfterReturns)}`}
                    >
                      <div className="absolute inset-y-0 left-0 rounded-r-[4px] bg-mark-soft" style={{ width: `${(m.reportedRoas / maxRoas) * 100}%` }} />
                      <div className="absolute inset-y-0 left-0 rounded-r-[4px] bg-mark" style={{ width: `${(m.roasAfterReturns / maxRoas) * 100}%` }} />
                    </div>
                  </TableCell>
                  <TableCell>{REASON_LABEL[m.topReason]}</TableCell>
                  <TableCell>
                    <ConfidenceBadge confidence={m.confidence} />
                  </TableCell>
                  <TableCell>
                    <ActionBadge action={m.action} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Light bar is the ROAS Meta reports, dark bar is ROAS after returns. Select a row for the full breakdown. Revenue-based, not contribution margin.
      </p>

      <CreativeDrawer creative={open} tickets={open ? (tickets[open.id] ?? []) : []} onClose={() => setOpenId(null)} />
    </div>
  );
}

function WithParams(props: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const sort: RoasSort = params.get("sort") === "after" ? "after" : "reported";
  return (
    <View
      {...props}
      sort={sort}
      onSort={(s) => router.replace(s === "after" ? `${pathname}?sort=after` : pathname, { scroll: false })}
    />
  );
}

/** The sort lives in the URL (`?sort=after`), so the tour and links can set it. */
export function CreativesExplorer(props: Props) {
  return (
    <Suspense fallback={<View {...props} sort="reported" onSort={() => undefined} />}>
      <WithParams {...props} />
    </Suspense>
  );
}
