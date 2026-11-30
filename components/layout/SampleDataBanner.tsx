import { Info } from "lucide-react";

export function SampleDataBanner() {
  return (
    <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-muted px-4 py-1.5 text-xs text-muted-foreground md:px-8">
      <Info className="size-3.5 shrink-0" aria-hidden="true" />
      <span>Sample data modelled on the Breltz discovery call. Illustrative, not real.</span>
    </div>
  );
}
