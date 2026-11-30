import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

/** A phone-shaped frame, about 375 x 700. Screens fill it; the primary button sits at the bottom. */
export function PhoneFrame({
  title,
  stepNumber,
  stepCount,
  onBack,
  children,
}: {
  title: string;
  stepNumber: number;
  stepCount: number;
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <div
      data-tour="return-phone"
      className="mx-auto flex h-[700px] w-full max-w-[375px] flex-col overflow-hidden rounded-[2.25rem] border-[10px] border-foreground/85 bg-card shadow-sm"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={onBack}
          disabled={!onBack}
          aria-label="Back"
          className="grid size-8 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:invisible"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">
            Step {stepNumber} of {stepCount}
          </p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label="Return progress"
        aria-valuemin={1}
        aria-valuemax={stepCount}
        aria-valuenow={stepNumber}
        className="h-1 bg-muted"
      >
        <div className="h-1 bg-primary transition-[width]" style={{ width: `${(stepNumber / stepCount) * 100}%` }} />
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto p-4">{children}</div>
    </div>
  );
}
