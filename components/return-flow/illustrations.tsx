/** Placeholder illustrations. Simple shapes, labelled as placeholders where they stand in for real media. */

export function LaptopVideoPlaceholder({ laptopIn }: { laptopIn: number }) {
  return (
    <figure>
      <svg viewBox="0 0 320 180" role="img" aria-label={`Placeholder video: a ${laptopIn} inch laptop slides into the rear padded compartment`} className="w-full rounded-lg bg-muted">
        <rect x="104" y="24" width="112" height="132" rx="14" className="fill-card stroke-mark" strokeWidth="2" />
        <rect x="116" y="40" width="88" height="96" rx="8" className="fill-muted stroke-mark-soft" strokeDasharray="4 3" />
        <text x="160" y="92" textAnchor="middle" className="fill-muted-foreground" fontSize="14">
          Rear padded
        </text>
        <text x="160" y="105" textAnchor="middle" className="fill-muted-foreground" fontSize="14">
          compartment
        </text>
        <rect x="42" y="64" width="70" height="46" rx="4" className="fill-card stroke-mark" strokeWidth="2" />
        <path d="M34 114h86" className="stroke-mark" strokeWidth="3" strokeLinecap="round" />
        <circle cx="270" cy="90" r="22" className="fill-primary" />
        <path d="M264 80l16 10-16 10z" className="fill-primary-foreground" />
      </svg>
      <figcaption className="mt-1 text-sm text-muted-foreground">Placeholder video. The real clip shows the laptop going in.</figcaption>
    </figure>
  );
}

/** Neutral silhouette seen from the back, wearing the bag. Person and bag share one scale (1 cm = 1.5 px). */
export function PersonWithBag({
  bagHeightCm,
  bagWidthCm,
  personCm = 165,
  hex = "#26272b",
  label,
  className = "h-[300px] w-auto",
}: {
  bagHeightCm: number;
  bagWidthCm: number;
  personCm?: number;
  hex?: string;
  label: string;
  className?: string;
}) {
  const k = 1.5;
  const base = 262;
  const cx = 95;
  const y = (cm: number) => base - cm * k; // height in cm to svg y
  const w = (cm: number) => cm * k;
  const bagTop = 138;
  const bagBottom = bagTop - bagHeightCm;
  const tick = [0, 50, 100, 150];
  return (
    <svg viewBox="0 0 310 300" role="img" aria-label={label} className={`mx-auto rounded-lg bg-muted ${className}`}>
      <g className="fill-mark-soft">
        {/* legs */}
        <rect x={cx - w(15)} y={y(92)} width={w(13)} height={w(92)} rx={w(5)} />
        <rect x={cx + w(2)} y={y(92)} width={w(13)} height={w(92)} rx={w(5)} />
        {/* torso */}
        <rect x={cx - w(18)} y={y(138)} width={w(36)} height={w(54)} rx={w(10)} />
        {/* arms */}
        <rect x={cx - w(27)} y={y(136)} width={w(9)} height={w(66)} rx={w(4.5)} />
        <rect x={cx + w(18)} y={y(136)} width={w(9)} height={w(66)} rx={w(4.5)} />
        {/* neck and head */}
        <rect x={cx - w(4)} y={y(145)} width={w(8)} height={w(10)} rx={w(3)} />
        <ellipse cx={cx} cy={y(154)} rx={w(8.5)} ry={w(11)} />
      </g>
      {/* bag on the back */}
      <rect x={cx - w(bagWidthCm / 2)} y={y(bagTop)} width={w(bagWidthCm)} height={w(bagHeightCm)} rx={w(5)} fill={hex} className="stroke-black/25" />
      <rect x={cx - w(bagWidthCm * 0.3)} y={y(bagTop - bagHeightCm * 0.45)} width={w(bagWidthCm * 0.6)} height={w(bagHeightCm * 0.22)} rx={w(2)} fill="none" stroke="rgba(255,255,255,0.4)" />
      {/* height scale */}
      <line x1="170" y1={y(0)} x2="170" y2={y(personCm)} className="stroke-mark-soft" />
      {tick.map((t) => (
        <g key={t}>
          <line x1="166" y1={y(t)} x2="174" y2={y(t)} className="stroke-mark-soft" />
          <text x="178" y={y(t) + 3} className="fill-muted-foreground" fontSize="14">
            {t} cm
          </text>
        </g>
      ))}
      {/* bag bracket */}
      <line x1="226" y1={y(bagTop)} x2="226" y2={y(bagBottom)} className="stroke-foreground" strokeWidth="2" />
      <text x="232" y={y((bagTop + bagBottom) / 2) - 2} className="fill-foreground" fontSize="14" fontWeight="600">
        Bag
      </text>
      <text x="232" y={y((bagTop + bagBottom) / 2) + 10} className="fill-foreground" fontSize="14" fontWeight="600">
        {bagHeightCm} cm
      </text>
      <line x1="40" y1={base} x2="165" y2={base} className="stroke-border" />
      <text x="135" y="284" textAnchor="middle" className="fill-muted-foreground" fontSize="14">
        Person {personCm} cm. Bag {bagHeightCm} x {bagWidthCm} cm.
      </text>
    </svg>
  );
}

export function ReviewPhoto({ hex, seed }: { hex: string; seed: number }) {
  const tilt = (seed % 3) * 4 - 4;
  return (
    <svg viewBox="0 0 120 90" role="img" aria-label="Placeholder customer photo" className="w-full rounded-md bg-muted">
      <g transform={`rotate(${tilt} 60 45)`}>
        <rect x="38" y="14" width="44" height="62" rx="8" fill={hex} className="stroke-black/20" />
        <rect x="46" y="44" width="28" height="16" rx="3" fill="none" stroke="rgba(255,255,255,0.45)" />
        <rect x={seed % 2 ? 84 : 8} y="52" width="28" height="20" rx="2" className="fill-card stroke-mark-soft" />
      </g>
    </svg>
  );
}

/** Small bag drawing for order rows. */
export function BagIcon({ hex, name }: { hex: string; name: string }) {
  return (
    <svg viewBox="0 0 48 56" role="img" aria-label={`${name} bag`} className="h-14 w-12 shrink-0">
      <path d="M17 12c0-6 3-9 7-9s7 3 7 9" fill="none" className="stroke-mark-soft" strokeWidth="3" strokeLinecap="round" />
      <rect x="6" y="9" width="36" height="44" rx="9" fill={hex} className="stroke-black/25" />
      <rect x="14" y="30" width="20" height="13" rx="3" fill="none" stroke="rgba(255,255,255,0.4)" />
    </svg>
  );
}
