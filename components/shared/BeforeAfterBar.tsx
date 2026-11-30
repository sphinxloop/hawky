import { formatValue, TONE_BAR, type Tone, type ValueFormat } from "./format-value";

/** Two thin horizontal bars on the same scale, 12px thick. */
export function BeforeAfterBar({
  label,
  beforeLabel,
  before,
  afterLabel,
  after,
  max,
  format,
  target,
  afterTone = "neutral",
  stacked = false,
}: {
  label: string;
  beforeLabel: string;
  before: number;
  afterLabel: string;
  after: number;
  /** Value that maps to a full-width bar. */
  max: number;
  format: ValueFormat;
  /** Optional target marker, same unit as the values. */
  target?: number;
  afterTone?: Tone;
  /** Label and value on one line, bar full width underneath. For narrow cards. */
  stacked?: boolean;
}) {
  const w = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  if (stacked) {
    const rows = [
      { l: beforeLabel, v: before, cls: "bg-mark-soft" },
      { l: afterLabel, v: after, cls: TONE_BAR[afterTone] },
    ];
    return (
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">{label}</p>
        <div className="relative space-y-2">
          {rows.map((r) => (
            <div key={r.l}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{r.l}</span>
                <span className="font-medium tabular-nums text-foreground">{formatValue(format, r.v)}</span>
              </div>
              <div className="mt-1 h-3 rounded-r-[4px] bg-muted">
                <div className={`h-3 rounded-r-[4px] ${r.cls}`} style={{ width: w(r.v) }} />
              </div>
            </div>
          ))}
          {target !== undefined ? (
            <div className="absolute -top-0.5 -bottom-0.5 z-10 w-px bg-foreground" style={{ left: w(target) }} aria-hidden="true" />
          ) : null}
        </div>
        {target !== undefined ? (
          <p className="mt-1.5 text-sm text-muted-foreground">The vertical line marks the target, {formatValue(format, target)}.</p>
        ) : null}
      </div>
    );
  }
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-foreground">{label}</p>
      <div className="space-y-1.5">
        {[
          { l: beforeLabel, v: before, cls: "bg-mark-soft" },
          { l: afterLabel, v: after, cls: TONE_BAR[afterTone] },
        ].map((r) => (
          <div key={r.l} className="grid grid-cols-[7rem_1fr_4rem] items-center gap-2 text-sm sm:grid-cols-[9rem_1fr_4.5rem]">
            <span className="truncate text-muted-foreground">{r.l}</span>
            <div className="relative h-3 rounded-r-[4px] bg-muted">
              <div className={`h-3 rounded-r-[4px] ${r.cls}`} style={{ width: w(r.v) }} />
              {target !== undefined ? (
                <div className="absolute -top-0.5 -bottom-0.5 w-px bg-foreground" style={{ left: w(target) }} aria-hidden="true" />
              ) : null}
            </div>
            <span className="text-right font-medium tabular-nums text-foreground">{formatValue(format, r.v)}</span>
          </div>
        ))}
      </div>
      {target !== undefined ? (
        <p className="mt-1.5 text-sm text-muted-foreground">The vertical line marks the target, {formatValue(format, target)}.</p>
      ) : null}
    </div>
  );
}
