import { useEffect, useState } from "react";
import { SearchField } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { useWideScreen } from "../../hooks/use-wide-screen";
import type { EventImage } from "../../models/event";
import { matchesWords } from "../../models/search-text";
import type { ReviewedSubmission } from "../../services/submissions/submission-repository";
import { ReviewCard } from "./review-card";
import { ReviewColumn } from "./review-column";

type List = "waiting" | "online";
type Choice = { list: List; id: string } | null;

type Props = {
  waiting: ReviewedSubmission[];
  online: ReviewedSubmission[];
  covers: Record<string, EventImage>;
  /** The event whose refusal was sent without a reason. */
  reasonMissing: string | null;
  /** The last answer recorded, null for none: that event is done with, so the next one comes up. */
  answered: object | null;
};

/**
 * The reviewer's desk. On a computer: the events to approve on the left, those online on the right, the chosen one between
 * them. On a phone: two sections that open, and each event under its own line. One search for both.
 */
export function ReviewDesk({ waiting, online, covers, reasonMissing, answered }: Props) {
  const messages = useMessages();
  const t = messages.organiser.review;
  const wide = useWideScreen();
  const [query, setQuery] = useState("");
  const [choice, setChoice] = useState<Choice>(null);
  const [open, setOpen] = useState<Record<List, boolean>>({ waiting: true, online: false });
  useEffect(() => {
    if (answered) setChoice(null);
  }, [answered]);

  const searching = query.trim() !== "";
  const lists = { waiting: waiting.filter((one) => matches(one, query)), online: online.filter((one) => matches(one, query)) };
  const first = lists.waiting[0];
  // On a computer there is always something to look at: the first in the queue.
  const shown = choice ?? (wide && first ? { list: "waiting" as const, id: first.id } : null);
  const chosen = shown && lists[shown.list].find(({ id }) => id === shown.id);

  const card = (submission: ReviewedSubmission, list: List) => (
    // A new version is a new card: nothing typed for the old one stays.
    <ReviewCard key={`${list}:${submission.id}:${submission.submittedAt.getTime()}`} submission={submission} cover={covers[submission.id] ?? null} list={list} reasonMissing={reasonMissing === submission.id} />
  );
  const column = (list: List) => ({
    submissions: lists[list],
    chosen: shown?.list === list ? shown.id : null,
    onChoose: (id: string | null) => setChoice(id === null ? null : { list, id }),
    open: open[list] || searching,
    onToggle: () => setOpen({ ...open, [list]: !open[list] }),
    renderOpen: wide ? undefined : (submission: ReviewedSubmission) => card(submission, list),
  });

  return (
    <div className="grid gap-4 md:gap-6">
      <SearchField value={query} onChange={setQuery} aria-label={t.search} fullWidth>
        <SearchField.Group className="h-13 shadow-none md:max-w-md">
          <SearchField.SearchIcon />
          <SearchField.Input placeholder={t.search} className="text-base" />
          <SearchField.ClearButton aria-label={messages.clearSearch} />
        </SearchField.Group>
      </SearchField>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 md:grid-cols-[15rem_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-8 md:gap-y-6 lg:grid-cols-[16rem_minmax(0,1fr)_16rem]">
        <ReviewColumn title={t.waitingTitle(lists.waiting.length)} empty={searching ? t.noMatch : t.empty} markChanges className="md:col-start-1 md:row-start-1" {...column("waiting")} />
        {/* The tab order follows the screen: queue, event, online. */}
        <div className="min-w-0 max-md:hidden md:col-start-2 md:row-span-2 md:row-start-1">{wide && (chosen && shown ? card(chosen, shown.list) : <p className="py-3 text-muted">{t.choose}</p>)}</div>
        <ReviewColumn title={t.onlineTitle(lists.online.length)} empty={searching ? t.noMatch : t.onlineEmpty} className="md:col-start-1 lg:col-start-3 lg:row-start-1" {...column("online")} />
      </div>
    </div>
  );
}

/** By title, place, who organises it and the account that sent it. */
function matches({ details, email }: ReviewedSubmission, query: string): boolean {
  return matchesWords(query, [details.title, details.venueName, details.address, details.organiserName, email]);
}
