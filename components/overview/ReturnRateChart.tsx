"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { pct } from "@/lib/format";

export interface MonthPoint {
  id: string;
  month: string;
  priorYear: boolean;
  rate: number;
}
export interface ChartEvent {
  monthId: string;
  label: string;
  short: string;
}

/** Short direct labels, staggered in height so neighbouring months do not collide. */
const SHORT: Record<string, string> = { m0: "Free returns", m4: "v2 launch", m5: "16-inch copy", m6: "Ads scaled" };
const ROW: Record<string, number> = { m0: 0, m4: 0, m5: 1, m6: 2 };
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

interface Row {
  id: string;
  month: string;
  rate: number;
  priorYear: boolean;
  prior: number | null;
  current: number | null;
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="rounded-xl bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg">
      <p className="font-medium">
        {r.month} ({r.priorYear ? "prior year" : "this year"})
      </p>
      <p className="mt-0.5 tabular-nums">Return rate {pct(r.rate)}</p>
    </div>
  );
}

export function ReturnRateChart({ monthly, events, target }: { monthly: MonthPoint[]; events: ChartEvent[]; target: number }) {
  const lastPriorIdx = monthly.map((m) => m.priorYear).lastIndexOf(true);
  const rows: Row[] = monthly.map((m, i) => ({
    ...m,
    prior: m.priorYear ? m.rate : null,
    // The this-year line starts at the last prior-year point so the two lines join up.
    current: !m.priorYear || i === lastPriorIdx ? m.rate : null,
  }));
  const monthOf = (id: string) => monthly.find((m) => m.id === id)?.month ?? id;

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-5 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-5 rounded-full bg-mark-soft" aria-hidden="true" />
          Prior year
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-5 rounded-full bg-bad-fill" aria-hidden="true" />
          This year
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-5 border-t-2 border-dashed border-saved-fill" aria-hidden="true" />
          Target, under {pct(target, 0)}
        </span>
      </div>
      <div role="img" aria-label={`Line chart of the monthly website customer return rate with ${NUMBER_WORDS[events.length] ?? events.length} numbered events`} className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 68, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="var(--grid)" vertical={false} />
            <XAxis
              dataKey="id"
              tickFormatter={monthOf}
              tick={{ fill: "var(--muted-foreground)", fontSize: 14 }}
              stroke="var(--axis)"
              tickLine={false}
            />
            <YAxis
              domain={[0, 0.25]}
              ticks={[0, 0.05, 0.1, 0.15, 0.2, 0.25]}
              tickFormatter={(v: number) => pct(v, 0)}
              tick={{ fill: "var(--muted-foreground)", fontSize: 14 }}
              stroke="var(--axis)"
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--axis)" }} isAnimationActive={false} />
            <ReferenceLine y={target} stroke="var(--saved-fill)" strokeWidth={2} strokeDasharray="6 4" />
            {events.map((e, i) => (
              <ReferenceLine
                key={e.monthId}
                x={e.monthId}
                stroke="var(--axis)"
                label={(p: { viewBox?: { x?: number; y?: number } }) => (
                  <text
                    x={(p.viewBox?.x ?? 0) + 3}
                    y={(p.viewBox?.y ?? 0) - 6 - (ROW[e.monthId] ?? i % 3) * 18}
                    fill="var(--foreground)"
                    fontSize={14}
                    fontWeight={600}
                  >
                    {i + 1} {SHORT[e.monthId] ?? e.short}
                  </text>
                )}
              />
            ))}
            <Line
              dataKey="prior"
              stroke="var(--mark-soft)"
              strokeWidth={2}
              dot={(p: { cx?: number; cy?: number; value?: number | null; index?: number }) =>
                !Number.isFinite(p.value) || !Number.isFinite(p.cy) ? (
                  <g key={`p${p.index}`} />
                ) : (
                  <circle key={`p${p.index}`} cx={p.cx} cy={p.cy} r={3} fill="var(--mark-soft)" />
                )
              }
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="current"
              stroke="var(--bad-fill)"
              strokeWidth={3}
              dot={(p: { cx?: number; cy?: number; value?: number | null; index?: number }) =>
                p.index === lastPriorIdx || !Number.isFinite(p.value) || !Number.isFinite(p.cy) ? (
                  <g key={`d${p.index}`} />
                ) : (
                  <circle key={`d${p.index}`} cx={p.cx} cy={p.cy} r={3} fill="var(--bad-fill)" />
                )
              } connectNulls={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ol className="mt-3 grid gap-x-6 gap-y-1 text-sm text-foreground sm:grid-cols-2">
        {events.map((e, i) => (
          <li key={e.monthId} className="flex gap-2">
            <span className="w-4 shrink-0 font-semibold tabular-nums">{i + 1}</span>
            <span>
              {e.label} <span className="text-muted-foreground">· {e.short}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
