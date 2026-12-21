import { encode } from "uqr";

/**
 * A QR code drawn as SVG on the page (uqr builds the grid, nothing is sent anywhere). Always black on white, with a
 * white margin, also in dark mode: that is what phone cameras read best.
 */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { size, data } = encode(value, { border: 2 });
  // One path for all the black squares: lighter than hundreds of <rect>.
  const path = data.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="size-48 rounded-field bg-white" shapeRendering="crispEdges">
      <path d={path} fill="#000" />
    </svg>
  );
}
