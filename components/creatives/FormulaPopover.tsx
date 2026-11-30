"use client";

import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FIX_MIN_CLAIM_SHARE, SCALE_MAX_RETURN_RATE, SCALE_MIN_ROAS } from "@/lib/actions";
import { pct } from "@/lib/format";
import { QC_REPACK_COST, RETURN_HANDLING_COST, REVERSE_PICKUP_COST, SECONDS_LOSS_OF_AOV, SECONDS_SHARE } from "@/lib/roas";

export function FormulaPopover() {
  return (
    <Popover>
      <PopoverTrigger className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
        <Info className="size-4" aria-hidden="true" />
        How this is calculated
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[26rem] max-w-[90vw] gap-3 p-4 text-sm leading-relaxed">
        <div>
          <p className="font-medium">ROAS after returns</p>
          <p className="mt-1 rounded-md bg-muted p-2 font-mono text-xs leading-relaxed">
            (gross revenue x (1 - return rate) - returned orders x ₹{RETURN_HANDLING_COST} - returned units x {pct(SECONDS_SHARE, 0)} x{" "}
            {pct(SECONDS_LOSS_OF_AOV, 0)} x average order value) / ad spend
          </p>
          <p className="mt-1 text-muted-foreground">
            ₹{RETURN_HANDLING_COST} per returned order is ₹{REVERSE_PICKUP_COST} reverse pickup plus ₹{QC_REPACK_COST} check and repack. {pct(SECONDS_SHARE, 0)} of
            returned units are sold as seconds at a {pct(SECONDS_LOSS_OF_AOV, 0)} loss on order value.
          </p>
        </div>
        <div>
          <p className="font-medium">Recommended action</p>
          <ul className="mt-1 space-y-1 text-muted-foreground">
            <li>
              <span className="font-medium text-foreground">Scale:</span> ROAS after returns of {SCALE_MIN_ROAS}x or more and a return rate of {pct(SCALE_MAX_RETURN_RATE, 0)} or less.
            </li>
            <li>
              <span className="font-medium text-foreground">Fix claim:</span> not Scale, and {pct(FIX_MIN_CLAIM_SHARE, 0)} or more of returns are claim-driven (laptop fit, size, colour).
            </li>
            <li>
              <span className="font-medium text-foreground">Review:</span> everything else.
            </li>
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">
          Revenue-based, not contribution margin. Orders traced by code, link or survey are a subset of all orders.
        </p>
      </PopoverContent>
    </Popover>
  );
}
