import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@heroui/react";
import { Link, useFetcher, useLocation } from "react-router";

import { positiveFirst, type EventReviews as Reviews } from "../../models/event-review";
import { useMessages, useSignedIn } from "../../hooks/use-messages";
import { InfoTip } from "../info-tip";
import { ChoiceChip } from "../ui/choice-chip";
import { ReviewItem } from "./review-item";
import { ReviewSummary } from "./review-summary";
import { ReviewWindow } from "./review-window";

/** Shown before "Read them all": three positive ones, when there are. */
const FIRST_SHOWN = 3;

/**
 * The reviews at the end of an open event, asked for when it opens. An event that has not started and that nobody has
 * reviewed says nothing about them: there is nothing to read nor to do.
 */
export function EventReviews({ event }: { event: { id: string; title: string } }) {
  const fetcher = useFetcher<Reviews>();
  const { load } = fetcher;
  useEffect(() => void load(`/event-reviews?event=${encodeURIComponent(event.id)}`), [load, event.id]);
  if (!fetcher.data || (fetcher.data.summary.count === 0 && !fetcher.data.open)) return null;
  return <Loaded event={event} {...fetcher.data} />;
}

function Loaded({ event, summary, reviews, mine, open, usualName }: Reviews & { event: { id: string; title: string } }) {
  const t = useMessages().reviews;
  const [latestFirst, setLatestFirst] = useState(false);
  const [all, setAll] = useState(false);
  const ordered = latestFirst ? reviews : positiveFirst(reviews);
  const shown = all ? ordered : ordered.slice(0, FIRST_SHOWN);

  return (
    <section aria-labelledby="reviews-heading" className="animate-fade-in grid gap-3 border-t border-separator pt-4">
      <h3 id="reviews-heading" className="flex items-center gap-1 text-lg font-bold tracking-tight">
        {t.title}
        <InfoTip label={t.howLabel}>{t.how}</InfoTip>
      </h3>
      {summary.count === 0 ? <p className="text-[0.9375rem] leading-snug text-muted">{t.none}</p> : <ReviewSummary summary={summary} />}
      {(open || mine) && <OwnReview event={event} mine={mine} usualName={usualName} canWrite={open} />}
      {reviews.length > FIRST_SHOWN && (
        <div role="group" aria-label={t.order} className="flex gap-2 pt-1">
          <ChoiceChip isSelected={!latestFirst} onChange={() => setLatestFirst(false)}>
            {t.positiveFirst}
          </ChoiceChip>
          <ChoiceChip isSelected={latestFirst} onChange={() => setLatestFirst(true)}>
            {t.latestFirst}
          </ChoiceChip>
        </div>
      )}
      {shown.length > 0 && (
        <div className="-my-1 divide-y divide-separator">
          {shown.map((review) => (
            <ReviewItem key={review.id} review={review} />
          ))}
        </div>
      )}
      {shown.length < ordered.length && (
        <Button variant="secondary" fullWidth onPress={() => setAll(true)}>
          {t.showAll(ordered.length)}
        </Button>
      )}
    </section>
  );
}

/** "Write a review", or the one already written with what can be done with it. */
function OwnReview({ event, mine, usualName, canWrite }: Pick<Reviews, "mine" | "usualName"> & { event: { id: string; title: string }; canWrite: boolean }) {
  const t = useMessages().reviews;
  const signedIn = useSignedIn();
  const location = useLocation();
  const remover = useFetcher();
  const [writing, setWriting] = useState(false);

  if (!signedIn) {
    return (
      <Link to={`/sign-in?redirectTo=${encodeURIComponent(location.pathname + location.search)}`} className={buttonVariants({ variant: "secondary", fullWidth: true })}>
        {t.write}
      </Link>
    );
  }
  return (
    <>
      {mine ? (
        <div className="rounded-card bg-surface-secondary px-4">
          <ReviewItem
            review={mine}
            actions={
              <span className="flex shrink-0">
                {canWrite && (
                  <Button size="sm" variant="ghost" onPress={() => setWriting(true)}>
                    {t.edit}
                  </Button>
                )}
                <Button size="sm" variant="ghost" isPending={remover.state !== "idle"} onPress={() => remover.submit({ intent: "delete", id: mine.id }, { method: "post", action: "/event-reviews" })}>
                  {t.remove}
                </Button>
              </span>
            }
          />
        </div>
      ) : (
        <Button variant="secondary" fullWidth onPress={() => setWriting(true)} aria-haspopup="dialog">
          {t.write}
        </Button>
      )}
      <ReviewWindow event={event} mine={mine} usualName={usualName} isOpen={writing} onOpenChange={setWriting} />
    </>
  );
}
