import { useMessages } from "../../hooks/use-messages";

/** "In evidenza", with its star: where there is room for words (the open event, the organiser's own events). */
export function FeaturedLabel() {
  const t = useMessages().plans.featured;
  return (
    <span className="gold-frame gold-surface inline-flex h-6 items-center gap-1 rounded-full pr-2.5 pl-1.5 text-xs leading-none font-bold">
      <span aria-hidden="true" className="gold-star size-3.5" />
      {t.label}
    </span>
  );
}

/** On the map: the star on the shoulder of the pin. */
export function PinStar({ side }: { side: "left" | "right" }) {
  return (
    <span aria-hidden="true" className={`absolute -top-2 z-[3] ${side === "left" ? "-left-2.5" : "-right-2.5"}`}>
      <span className="gold-frame gold-surface grid size-7 place-items-center rounded-full shadow-md">
        <span className="gold-star gold-star-twinkle size-4.5" />
      </span>
    </span>
  );
}

/** On the cards: only the star, as large as the heart and level with it on the other corner of the picture. */
export function FeaturedStar() {
  const t = useMessages().plans.featured;
  return (
    <span role="img" aria-label={t.label} className="absolute top-1 left-1 z-10 grid size-11 place-items-center">
      <span className="gold-frame gold-surface grid size-8.5 place-items-center rounded-full">
        <span className="gold-star gold-star-twinkle size-5" />
      </span>
    </span>
  );
}
