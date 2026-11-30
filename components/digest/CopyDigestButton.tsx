"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/** Copies the digest text. If the clipboard is blocked, the text is shown so it can be copied by hand. */
export function CopyDigestButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      window.setTimeout(() => setState("idle"), 3000);
    } catch {
      setState("failed");
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <Button onClick={copy} variant="outline">
          {state === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          Copy as text
        </Button>
        <span role="status" aria-live="polite" className="text-sm text-good">
          {state === "copied" ? "Copied to clipboard." : ""}
        </span>
      </div>
      {state === "failed" ? (
        <div className="mt-3">
          <p className="mb-1.5 text-sm text-muted-foreground">Your browser blocked copying. Select the text below and copy it.</p>
          <Textarea readOnly value={text} rows={14} className="font-mono text-xs" aria-label="Digest text" onFocus={(e) => e.currentTarget.select()} />
        </div>
      ) : null}
    </div>
  );
}
