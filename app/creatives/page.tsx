import { CreativesExplorer } from "@/components/creatives/CreativesExplorer";
import { InsightCallout } from "@/components/shared/InsightCallout";
import { PageHeader } from "@/components/shared/PageHeader";
import { creativesWithMetrics, overview, tickets } from "@/lib/data";
import { pct, roas } from "@/lib/format";
import { sortCreatives } from "@/lib/roas";
import { REASON_LABEL, type Ticket } from "@/lib/types";

export default function CreativesPage() {
  const topReported = sortCreatives(creativesWithMetrics, "reported")[0];
  const bestAfter = sortCreatives(creativesWithMetrics, "after")[0];
  const ticketsByCreative: Record<string, Ticket[]> = {};
  for (const c of creativesWithMetrics) {
    ticketsByCreative[c.id] = c.ticketIds
      .map((id) => tickets.find((t) => t.id === id))
      .filter((t): t is Ticket => t !== undefined)
      .slice(0, 4);
  }

  const m = topReported.metrics;
  return (
    <div>
      <PageHeader
        title="Which ads are actually profitable after returns?"
        why='"Scaling has been hard since April." Meta counts the sale, never the refund.'
      />
      <InsightCallout>
        {topReported.id === bestAfter.id ? (
          <>
            <strong>&ldquo;{topReported.name}&rdquo;</strong> leads on both measures, at {roas(m.reportedRoas)} reported and {roas(m.roasAfterReturns)} after returns.
          </>
        ) : (
          <>
            <strong>&ldquo;{topReported.name}&rdquo;</strong> looks best in Meta at {roas(m.reportedRoas)}, but earns {roas(m.roasAfterReturns)} after returns, and its top return reason is{" "}
            {REASON_LABEL[m.topReason].toLowerCase()} at {pct(topReported.reasonMix[m.topReason], 0)} of its returns. <strong>&ldquo;{bestAfter.name}&rdquo;</strong> is the best ad once returns are counted, at{" "}
            {roas(bestAfter.metrics.roasAfterReturns)}.
          </>
        )}
      </InsightCallout>
      <CreativesExplorer creatives={creativesWithMetrics} tickets={ticketsByCreative} />
      <p className="mt-3 text-sm text-foreground">
        First-time buyers return {pct(overview.customers.firstTime.rate, 0)}, repeat buyers {pct(overview.customers.repeat.rate, 0)}, and ads bring the first-timers.
      </p>
    </div>
  );
}
