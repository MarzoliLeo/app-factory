import { useState } from "react";

import { useMessages } from "../../hooks/use-messages";
import type { SavedEvent } from "../../models/saved-event";
import { SearchField } from "@heroui/react";

import { ChevronDownIcon } from "../icons";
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
      <h1 id="saved-heading" className="animate-fade-in text-2xl font-extrabold tracking-tight">
        {t.tabs.saved}
      </h1>

      {saved.length === 0 ? (
        <p className="animate-fade-in text-muted">{t.savedTab.empty}</p>
      ) : (
        <>
          <SearchField value={query} onChange={setQuery} aria-label={t.savedTab.search} fullWidth>
            <SearchField.Group className="shadow-surface">
              <SearchField.SearchIcon />
              <SearchField.Input placeholder={t.savedTab.search} className="text-base" />
              <SearchField.ClearButton aria-label={t.clearSearch} />
            </SearchField.Group>
          </SearchField>

          {found.length === 0 && <p className="text-muted">{t.savedTab.noMatch}</p>}
          {found.length > 0 && upcoming.length === 0 && <p className="text-muted">{t.savedTab.noUpcoming}</p>}
          {upcoming.map((item, index) => (
            <SavedEventCard key={item.event.id} saved={item} today={today} firstSendDay={firstSendDay} index={index} />
          ))}

          {past.length > 0 && (
            <details className="group grid gap-3">
              <summary className="flex cursor-pointer items-center gap-1 py-2 text-sm font-semibold text-muted transition-colors hover:text-foreground">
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
