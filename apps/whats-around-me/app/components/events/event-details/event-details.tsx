import { useEffect, useRef, useState } from "react";
import { Button, Modal } from "@heroui/react";

import type { EventListing } from "../../../models/event-listing";
import { useMessages } from "../../../hooks/use-messages";
import { eventKind } from "../../../i18n/event-kind";
import { useReportEngagement } from "../../../hooks/use-report-engagement";
import { ArrowLeftIcon } from "../../icons";
import { AgeGate } from "../age-gate/age-gate";
import { FeaturedLabel } from "../../plans/featured-label";
import { SaveButton } from "../../saved/save-button";
import { DateSign } from "../event-card/date-sign";
import { EventActions } from "../event-card/event-actions";
import { EventPhoto } from "../event-card/event-photo";
import { EventFacts } from "./event-facts";
import { ExpandableText } from "./expandable-text";
import { OrganiserLine } from "./organiser-line";
import { PhotoCredit } from "./photo-credit";
import { ShareButton } from "./share-button";
import { SourceLine } from "./source-line";
import { PhotoGallery } from "./photo-gallery";
import { WholePhoto } from "./whole-photo";
import { useEventReviews } from "../../../hooks/use-event-reviews";
import { RatingButton } from "../../reviews/rating-button";
import { ReviewsPanel } from "../../reviews/reviews-panel";

type Props = {
  /** The event to show, or null when none is open. */
  event: EventListing | null;
  /** Whether the signed-in user saved it. */
  saved: boolean;
  onClose: () => void;
};

/**
 * An event opened from the list or the map, in a HeroUI Modal: the whole screen on a phone, a window in the middle
 * on a computer. The picture on top, then title, text, facts and source, which scroll; Directions and the heart stay
 * at the bottom, always in reach. The window and the picture have one size, the same for every event. The stars beside
 * the title open the reviews in the same window.
 */
export function EventDetails({ event, saved, onClose }: Props) {
  // While the window closes there is no open event any more: the last one stays on screen until the animation ends.
  const last = useRef(event);
  if (event) last.current = event;
  const shown = last.current;

  return (
    <Modal.Backdrop isOpen={event !== null} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container placement="bottom" className="p-0 sm:w-full sm:p-8">
        <Modal.Dialog
          className={`event-details h-full max-w-none gap-0 overflow-hidden rounded-none bg-background p-0 sm:my-auto sm:max-w-xl sm:rounded-3xl ${shown?.ageGate ? "sm:h-auto" : "sm:h-[min(52rem,calc(100dvh-4rem))]"}`}
        >
          {shown &&
            (shown.ageGate ? <AgeGate event={shown} gate={shown.ageGate} onClose={onClose} /> : <Details key={shown.id} event={shown} saved={saved} onClose={onClose} />)}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

const PICTURE = "h-[min(34dvh,17rem)] w-full shrink-0 sm:h-56";
/** Above the rounded corner of the text, which covers the last strip of the picture. */
const PICTURE_CORNER = "right-3.5 bottom-10";

const onPicture = "absolute top-[max(0.875rem,env(safe-area-inset-top))] z-10 size-11 min-w-11 bg-white/95 text-[#171412] hover:bg-white";

function Details({ event, saved, onClose }: { event: EventListing; saved: boolean; onClose: () => void }) {
  const t = useMessages();
  const report = useReportEngagement();
  useEffect(() => report(event.id, "opened"), [report, event.id]);
  const reviews = useEventReviews(event.id);
  const [reading, setReading] = useState(false);
  const rating = useRef<HTMLButtonElement>(null);
  const photos = event.image && event.morePhotos ? [event.image, ...event.morePhotos] : null;
  const realPhoto = event.image && !event.image.illustrative ? event.image : null;
  const credit = event.organiser ? null : realPhoto?.credit;
  function closeReviews() {
    setReading(false);
    // On the next frame: until then the event is still out of reach of the keyboard.
    requestAnimationFrame(() => rating.current?.focus({ preventScroll: true }));
  }
  return (
    <>
      <div className="contents" inert={reading}>
        <Button isIconOnly variant="ghost" onPress={onClose} aria-label={t.backToEvents} className={`left-3.5 ${onPicture}`}>
          <ArrowLeftIcon className="size-5" />
        </Button>
        <ShareButton event={event} className={`right-3.5 ${onPicture}`} />

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-width:none]">
          <div className="relative shrink-0">
            {photos ? (
              <PhotoGallery photos={photos} className={PICTURE} />
            ) : realPhoto ? (
              <WholePhoto image={realPhoto} className={PICTURE} />
            ) : (
              <EventPhoto image={event.image} className={PICTURE} noteAt={PICTURE_CORNER} fullNote />
            )}
            {credit && <PhotoCredit credit={credit} className={PICTURE_CORNER} />}
          </div>
          <div className="relative -mt-7 grid shrink-0 gap-4 rounded-t-3xl bg-background px-4 pt-5 pb-8 sm:px-6">
            <div className="flex items-center gap-3.5">
              {event.ongoing ? <DateSign day={event.lastDay} until /> : <DateSign day={event.nextDay} />}
              <div className="grid min-w-0 flex-1 gap-0.5">
                <div className="flex min-h-6 items-center justify-between gap-2">
                  <span className="truncate text-[0.9375rem] font-semibold text-accent-soft-foreground">{eventKind(event, t)}</span>
                  {reviews && <RatingButton ref={rating} summary={reviews.summary} onPress={() => setReading(true)} />}
                </div>
                <Modal.Heading className="text-[1.4375rem] leading-tight font-extrabold tracking-tight text-balance">{event.title}</Modal.Heading>
              </div>
            </div>
            {event.featured && (
              <p className="flex">
                <FeaturedLabel />
              </p>
            )}
            {event.description && <ExpandableText text={event.description} />}
            <EventFacts event={event} />
            {event.organiser?.poster && event.image && !photos && (
              <img src={event.image.url} alt={t.organiser.posterAlt(event.title)} width={event.image.width ?? undefined} height={event.image.height ?? undefined} loading="lazy" className="h-auto w-full rounded-card bg-border" />
            )}
            {event.organiser ? <OrganiserLine organiser={event.organiser} /> : <SourceLine event={event} />}
          </div>
        </div>

        {/* What goes on under it fades out: the sign that there is more to read. */}
        <div className="relative flex gap-2.5 px-4 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-10 before:bg-linear-to-t before:from-background before:to-transparent pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
          <EventActions event={event} className="flex-1" />
          <SaveButton event={event} day={event.nextDay} saved={saved} />
        </div>
      </div>
      {reviews && <ReviewsPanel event={event} reviews={reviews} isOpen={reading} onClose={closeReviews} />}
    </>
  );
}
