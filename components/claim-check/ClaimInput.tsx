"use client";

import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_TEXT } from "@/lib/claim-check/schema";
import { type ClaimExample, type SourceType } from "@/lib/types";

const SOURCES: SourceType[] = ["meta_ad", "influencer_reel", "marketplace_listing"];
const SHORT_LABEL: Record<SourceType, string> = { meta_ad: "Meta ad", influencer_reel: "Influencer reel", marketplace_listing: "Marketplace" };

interface Props {
  text: string;
  sourceType: SourceType;
  examples: ClaimExample[];
  loading: boolean;
  onText: (t: string) => void;
  onSource: (s: SourceType) => void;
  onExample: (e: ClaimExample) => void;
  onCheck: () => void;
}

export function ClaimInput({ text, sourceType, examples, loading, onText, onSource, onExample, onCheck }: Props) {
  const over = text.length > MAX_TEXT;
  const empty = text.trim().length === 0;
  return (
    <section data-tour="claim-input" aria-label="Claim input" className="rounded-xl border border-border bg-card p-5 min-[1100px]:sticky min-[1100px]:top-14">
      <label htmlFor="claim-text" className="text-base font-semibold text-foreground">
        Ad copy, reel script or listing text
      </label>
      <Textarea
        id="claim-text"
        value={text}
        onChange={(e) => onText(e.target.value)}
        placeholder="Paste the copy you want checked."
        className="mt-3 min-h-40 resize-y text-sm"
        aria-invalid={over}
      />
      <p className={`mt-1 text-right text-xs tabular-nums ${over ? "text-bad" : "text-muted-foreground"}`}>
        {text.length.toLocaleString("en-IN")} / {MAX_TEXT.toLocaleString("en-IN")}
      </p>

      <div className="mt-3">
        <p className="mb-1.5 text-sm font-medium text-foreground">Where will it run?</p>
        <div role="group" aria-label="Source type" className="grid grid-cols-3 gap-0.5 rounded-lg border border-border bg-muted p-0.5">
          {SOURCES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sourceType === s}
              onClick={() => onSource(s)}
              className={`rounded-md px-1.5 py-1.5 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                sourceType === s ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-background"
              }`}
            >
              {SHORT_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-1.5 text-sm font-medium text-foreground">Try an example</p>
        <div className="flex flex-wrap gap-2">
          {examples.map((e) => (
            <Button key={e.id} type="button" variant="outline" size="sm" onClick={() => onExample(e)}>
              {e.label}
            </Button>
          ))}
        </div>
      </div>

      <Button type="button" className="mt-5 w-full" size="lg" disabled={loading || empty || over} onClick={onCheck}>
        {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
        {loading ? "Checking claims" : "Check claims"}
      </Button>
    </section>
  );
}
