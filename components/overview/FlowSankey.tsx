"use client";

import { useEffect, useMemo, useState } from "react";
import { sankey, sankeyLeft, sankeyLinkHorizontal, type SankeyLink, type SankeyNode } from "d3-sankey";
import { num, pct } from "@/lib/format";

/** Current (possibly mid-animation) values. Delivered is derived: orders minus RTO. */
export interface SankeyValues {
  orders: number;
  rto: number;
  kept: number;
  fit: number;
  bracketing: number;
  damagedOther: number;
}

type Key = "orders" | "delivered" | "rto" | "kept" | "fit" | "bracketing" | "damagedOther";
interface N {
  key: Key;
}
type L = object;
type Node = SankeyNode<N, L>;
type Link = SankeyLink<N, L>;

const W = 1040;
const TOP = 62;
const X0 = 160;
const X1 = 840;
const NODE_W = 16;
const PAD = 53;
const H_MAX = 432;
const SVG_H = TOP + H_MAX + 32;

const META: Record<Key, { name: string; fill: string; side: "left" | "top" | "below" | "right" }> = {
  orders: { name: "Website orders", fill: "var(--mark)", side: "left" },
  delivered: { name: "Delivered", fill: "var(--mark)", side: "top" },
  rto: { name: "Never delivered (RTO)", fill: "var(--warn-fill)", side: "below" },
  kept: { name: "Kept", fill: "var(--good-fill)", side: "right" },
  fit: { name: "Fit, size or colour", fill: "var(--bad-fill)", side: "right" },
  bracketing: { name: "Ordered 2, kept 1", fill: "var(--bad-fill)", side: "right" },
  damagedOther: { name: "Damaged / other", fill: "var(--bad-fill)", side: "right" },
};
const RETURNS: Key[] = ["fit", "bracketing", "damagedOther"];

export function FlowSankey({
  values,
  maxDelivered,
  codShare,
}: {
  values: SankeyValues;
  /** The largest delivered count across both views, so the scale is the same in both. */
  maxDelivered: number;
  codShare: number;
}) {
  const [active, setActive] = useState<Key | null>(null);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-sankey-node]")) setActive(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [active]);

  const { orders, rto, kept, fit, bracketing, damagedOther } = values;
  const delivered = orders - rto;
  const returned = fit + bracketing + damagedOther;

  const graph = useMemo(() => {
    const keys: Key[] = ["orders", "delivered", "rto", "kept", "fit", "bracketing", "damagedOther"];
    const index = (k: Key) => keys.indexOf(k);
    const amount: Record<Key, number> = { orders, delivered, rto, kept, fit, bracketing, damagedOther };
    const link = (a: Key, b: Key) => ({ source: index(a), target: index(b), value: Math.max(amount[b], 0.001) });
    const k = (H_MAX - 3 * PAD) / maxDelivered;
    const h = k * Math.max(delivered, 1) + 3 * PAD;
    return sankey<N, L>()
      .nodeWidth(NODE_W)
      .nodePadding(PAD)
      .nodeAlign(sankeyLeft)
      .nodeSort(null)
      .linkSort(null)
      .extent([
        [X0, TOP],
        [X1, TOP + h],
      ])({
      nodes: keys.map((key) => ({ key })),
      links: [
        link("orders", "delivered"),
        link("orders", "rto"),
        link("delivered", "kept"),
        link("delivered", "fit"),
        link("delivered", "bracketing"),
        link("delivered", "damagedOther"),
      ],
    });
  }, [orders, delivered, rto, kept, fit, bracketing, damagedOther, maxDelivered]);

  const path = sankeyLinkHorizontal<N, L>();
  const nodeOf = (k: Key) => graph.nodes.find((n) => n.key === k) as Node;
  const amountOf = (k: Key) => ({ orders, delivered, rto, kept, fit, bracketing, damagedOther })[k];

  const tipLines = (k: Key): string[] => {
    const v = amountOf(k);
    const lines = [`${pct(v / orders)} of all website orders`];
    if (RETURNS.includes(k)) lines.push(`${pct(v / returned)} of returns`);
    if (k === "rto") lines.push(`${pct(v / (orders * codShare))} of COD orders`);
    return lines;
  };

  const tip = active ? nodeOf(active) : null;
  const tipCy = tip ? ((tip.y0 ?? 0) + (tip.y1 ?? 0)) / 2 : 0;
  const tipRight = active ? META[active].side !== "right" && META[active].side !== "below" : true;

  return (
    <div className="relative" style={{ minWidth: 880 }}>
      <svg viewBox={`0 0 ${W} ${SVG_H}`} width="100%" role="group" aria-label="Where website orders end up" className="block">
        <g fill="none">
          {graph.links.map((l: Link, i) => {
            const t = (l.target as Node).key;
            const s = (l.source as Node).key;
            const slate = s === "orders" && t === "delivered";
            return (
              <path
                key={i}
                d={path(l) ?? undefined}
                stroke={slate ? "var(--mark-soft)" : META[t].fill}
                strokeOpacity={0.3}
                strokeWidth={Math.max(1, l.width ?? 1)}
              />
            );
          })}
        </g>
        {graph.nodes.map((n) => {
          const key = n.key;
          const m = META[key];
          const x0 = n.x0 ?? 0;
          const x1 = n.x1 ?? 0;
          const y0 = n.y0 ?? 0;
          const y1 = n.y1 ?? 0;
          const cy = (y0 + y1) / 2;
          const v = amountOf(key);
          const label =
            m.side === "left"
              ? { x: x0 - 12, anchor: "end" as const, nameY: cy - 6, numY: cy + 22 }
              : m.side === "right"
                ? { x: x1 + 12, anchor: "start" as const, nameY: cy - 6, numY: cy + 22 }
                : m.side === "below"
                  ? { x: x1, anchor: "end" as const, nameY: y1 + 24, numY: y1 + 54 }
                  : { x: x0, anchor: "start" as const, nameY: y0 - 36, numY: y0 - 8 };
          return (
            <g key={key}>
              {key === "fit" ? (
                <text x={x1 + 12} y={y0 - 22} fontSize={17} fontWeight={600} fill="var(--muted-foreground)">
                  Returned
                </text>
              ) : null}
              <g
                data-sankey-node
                tabIndex={0}
                role="img"
                aria-label={`${m.name}: ${num(v)} orders. ${tipLines(key).join(", ")}`}
                onMouseEnter={() => setActive(key)}
                onMouseLeave={() => setActive((a) => (a === key ? null : a))}
                onFocus={() => setActive(key)}
                onBlur={() => setActive((a) => (a === key ? null : a))}
                onClick={() => setActive(key)}
                className="cursor-pointer outline-none focus-visible:[&>rect]:stroke-foreground"
              >
                <rect
                  x={x0}
                  y={y0}
                  width={x1 - x0}
                  height={Math.max(2, y1 - y0)}
                  rx={3}
                  fill={m.fill}
                  stroke={active === key ? "var(--foreground)" : "none"}
                  strokeWidth={2}
                />
                <text x={label.x} y={label.nameY} textAnchor={label.anchor} fontSize={17} fill="var(--muted-foreground)" >
                  {m.name}
                </text>
                <text
                  x={label.x}
                  y={label.numY}
                  textAnchor={label.anchor}
                  fontSize={28}
                  fontWeight={700}
                  fill="var(--foreground)"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {num(v)}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
      {tip && active ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 w-60 rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground shadow-lg"
          style={{
            top: `${(tipCy / SVG_H) * 100}%`,
            left: `${((tipRight ? (tip.x1 ?? 0) + 12 : (tip.x0 ?? 0) - 12) / W) * 100}%`,
            transform: `translate(${tipRight ? "0" : "-100%"}, -50%)`,
          }}
        >
          <p className="font-semibold">{META[active].name}</p>
          {tipLines(active).map((t) => (
            <p key={t} className="tabular-nums">
              {t}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
