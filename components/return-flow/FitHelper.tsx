"use client";

import { AlertTriangle, CheckCircle2, XCircle, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { laptopFit, type FitVerdict } from "@/lib/fit";
import { PersonWithBag, ReviewPhoto } from "./illustrations";

const VERDICT: Record<FitVerdict, { Icon: LucideIcon; word: string; cls: string; line: (max: number) => string }> = {
  fits: { Icon: CheckCircle2, word: "Fits", cls: "bg-good-soft text-good border-good/30", line: () => "Goes into the rear padded compartment with room to spare." },
  tight: { Icon: AlertTriangle, word: "Fits snugly", cls: "bg-warn-soft text-warn border-warn/30", line: (m) => `Goes in, but it is close to the ${m} inch limit.` },
  no: { Icon: XCircle, word: "Does not fit", cls: "bg-bad-soft text-bad border-bad/30", line: (m) => `Too big. The largest laptop this bag takes is ${m} inch.` },
};

const REVIEWS = [
  { who: "Sample reviewer A", text: "My 14 inch laptop sits snug at the back and the rest has room.", hex: "#26272b" },
  { who: "Sample reviewer B", text: "Colour matches what the page shows in daylight.", hex: "#8b9488" },
  { who: "Sample reviewer C", text: "Size photo with a person helped me judge the height before buying.", hex: "#a98a82" },
];

interface Props {
  productName: string;
  maxLaptopIn: number;
  heightCm: number;
  widthCm: number;
  sizes: number[];
  bestChannel: { name: string; rate: number; note: string };
  hex: string;
}

export function FitHelper({ productName, maxLaptopIn, heightCm, widthCm, sizes, bestChannel, hex }: Props) {
  const [size, setSize] = useState<number>(sizes.includes(15.6) ? 15.6 : sizes[0]);
  const v = VERDICT[laptopFit(size, maxLaptopIn)];
  return (
    <section id="fit-helper" aria-labelledby="fit-title" className="mt-10 scroll-mt-20">
      <p className="text-sm font-medium text-muted-foreground">Prevent returns before purchase.</p>
      <h2 id="fit-title" className="mt-1 text-lg font-semibold text-foreground">
        A product page that answers fit questions
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        {bestChannel.name} has the lowest returns at {(bestChannel.rate * 100).toFixed(1)}%. {bestChannel.note}. This mock page copies that.
      </p>

      <div className="mt-4 rounded-2xl border border-border/60 bg-card shadow-sm p-5">
        <p className="mb-4 text-sm text-muted-foreground">Mock product page. Illustrations and reviews are samples, not real media.</p>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <PersonWithBag bagHeightCm={heightCm} bagWidthCm={widthCm} hex={hex} className="h-[300px] w-auto" label={`Placeholder size image: a 165 cm person wearing the ${productName}, drawn to scale`} />
            <p className="mt-1 text-sm text-muted-foreground">Placeholder size image with a person.</p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">{productName}</h3>
            <p className="mt-3 text-sm font-medium text-foreground" id="laptop-q">
              Will my laptop fit?
            </p>
            <div role="group" aria-labelledby="laptop-q" className="mt-2 flex flex-wrap gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={size === s}
                  onClick={() => setSize(s)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    size === s ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {s}&quot;
                </button>
              ))}
            </div>
            <div aria-live="polite" className={`mt-4 flex min-h-40 flex-col justify-center rounded-xl border p-5 ${v.cls}`}>
              <div className="flex items-center gap-3">
                <v.Icon className="size-8 shrink-0" aria-hidden="true" />
                <p className="text-2xl font-semibold">{v.word}</p>
              </div>
              <p className="mt-3 text-sm text-foreground">
                {size}&quot; laptop. {v.line(maxLaptopIn)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">Reviews with photos</p>
          <p className="text-sm text-muted-foreground">Sample reviews, illustrative.</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {REVIEWS.map((r, i) => (
              <li key={r.who} className="rounded-lg border border-border p-3">
                <ReviewPhoto hex={r.hex} seed={i} />
                <p className="mt-2 text-sm text-foreground">{r.text}</p>
                <p className="mt-1 text-sm text-muted-foreground">{r.who}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
