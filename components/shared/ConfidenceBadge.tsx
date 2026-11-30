import { Badge } from "@/components/ui/badge";
import type { Confidence } from "@/lib/types";
import { Term } from "./Term";

/** Neutral on purpose: confidence is about the data, not good or bad. The tooltip explains the term. */
export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  return (
    <Badge variant="outline">
      <Term term="Attribution confidence">{confidence}</Term>
    </Badge>
  );
}
