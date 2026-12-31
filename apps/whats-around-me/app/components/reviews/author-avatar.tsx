import type { Nickname } from "../../i18n/nicknames";

/** Colours of the paper images, dark enough for white letters. */
const COLOURS = ["#7a4421", "#2f5d62", "#a3452f", "#3c4f76", "#54663c", "#86590f"];

/** The initials of the nickname on a colour, always the same for the same person. */
export function AuthorAvatar({ author, initials, className = "size-10 text-sm" }: { author: number; initials: Nickname["initials"]; className?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full font-bold tracking-wide text-white ${className}`} style={{ backgroundColor: COLOURS[author % COLOURS.length] }}>
      {initials}
    </span>
  );
}
