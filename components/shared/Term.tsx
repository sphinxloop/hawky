"use client";

import type { ReactNode } from "react";
import { GLOSSARY, type GlossaryTerm } from "@/lib/glossary";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** Jargon with a dotted underline. Hover or focus shows the plain-English meaning from lib/glossary. */
export function Term({ term, children }: { term: GlossaryTerm; children?: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        className="cursor-help rounded-sm underline decoration-dotted decoration-muted-foreground underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {children ?? term}
      </TooltipTrigger>
      <TooltipContent className="max-w-xs whitespace-normal py-2 text-left leading-snug">{GLOSSARY[term]}</TooltipContent>
    </Tooltip>
  );
}
