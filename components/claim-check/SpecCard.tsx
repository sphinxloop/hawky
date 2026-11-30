import { Swatch } from "@/components/shared/Swatch";
import type { Product } from "@/lib/types";

export function SpecCard({ product }: { product: Product }) {
  const { h, w, d } = product.dimensionsCm;
  const rows: [string, string][] = [
    ["Capacity", `${product.capacityL} L`],
    ["Max laptop", `${product.maxLaptopIn} inch`],
    ["Compartment", product.compartment],
    ["Zip-in sleeve", product.zipInSleeve ? "Yes" : "No"],
    ["Dimensions", `${h} x ${w} x ${d} cm (H x W x D)`],
  ];
  return (
    <section aria-label={`${product.name} spec`} className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
      <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">Source of truth</p>
      <h2 className="mt-1 text-base font-semibold text-foreground">{product.name}</h2>
      <dl className="mt-4 divide-y divide-border text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-right font-medium text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <p className="text-sm font-medium text-foreground">Daylight, no filter</p>
        <ul className="mt-2 space-y-2">
          {product.colours.map((c) => (
            <li key={c.id} className="flex items-center gap-3 text-sm">
              <Swatch hex={c.hex} name={c.name} size={24} />
              <span className="font-medium text-foreground">{c.name}</span>
              <span className="text-muted-foreground">{c.trueDescription}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
