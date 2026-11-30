"use client";

import { AlertTriangle, Check, CheckCircle2, Copy, Loader2, SearchX, ShieldCheck, XCircle, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPEC_FIELD_LABEL, VERDICT_LABEL, type Claim, type ClaimCheckResult, type RiskBand, type Verdict } from "@/lib/claim-check/schema";

export type CheckState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; result: ClaimCheckResult };

const VERDICT_STYLE: Record<Verdict, { Icon: LucideIcon; badge: string }> = {
  match: { Icon: CheckCircle2, badge: "bg-good-soft text-good border-good/30" },
  contradiction: { Icon: XCircle, badge: "bg-bad-soft text-bad border-bad/30" },
  risky: { Icon: AlertTriangle, badge: "bg-warn-soft text-warn border-warn/30" },
};

const BAND_STYLE: Record<RiskBand, { text: string; bar: string; line: string }> = {
  Low: { text: "text-good", bar: "bg-good-fill", line: "Few claims set a wrong expectation." },
  Medium: { text: "text-warn", bar: "bg-warn-fill", line: "Some claims could set a wrong expectation." },
  High: { text: "text-bad", bar: "bg-bad-fill", line: "This copy is likely to cause returns." },
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState<"idle" | "ok" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
    setTimeout(() => setCopied("idle"), 2000);
  }
  return (
    <Button type="button" variant="outline" size="xs" onClick={copy} aria-label="Copy suggested rewrite">
      {copied === "ok" ? <Check aria-hidden="true" /> : copied === "failed" ? <XCircle aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied === "ok" ? "Copied" : copied === "failed" ? "Copy failed" : "Copy"}
    </Button>
  );
}

function ClaimCard({ claim }: { claim: Claim }) {
  const s = VERDICT_STYLE[claim.verdict];
  return (
    <li className="rounded-lg border border-border bg-background p-3">
      <blockquote className="border-l-2 border-border pl-3 text-sm italic text-foreground">&ldquo;{claim.quote}&rdquo;</blockquote>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge variant="outline" className={s.badge}>
          <s.Icon aria-hidden="true" />
          {VERDICT_LABEL[claim.verdict]}
        </Badge>
        <span className="text-sm text-muted-foreground">Spec field: {SPEC_FIELD_LABEL[claim.specField]}</span>
      </div>
      <p className="mt-2 text-sm text-foreground">{claim.reason}</p>
      {claim.rewrite ? (
        <div className="mt-2 rounded-md bg-muted p-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-muted-foreground">Suggested rewrite</p>
            <CopyButton text={claim.rewrite} />
          </div>
          <p className="mt-1 text-sm text-foreground">{claim.rewrite}</p>
        </div>
      ) : null}
    </li>
  );
}

export function ClaimResults({ state }: { state: CheckState }) {
  return (
    <section aria-label="Claim check results" aria-live="polite" className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
      <Body state={state} />
    </section>
  );
}

function Body({ state }: { state: CheckState }) {
  if (state.status === "idle") {
    return (
      <div>
        <h2 className="text-base font-semibold text-foreground">Results</h2>
        <p className="mt-2 text-sm text-muted-foreground">Paste copy or pick an example, then check it against the spec.</p>
      </div>
    );
  }
  if (state.status === "loading") {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Checking every claim against the spec.
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="flex gap-2 rounded-lg border border-bad/30 bg-bad-soft p-3 text-sm text-bad">
        <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>{state.message}</p>
      </div>
    );
  }
  const { result } = state;
  if (result.claims.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <SearchX className="size-6 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">No checkable claims found</p>
        <p className="text-sm text-muted-foreground">Add statements about size, capacity, laptop fit or colour.</p>
      </div>
    );
  }
  const band = BAND_STYLE[result.riskBand];
  const counts = (["contradiction", "risky", "match"] as const).map((v) => ({
    v,
    n: result.claims.filter((c) => c.verdict === v).length,
  }));
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Return risk</p>
          <p className={`text-4xl font-semibold tabular-nums tracking-tight ${band.text}`}>
            {result.riskScore}
            <span className="text-base font-medium text-muted-foreground"> / 100</span>
          </p>
        </div>
        <Badge variant="outline" className="h-auto max-w-[60%] shrink whitespace-normal py-1 leading-tight text-left text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
          {result.engine === "llm" ? "Checked by Gemini + product rules" : "Checked by product rules"}
        </Badge>
      </div>
      <div
        role="meter"
        aria-label="Return risk score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={result.riskScore}
        className="mt-2 h-3 rounded-r-[4px] bg-muted"
      >
        <div className={`h-3 rounded-r-[4px] ${band.bar}`} style={{ width: `${result.riskScore}%` }} />
      </div>
      <p className={`mt-2 text-sm font-medium ${band.text}`}>
        {result.riskBand} risk. <span className="font-normal text-foreground">{band.line}</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Claims by verdict">
        {counts.map(({ v, n }) => {
          const s = VERDICT_STYLE[v];
          return (
            <li key={v}>
              <Badge variant="outline" className={s.badge}>
                <s.Icon aria-hidden="true" />
                {n} {v === "match" ? "match" : v === "contradiction" ? "contradict" : "risky"}
              </Badge>
            </li>
          );
        })}
      </ul>
      <ul className="mt-4 space-y-3">
        {result.claims.map((c, i) => (
          <ClaimCard key={`${i}-${c.quote}`} claim={c} />
        ))}
      </ul>
    </div>
  );
}
