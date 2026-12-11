import { useState } from "react";

import { useMessages } from "../../hooks/use-messages";
import type { SavedEvent } from "../../models/saved-event";
import { ChevronDownIcon, CloseIcon, SearchIcon } from "../icons";
import { SavedEventCard } from "./saved-event-card";

type Props = {
  saved: SavedEvent[];
  /** Today on the server, YYYY-MM-DD: an event is past when the day saved is before today. */
  today: string;
  /** The first day a reminder email can still go out (see models/reminder-day.ts). */
  firstSendDay: string;
};

/**
 * The Saved tab: a search field to find an event by name or place, the upcoming events by date,
 * and the past ones folded away at the bottom. Search runs in the browser: a person's list is small.
 */
export function SavedList({ saved, today, firstSendDay }: Props) {
  const t = useMessages();
  const [query, setQuery] = useState("");

  const found = saved.filter((item) => matches(item, query));
  const upcoming = found.filter((item) => item.day >= today);
  const past = found.filter((item) => item.day < today).reverse();

  return (
    <section aria-labelledby="saved-heading" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h1 id="saved-heading" className="animate-fade-in text-xl font-extrabold">
        {t.tabs.saved}
      </h1>

      {saved.length === 0 ? (
        <p className="animate-fade-in text-ink-muted">{t.savedTab.empty}</p>
      ) : (
        <>
          <label className="flex items-center gap-2 rounded-control border border-line-strong bg-surface px-3 shadow-sm transition-colors focus-within:border-accent">
            <SearchIcon className="size-5 shrink-0 text-ink-muted" />
            <span className="sr-only">{t.savedTab.search}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.savedTab.search}
              size={1}
              className="min-w-0 flex-1 bg-transparent py-2.5 text-base font-semibold placeholder:font-normal placeholder:text-ink-muted focus-visible:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t.clearSearch}
                className="animate-fade-in grid size-7 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-accent-soft hover:text-accent-ink"
              >
                <CloseIcon className="size-4" />
              </button>
            )}
          </label>

          {found.length === 0 && <p className="text-ink-muted">{t.savedTab.noMatch}</p>}
          {found.length > 0 && upcoming.length === 0 && <p className="text-ink-muted">{t.savedTab.noUpcoming}</p>}
          {upcoming.map((item, index) => (
            <SavedEventCard key={item.event.id} saved={item} today={today} firstSendDay={firstSendDay} index={index} />
          ))}

          {past.length > 0 && (
            <details className="group grid gap-3">
              <summary className="flex cursor-pointer items-center gap-1 py-2 text-sm font-bold text-ink-muted">
                {t.savedTab.past(past.length)}
                <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
              </summary>
              <div className="grid gap-3">
                {past.map((item, index) => (
                  <SavedEventCard key={item.event.id} saved={item} today={today} firstSendDay={firstSendDay} index={index} />
                ))}
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}

/** Name or place contains the text, ignoring case and accents ("citta" finds "Città"). */
function matches({ event }: SavedEvent, query: string): boolean {
  const wanted = plain(query.trim());
  if (!wanted) return true;
  return [event.title, event.venueName, event.address].some((text) => text && plain(text).includes(wanted));
}

function plain(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
