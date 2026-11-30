import { pct } from "@/lib/format";

interface Seg {
  key: string;
  label: string;
  value: string;
  from: number;
  to: number;
  cls: string;
  hatched?: boolean;
}

const HATCH = "repeating-linear-gradient(135deg, var(--mark-soft) 0 4px, transparent 4px 8px)";

/**
 * Stacked bar from today's margin to the projected margin, then the gap left to the target.
 * Direct labels sit above (today, projected, gap) and below (the two narrow lever segments, with leader lines).
 */
export function MarginBridge({
  today,
  returnsDelta,
  rtoDelta,
  projected,
  target,
}: {
  today: number;
  returnsDelta: number;
  rtoDelta: number;
  projected: number;
  target: number;
}) {
  const step = (d: number, soft: boolean) => (d >= 0 ? (soft ? "bg-good/60" : "bg-good") : soft ? "bg-bad/60" : "bg-bad");
  const afterReturns = today + returnsDelta;
  const signedPts = (v: number) => `${v < 0 ? "−" : "+"}${Math.abs(v * 100).toFixed(1)} pts`;
  const gap = target - projected;
  const gapText = `${(gap * 100).toFixed(1)} pts`;
  const segs: Seg[] = [
    { key: "today", label: "Margin today", value: pct(today), from: 0, to: today, cls: "bg-mark" },
    { key: "returns", label: "Returns levers", value: signedPts(returnsDelta), from: today, to: afterReturns, cls: step(returnsDelta, false) },
    { key: "rto", label: "RTO lever", value: signedPts(rtoDelta), from: afterReturns, to: projected, cls: step(rtoDelta, true) },
  ];
  if (gap > 0) {
    segs.push({ key: "gap", label: `Remaining gap to ${pct(target, 0)}`, value: gapText, from: projected, to: target, cls: "", hatched: true });
  }
  const axisMax = Math.max(target, projected, today, afterReturns) * 1.04;
  const left = (v: number) => (Math.min(Math.max(v, 0), axisMax) / axisMax) * 100;
  const mid = (s: Seg) => left((s.from + s.to) / 2);
  const returnsSeg = segs[1];
  const rtoSeg = segs[2];

  return (
    <div>
      {/* Labels above the bar */}
      <div className="relative hidden h-6 text-xs sm:block" aria-hidden="true">
        <span className="absolute left-0 top-0 whitespace-nowrap font-medium text-foreground">Today {pct(today)}</span>
        <span className="absolute top-0 -translate-x-full whitespace-nowrap pr-1.5 font-semibold text-foreground" style={{ left: `${left(projected)}%` }}>
          Projected {pct(projected)}
        </span>
        {gap > 0 ? (
          <span className="absolute top-0 whitespace-nowrap pl-1.5 text-muted-foreground" style={{ left: `${left(projected)}%` }}>
            Remaining gap to {pct(target, 0)}: {gapText}
          </span>
        ) : null}
      </div>

      <div
        className="relative h-6 rounded-[4px] bg-muted"
        role="img"
        aria-label={`Margin bridge from ${pct(today)} to ${pct(projected)}, target ${pct(target, 0)}`}
      >
        {segs.map((s) => {
          const a = Math.min(s.from, s.to);
          const b = Math.max(s.from, s.to);
          return (
            <div
              key={s.key}
              className={`absolute top-0 h-6 ${s.cls} ${s.key === "today" ? "rounded-l-[4px]" : ""} ${s.hatched ? "rounded-r-[4px] border border-dashed border-mark" : ""}`}
              style={{
                left: `${left(a)}%`,
                width: `max(2px, calc(${left(b) - left(a)}% - 2px))`,
                ...(s.hatched ? { backgroundImage: HATCH } : {}),
              }}
            />
          );
        })}
        {/* Target marker */}
        <div className="absolute -top-1 -bottom-1 w-px bg-muted-foreground" style={{ left: `${left(target)}%` }} aria-hidden="true" />
        {/* Projected marker */}
        <div className="absolute -top-3 -bottom-1 z-10 w-0.5 bg-foreground" style={{ left: `calc(${left(projected)}% - 1px)` }} aria-hidden="true">
          <span className="absolute -left-[3px] -top-1 block size-2 rounded-full bg-foreground" />
        </div>
      </div>

      {/* Labels below the bar, with leader lines for the narrow lever segments */}
      <div className="relative hidden h-14 text-xs sm:block" aria-hidden="true">
        <div className="absolute top-0 h-4 w-px bg-muted-foreground" style={{ left: `${mid(returnsSeg)}%` }} />
        <span className="absolute top-3.5 -translate-x-full whitespace-nowrap pr-1.5 text-foreground" style={{ left: `${mid(returnsSeg)}%` }}>
          {returnsSeg.label} <span className="font-medium">{returnsSeg.value}</span>
        </span>
        <div className="absolute top-0 h-9 w-px bg-muted-foreground" style={{ left: `${mid(rtoSeg)}%` }} />
        <span className="absolute top-8 whitespace-nowrap pl-1.5 text-foreground" style={{ left: `${mid(rtoSeg)}%` }}>
          {rtoSeg.label} <span className="font-medium">{rtoSeg.value}</span>
        </span>
      </div>

      <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {segs.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span
              className={`inline-block size-3 shrink-0 rounded-[3px] ${s.cls} ${s.hatched ? "border border-dashed border-mark" : ""}`}
              style={s.hatched ? { backgroundImage: HATCH } : undefined}
              aria-hidden="true"
            />
            <span className="text-muted-foreground">{s.label}</span>
            <span className="ml-auto font-medium tabular-nums text-foreground">{s.value}</span>
          </li>
        ))}
        <li className="flex items-center gap-2 border-t border-border pt-1.5 sm:col-span-2">
          <span className="font-medium text-foreground">Projected margin</span>
          <span className="ml-auto font-semibold tabular-nums text-foreground">
            {pct(projected)} (the grey line marks the {pct(target, 0)} target)
          </span>
        </li>
      </ul>
    </div>
  );
}
