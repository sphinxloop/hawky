import { Suspense } from "react";
import { ClaimChecker } from "@/components/claim-check/ClaimChecker";
import { InsightCallout } from "@/components/shared/InsightCallout";
import { PageHeader } from "@/components/shared/PageHeader";
import { claimExamples, commuter, creativesWithMetrics } from "@/lib/data";
import { pct } from "@/lib/format";

export default function ClaimCheckPage() {
  const creatives = creativesWithMetrics.map((c) => ({
    id: c.id,
    name: c.name,
    product: c.product,
    claimText: c.claimText,
    sourceType: c.sourceType,
  }));
  const fixes = creativesWithMetrics.filter((c) => c.metrics.action === "Fix claim");
  const worst = [...creativesWithMetrics].sort((a, b) => b.metrics.claimDrivenShare - a.metrics.claimDrivenShare)[0];

  return (
    <div>
      <PageHeader
        title="Will this ad cause returns?"
        why="Approvals happen on WhatsApp. Check every claim against the product before it goes live."
      />
      <InsightCallout>
        {fixes.length} of {creativesWithMetrics.length} ads make claims that drive returns. For &ldquo;{worst.name}&rdquo;, {pct(worst.metrics.claimDrivenShare, 0)} of returns are about fit, size or colour.
      </InsightCallout>
      <Suspense fallback={null}>
        <ClaimChecker product={commuter} examples={claimExamples} creatives={creatives} />
      </Suspense>
    </div>
  );
}
