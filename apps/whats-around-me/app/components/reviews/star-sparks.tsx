import type { Stars } from "../../models/event-review";

/** The happier the choice, the more of them; none for a disappointment. */
const HOW_MANY: Partial<Record<Stars, number>> = { 4: 9, 5: 16 };
const COLOURS = ["var(--gold)", "var(--gold-light)", "var(--review-star-edge)"];

/** Golden sparks that fly out of a star just chosen, once. */
export function StarSparks({ stars }: { stars: Stars }) {
  const count = HOW_MANY[stars] ?? 0;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI + (i % 3) * 0.2;
    const distance = 46 + ((i * 17) % 44);
    const style = {
      "--x": `${Math.round(Math.cos(angle) * distance)}px`,
      "--y": `${Math.round(Math.sin(angle) * distance)}px`,
      "--size": `${14 + ((i * 5) % 13)}px`,
      background: COLOURS[i % COLOURS.length],
      animationDelay: `${(i % 4) * 0.04}s`,
    } as React.CSSProperties;
    return <span key={i} aria-hidden className="star-spark" style={style} />;
  });
}
