import { BeforeAfterBar } from "@/components/shared/BeforeAfterBar";
import { CountUp } from "@/components/shared/CountUp";
import { KpiCard } from "@/components/shared/KpiCard";
import { num, pct } from "@/lib/format";

export function SavedStats({ saved, eligible, usableNow, usableBefore }: { saved: number; eligible: number; usableNow: number; usableBefore: number }) {
  return (
    <section aria-label="This week" className="grid gap-4">
      <KpiCard
        label="Returns saved this week"
        value={
          <>
            <CountUp value={saved} format="num" /> <span className="text-base font-medium text-muted-foreground">of {num(eligible)} eligible return requests</span>
          </>
        }
        sub={`${pct(saved / eligible, 0)} of eligible return requests stayed with the customer. Sample week. Returns finished in the phone above are a demo and do not change this.`}
      />
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-4">
        <BeforeAfterBar
          label="Returns with a usable reason"
          beforeLabel="Before"
          before={usableBefore}
          afterLabel="With the flow"
          after={usableNow}
          max={1}
          format="pct"
          afterTone="good"
        />
      </div>
    </section>
  );
}
