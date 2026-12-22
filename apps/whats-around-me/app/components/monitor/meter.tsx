/** A share as a bar: its number is always written beside it by who uses it. */
export function Meter({ share }: { share: number }) {
  return (
    <span aria-hidden className="block h-2 overflow-hidden rounded-full bg-border">
      <span className="block h-full origin-left animate-grow rounded-full bg-accent" style={{ width: `${share * 100}%` }} />
    </span>
  );
}

export const percent = (share: number) => `${Math.round(share * 100)}%`;
