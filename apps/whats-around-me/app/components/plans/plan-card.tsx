import { CheckIcon } from "../icons";

type Props = {
  name: string;
  price: string;
  /** Beside the price: "al mese". */
  per?: string;
  note: string;
  gives: string[];
  /** Pro: with the shining frame. */
  golden?: boolean;
  /** The button, and what must be read before pressing it. */
  children: React.ReactNode;
};

/** One plan on the plans page. */
export function PlanCard({ name, price, per, note, gives, golden = false, children }: Props) {
  return (
    <section className={`flex flex-col gap-5 rounded-card p-6 ${golden ? "gold-frame gold-glow gold-glint" : "border border-border"}`}>
      <header className="grid gap-1">
        <h2 className="text-lg font-bold">{name}</h2>
        <p className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold tracking-tight">{price}</span>
          {per && <span className="text-muted">{per}</span>}
        </p>
        <p className="text-sm text-muted">{note}</p>
      </header>
      <ul className="grid gap-2.5">
        {gives.map((line) => (
          <li key={line} className="flex gap-2.5">
            <CheckIcon className="mt-0.5 size-4.5 shrink-0 text-accent-soft-foreground" />
            {line}
          </li>
        ))}
      </ul>
      <div className="mt-auto grid gap-2.5 text-center text-sm text-muted">{children}</div>
    </section>
  );
}
