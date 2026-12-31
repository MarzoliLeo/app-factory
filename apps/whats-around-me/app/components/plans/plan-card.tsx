import { useMessages } from "../../hooks/use-messages";
import { CheckIcon } from "../icons";

type Props = {
  name: string;
  price: string;
  /** Beside the price: "al mese". */
  per?: string;
  note: string;
  /** Before what it gives: "Tutto quello di Free, e in più:". */
  above?: string;
  gives: string[];
  /** Pro: the shining frame and the label on its top edge. On a phone it comes first. */
  golden?: boolean;
  /** The button, and what must be read about it. */
  children: React.ReactNode;
};

/** One plan on the plans page. */
export function PlanCard({ name, price, per, note, above, gives, golden = false, children }: Props) {
  return (
    <section className={`flex flex-col gap-5 rounded-card ${golden ? "p-6.5 gold-frame gold-glow gold-glint order-first lg:order-none" : "border-2 border-accent p-6"}`}>
      {golden && <BestDeal />}
      <header className="grid gap-1">
        <h2 className="text-lg font-bold">{name}</h2>
        <p className="flex items-baseline gap-2">
          <span className={`font-extrabold tracking-tight ${golden ? "text-4xl leading-9" : "text-3xl"}`}>{price}</span>
          {per && <span className="text-muted">{per}</span>}
        </p>
        <p className={`text-sm ${golden ? "font-semibold text-accent-soft-foreground" : "text-muted"}`}>{note}</p>
      </header>
      <div className="grid gap-2.5">
        {above && <p className="font-semibold">{above}</p>}
        <ul className="grid gap-2.5">
          {gives.map((line) => (
            <li key={line} className="flex gap-2.5">
              {golden ? (
                <span className="gold-check mt-0.5 grid size-5 shrink-0 place-items-center rounded-full">
                  <CheckIcon className="size-3.5" />
                </span>
              ) : (
                <CheckIcon className="mt-0.5 size-4.5 shrink-0 text-accent-soft-foreground" />
              )}
              {line}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-auto grid gap-2.5 text-center text-sm text-muted">{children}</div>
    </section>
  );
}

/** Stuck on the top edge of the card, half in and half out. */
function BestDeal() {
  const t = useMessages().plans.pro;
  return (
    <p className="gold-frame gold-brown gold-label absolute top-0 left-1/2 z-[4] flex h-8 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full pr-4 pl-3 text-sm leading-none font-bold whitespace-nowrap">
      <span aria-hidden="true" className="gold-star gold-star-twinkle size-4" />
      {t.bestDeal}
    </p>
  );
}
