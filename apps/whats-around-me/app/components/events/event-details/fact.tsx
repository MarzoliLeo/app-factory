type Props = {
  icon: React.ReactNode;
  /** A second, quieter line. */
  note?: React.ReactNode;
  children: React.ReactNode;
};

/** One row of an open event's facts: an icon, the fact in bold and, optionally, a quieter line under it. */
export function Fact({ icon, note, children }: Props) {
  return (
    <li className="flex items-center gap-3.5 py-2.5 leading-snug">
      <span className="text-xl text-accent-soft-foreground">{icon}</span>
      <span className="grid min-w-0">
        <span className="font-bold first-letter:uppercase">{children}</span>
        {note && <span className="text-sm text-muted first-letter:uppercase">{note}</span>}
      </span>
    </li>
  );
}
