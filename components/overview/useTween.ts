"use client";

import { useEffect, useRef, useState } from "react";

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/**
 * Moves a list of numbers to a new target over about 600ms. A new target starts from wherever the
 * values currently are. With reduced motion it jumps straight to the target. The last frame is exact.
 */
export function useTween(target: number[], ms = 600): number[] {
  const [vals, setVals] = useState(target);
  const cur = useRef(target);
  const key = target.join(",");

  useEffect(() => {
    const to = key.split(",").map(Number);
    const from = cur.current;
    if (to.every((v, i) => v === from[i])) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start = 0;
    let raf = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const p = reduce ? 1 : Math.min(1, (t - start) / ms);
      cur.current = p >= 1 ? to : to.map((v, i) => from[i] + (v - from[i]) * ease(p));
      setVals(cur.current);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);

  return vals;
}
