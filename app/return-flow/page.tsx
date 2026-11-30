import { FitHelper } from "@/components/return-flow/FitHelper";
import { ReturnFlow } from "@/components/return-flow/ReturnFlow";
import { SavedStats } from "@/components/return-flow/SavedStats";
import { InsightCallout } from "@/components/shared/InsightCallout";
import { PageHeader } from "@/components/shared/PageHeader";
import { commuter, creativesWithMetrics, overview, returnFlow, weekly } from "@/lib/data";
import { pct } from "@/lib/format";

const LAPTOP_SIZES = [13, 14, 15.6, 16];

export default function ReturnFlowPage() {
  const { order, customer } = returnFlow;
  const creative = creativesWithMetrics.find((c) => c.id === order.creativeId);
  if (!creative) throw new Error("Return flow order points at an unknown creative");
  const best = overview.channels.reduce((a, b) => (b.rate < a.rate ? b : a));

  return (
    <div>
      <PageHeader
        title="Can we save this return before the pickup?"
        why={'"Didn\'t like the product" tells us nothing. Ask better, then help before booking a pickup.'}
      />
      <InsightCallout>
        In this sample week, {weekly.saved} of {weekly.eligible} eligible return requests were saved ({pct(weekly.saved / weekly.eligible, 0)}), and{" "}
        {pct(weekly.usableReasonNow, 0)} of returns now carry a usable reason, up from about {pct(weekly.usableReasonBefore, 0)}.
      </InsightCallout>
      <p className="-mt-3 mb-6 text-sm text-muted-foreground">
        The return rate is returned orders out of all website orders. Saved exchanges are not counted as returns.
      </p>

      <ReturnFlow
        customerName={customer.name}
        order={order}
        creativeName={creative.name}
        confidence={creative.metrics.confidence}
        colours={commuter.colours}
        maxLaptopIn={commuter.maxLaptopIn}
        bagHeightCm={commuter.dimensionsCm.h}
        bagWidthCm={commuter.dimensionsCm.w}
        aside={
          <SavedStats
            saved={weekly.saved}
            eligible={weekly.eligible}
            usableNow={weekly.usableReasonNow}
            usableBefore={weekly.usableReasonBefore}
          />
        }
      />

      <FitHelper
        productName={commuter.name}
        maxLaptopIn={commuter.maxLaptopIn}
        heightCm={commuter.dimensionsCm.h}
        widthCm={commuter.dimensionsCm.w}
        sizes={LAPTOP_SIZES}
        bestChannel={{ name: best.channel, rate: best.rate, note: best.note }}
        hex={commuter.colours[0].hex}
      />
    </div>
  );
}
