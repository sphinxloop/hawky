/** Product colour chip. Product colours are the one place non-semantic colour is fine. */
export function Swatch({ hex, name, size = 16 }: { hex: string; name?: string; size?: number }) {
  return (
    <span
      role="img"
      aria-label={name ? `${name} swatch` : "Colour swatch"}
      className="inline-block shrink-0 rounded-full border border-black/10 align-middle"
      style={{ backgroundColor: hex, width: size, height: size }}
    />
  );
}
