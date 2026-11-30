import { Lightbulb } from "lucide-react";
import type { ReactNode } from "react";

export function InsightCallout({ children }: { children: ReactNode }) {
  return (
    <div className="mb-6 flex gap-3 rounded-xl border border-border bg-muted/50 p-4">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm leading-relaxed text-foreground">{children}</p>
    </div>
  );
}
