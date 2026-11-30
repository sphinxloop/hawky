"use client";

import { useEffect, useState } from "react";
import { formatValue, type ValueFormat } from "./format-value";

/**
 * Renders the final value on the server and on first paint. After mount, if the visitor has not asked for
 * reduced motion, it counts up from 0 over about 700ms.
 */
export function CountUp({ value, format }: { value: number; format: ValueFormat }) {
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const duration = 700;
    let start = 0;
    let raf = requestAnimationFrame(function tick(t) {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / duration);
      setShown(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span>{formatValue(format, shown)}</span>;
}
