import { ImpactExplorer } from "@/components/impact/ImpactExplorer";
import { PageHeader } from "@/components/shared/PageHeader";
import { catalogueReturnRate, creatives, overview } from "@/lib/data";
import { pct } from "@/lib/format";
import { IMPACT } from "@/lib/impact";

export default function ImpactPage() {
  return (
    <div>
      <PageHeader
        title={`How do we get to under ${pct(IMPACT.RETURN_TARGET, 0)} returns without cutting growth?`}
        why={'"Spend less on ads is not an answer." Fix the promise and keep the spend.'}
      />
      <ImpactExplorer creatives={creatives} reasons={overview.reasons} catalogueReturnRate={catalogueReturnRate} />
    </div>
  );
}
