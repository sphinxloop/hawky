import { AlertTriangle, CheckCircle2, type LucideIcon, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import type { GlossaryTerm } from "@/lib/glossary";
import { Term } from "./Term";
import { TONE_TEXT, type Tone } from "./format-value";

const TONE_ICON: Partial<Record<Tone, { Icon: LucideIcon; word: string }>> = {
  good: { Icon: CheckCircle2, word: "On target" },
  warn: { Icon: AlertTriangle, word: "Watch" },
  bad: { Icon: XCircle, word: "Off target" },
};

export function KpiCard({
  label,
  term,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  /** Glossary term to explain; the label becomes a dotted-underline tooltip. */
  term?: GlossaryTerm;
  value: ReactNode;
  sub: ReactNode;
  tone?: Tone;
}) {
  const t = TONE_ICON[tone];
  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{term ? <Term term={term}>{label}</Term> : label}</span>
        {t ? (
          <span className={`inline-flex items-center gap-1 text-sm font-medium ${TONE_TEXT[tone]}`}>
            <t.Icon className="size-3.5" aria-hidden="true" />
            {t.word}
          </span>
        ) : null}
      </div>
      <div className={`mt-2 text-3xl font-semibold tabular-nums tracking-tight ${TONE_TEXT[tone]}`}>{value}</div>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
    </div>
  );
}
