import type { ReactNode } from "react";

export function ChartCard({
  takeaway,
  description,
  children,
  className = "",
}: {
  takeaway: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 rounded-xl border border-border bg-card p-5 ${className}`}>
      <h2 className="text-base font-semibold leading-snug text-foreground">{takeaway}</h2>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}
