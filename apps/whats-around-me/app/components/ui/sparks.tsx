type Props = {
  count: number;
  colours: string[];
  /** How far the nearest ones fly, in pixels; the others up to twice as much. */
  reach: number;
  /** The smallest, in pixels; the others up to twice as large. */
  size: number;
};

/** Small stars that fly out of what was just tapped, once. The element around them is `relative`. */
export function Sparks({ count, colours, reach, size }: Props) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI + (i % 3) * 0.2;
    const distance = reach * (1 + ((i * 17) % 44) / 44);
    const style = {
      "--x": `${Math.round(Math.cos(angle) * distance)}px`,
      "--y": `${Math.round(Math.sin(angle) * distance)}px`,
      "--size": `${Math.round(size * (1 + ((i * 5) % 13) / 13))}px`,
      background: colours[i % colours.length],
      animationDelay: `${(i % 4) * 0.04}s`,
    } as React.CSSProperties;
    return <span key={i} aria-hidden className="flying-spark" style={style} />;
  });
}
