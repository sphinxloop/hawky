import { AlertTriangle, CheckCircle2, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Action } from "@/lib/types";

const STYLE = {
  "Fix claim": { cls: "bg-bad-soft text-bad hover:bg-bad-soft", Icon: Wrench },
  Review: { cls: "bg-warn-soft text-warn hover:bg-warn-soft", Icon: AlertTriangle },
  Scale: { cls: "bg-good-soft text-good hover:bg-good-soft", Icon: CheckCircle2 },
} as const;

export function ActionBadge({ action }: { action: Action }) {
  const { cls, Icon } = STYLE[action];
  return (
    <Badge variant="ghost" className={cls}>
      <Icon aria-hidden="true" />
      {action}
    </Badge>
  );
}
