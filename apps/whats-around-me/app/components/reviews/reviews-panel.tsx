import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@heroui/react";
import { Link, useLocation } from "react-router";

import type { EventReviews } from "../../models/event-review";
import type { EventImage } from "../../models/event";
import { useMessages, useSignedIn } from "../../hooks/use-messages";
import { ArrowLeftIcon } from "../icons";
import { InfoTip } from "../info-tip";
import { OwnReview } from "./own-review";
import { ReviewList } from "./review-list";
import { ReviewSummary } from "./review-summary";
import { ReviewWindow } from "./review-window";
import { Stars } from "./stars";

type Props = {
  event: { id: string; title: string; image: EventImage | null };
  reviews: EventReviews;
  isOpen: boolean;
  onClose: () => void;
};

/**
 * The reviews, which slide over the open event and fill its window: three or three hundred, the window keeps its size.
 * "Write a review" stays at the bottom, always in reach.
 */
export function ReviewsPanel({ event, reviews: { summary, reviews, mine, refusal, usualName }, isOpen, onClose }: Props) {
  const t = useMessages().reviews;
  const [writing, setWriting] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  // Written the first time it opens, and then kept: it is still there while the panel slides away.
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    setOpened(true);
    back.current?.focus({ preventScroll: true });
  }, [isOpen]);

  // Escape closes the reviews, not the event under them. The window to write one has its own.
  function closeOnEscape(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape" || !event.currentTarget.contains(event.target as Node)) return;
    event.stopPropagation();
    onClose();
  }

  return (
    <section aria-labelledby="reviews-heading" data-open={isOpen} inert={!isOpen} onKeyDown={closeOnEscape} className="reviews-panel absolute inset-0 z-20 flex flex-col bg-background">
      <header className="flex items-center gap-3 border-b border-separator px-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3">
        <Button ref={back} isIconOnly variant="secondary" onPress={onClose} aria-label={t.backToEvent} className="size-11 min-w-11">
          <ArrowLeftIcon className="size-5" />
        </Button>
        <div className="grid min-w-0">
          <h3 id="reviews-heading" className="flex items-center gap-1 text-lg leading-tight font-bold tracking-tight">
            {t.title}
            <InfoTip label={t.howLabel}>{t.how}</InfoTip>
          </h3>
          <p className="truncate text-sm text-muted">{event.title}</p>
        </div>
      </header>
      {opened && (
        <>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-5 [scrollbar-width:none] sm:px-6">
            {summary.count === 0 ? <NoReviews text={refusal ? t.refusals[refusal] : t.none} /> : <ReviewSummary summary={summary} />}
            {mine && <OwnReview review={mine} onEdit={refusal ? null : () => setWriting(true)} />}
            {reviews.length > 0 && <ReviewList reviews={reviews} />}
          </div>
          {!mine && (
            <footer className="relative px-4 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-10 before:bg-linear-to-t before:from-background before:to-transparent pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
              {refusal === null ? <WriteButton onPress={() => setWriting(true)} /> : summary.count > 0 && <p className="text-center text-sm text-muted">{t.refusals[refusal]}</p>}
            </footer>
          )}
        </>
      )}
      <ReviewWindow event={event} mine={mine} usualName={usualName} isOpen={writing} onOpenChange={setWriting} />
    </section>
  );
}

function NoReviews({ text }: { text: string }) {
  const t = useMessages().reviews;
  return (
    <div className="m-auto grid max-w-72 justify-items-center gap-3 text-center">
      <span aria-hidden>
        <Stars value={0} className="size-9" />
      </span>
      <p className="text-xl font-extrabold tracking-tight">{t.noneYet}</p>
      <p className="text-[0.9375rem] leading-snug text-balance text-muted">{text}</p>
    </div>
  );
}

/** Who has no account signs in first, and comes back to this event. */
function WriteButton({ onPress }: { onPress: () => void }) {
  const t = useMessages().reviews;
  const signedIn = useSignedIn();
  const location = useLocation();
  if (signedIn) {
    return (
      <Button size="lg" fullWidth onPress={onPress} aria-haspopup="dialog">
        {t.write}
      </Button>
    );
  }
  return (
    <Link to={`/sign-in?redirectTo=${encodeURIComponent(location.pathname + location.search)}`} className={buttonVariants({ size: "lg", fullWidth: true })}>
      {t.write}
    </Link>
  );
}
