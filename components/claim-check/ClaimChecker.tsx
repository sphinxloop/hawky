"use client";

import { Info } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClaimCheckResult } from "@/lib/claim-check/schema";
import type { ClaimExample, Product, SourceType } from "@/lib/types";
import { ClaimInput } from "./ClaimInput";
import { ClaimResults, type CheckState } from "./ClaimResults";
import { SpecCard } from "./SpecCard";

export interface CreativeClaim {
  id: string;
  name: string;
  product: string;
  claimText: string;
  sourceType: SourceType;
}

interface Props {
  product: Product;
  examples: ClaimExample[];
  creatives: CreativeClaim[];
}

function resolvePreload(creativeId: string | null, exampleId: string | null, creatives: CreativeClaim[], examples: ClaimExample[], productName: string) {
  const creative = creativeId ? creatives.find((c) => c.id === creativeId) : undefined;
  if (creative) return { text: creative.claimText, source: creative.sourceType, other: creative.product !== productName ? creative.product : null };
  const example = exampleId ? examples.find((e) => e.id === exampleId) : undefined;
  if (example) return { text: example.text, source: example.sourceType, other: null };
  return null;
}

export function ClaimChecker({ product, examples, creatives }: Props) {
  const params = useSearchParams();
  const [text, setText] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("meta_ad");
  const [state, setState] = useState<CheckState>({ status: "idle" });
  const [otherProduct, setOtherProduct] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (t: string, s: SourceType) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/claim-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: t, sourceType: s }),
        signal: ctrl.signal,
      });
      const body: unknown = await res.json().catch(() => null);
      if (ctrl.signal.aborted) return;
      if (!res.ok) {
        const msg = body && typeof body === "object" && "error" in body ? String((body as { error: unknown }).error) : "";
        setState({ status: "error", message: msg || "Something went wrong. Try again." });
        return;
      }
      setState({ status: "done", result: body as ClaimCheckResult });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setState({ status: "error", message: "Could not reach the checker. Try again." });
    }
  }, []);

  // Preload from ?creative=<id> or ?example=<id>&run=1, and react to later changes.
  const creativeParam = params.get("creative");
  const exampleParam = params.get("example");
  const runParam = params.get("run");
  const paramKey = `${creativeParam}|${exampleParam}|${runParam}`;
  const preload = resolvePreload(creativeParam, exampleParam, creatives, examples, product.name);
  const [seenKey, setSeenKey] = useState("");
  if (seenKey !== paramKey) {
    setSeenKey(paramKey);
    if (preload) {
      setText(preload.text);
      setSourceType(preload.source);
      setOtherProduct(preload.other);
      setState({ status: runParam === "1" ? "loading" : "idle" });
    } else {
      setOtherProduct(null);
      setState({ status: "idle" });
    }
  }
  useEffect(() => {
    // Any URL change cancels a request still in flight.
    abortRef.current?.abort();
    if (!preload || runParam !== "1") return;
    const t = setTimeout(() => void run(preload.text, preload.source), 0);
    return () => clearTimeout(t);
    // Only when the URL parameters change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramKey]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Editing the text or source, or picking an example, invalidates any request and result.
  const invalidate = useCallback(() => {
    abortRef.current?.abort();
    setOtherProduct(null);
    setState({ status: "idle" });
  }, []);

  return (
    <div>
      {otherProduct ? (
        <div className="mb-4 flex gap-2 rounded-lg border border-warn/30 bg-warn-soft p-3 text-sm text-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden="true" />
          <p>
            This creative is for the {otherProduct}, but the spec card is {product.name}. Its claims are checked against {product.name}, so some verdicts will not apply.
          </p>
        </div>
      ) : null}
      <div className="grid items-start gap-4 min-[1100px]:grid-cols-[260px_330px_minmax(0,1fr)]">
        <div className="min-[1100px]:sticky min-[1100px]:top-14">
          <SpecCard product={product} />
        </div>
        <ClaimInput
          text={text}
          sourceType={sourceType}
          examples={examples}
          loading={state.status === "loading"}
          onText={(t) => {
            invalidate();
            setText(t);
          }}
          onSource={(s) => {
            invalidate();
            setSourceType(s);
          }}
          onExample={(e) => {
            invalidate();
            setText(e.text);
            setSourceType(e.sourceType);
          }}
          onCheck={() => {
            setState({ status: "loading" });
            void run(text, sourceType);
          }}
        />
        <ClaimResults state={state} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        In production this runs on every creative before launch and on every marketplace listing weekly, replacing approval over WhatsApp.
      </p>
    </div>
  );
}
