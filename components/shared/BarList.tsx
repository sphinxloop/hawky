export interface BarRow {
  label: string;
  /** Bar length as a fraction of `max`. */
  value: number;
  /** Text shown at the end of the bar. */
  valueLabel: string;
  /** Optional small line under the label. */
  note?: string;
  /** Lighter bar for context rows. */
  soft?: boolean;
}

/** Horizontal bars with a direct label on each. Bars are 12px thick with a 4px rounded data end. */
export function BarList({ rows, max = 1 }: { rows: BarRow[]; max?: number }) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(7rem,10rem)_1fr_4.25rem] items-center gap-x-3">
          <span className="text-sm text-foreground">{r.label}</span>
          <div className="h-3 rounded-r-[4px] bg-muted">
            <div
              className={`h-3 rounded-r-[4px] ${r.soft ? "bg-mark-soft" : "bg-mark"}`}
              style={{ width: `${Math.max(0, Math.min(100, (r.value / max) * 100))}%` }}
            />
          </div>
          <span className="text-right text-sm font-medium tabular-nums text-foreground">{r.valueLabel}</span>
          {r.note ? <span className="col-span-3 mt-0.5 text-xs text-muted-foreground">{r.note}</span> : null}
        </li>
      ))}
    </ul>
  );
}
