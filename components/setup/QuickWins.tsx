"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";

interface Win {
  id: string;
  text: string;
  why: string;
  owner: string;
}

/** Session-only checklist with a progress count. */
export function QuickWins({ wins }: { wins: Win[] }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const toggle = (id: string, on: boolean) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div>
      <div className="flex items-center gap-3">
        <p className="text-sm font-medium tabular-nums text-foreground" aria-live="polite">
          {done.size} of {wins.length} done
        </p>
        <div className="h-2 w-40 rounded-r-[4px] bg-muted" aria-hidden="true">
          <div className="h-2 rounded-r-[4px] bg-good-fill" style={{ width: `${(done.size / wins.length) * 100}%` }} />
        </div>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {wins.map((w) => {
          const on = done.has(w.id);
          return (
            <li key={w.id} className="flex items-start gap-3 py-3">
              <Checkbox className="mt-0.5" checked={on} onCheckedChange={(v) => toggle(w.id, v === true)} aria-labelledby={`win-${w.id}`} />
              <div className="min-w-0 text-sm">
                <p id={`win-${w.id}`} className={`font-medium ${on ? "text-muted-foreground line-through" : "text-foreground"}`}>
                  {w.text}
                </p>
                <p className="mt-0.5 text-muted-foreground">{w.why}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">Owner: {w.owner}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
