import { useEffect, useRef } from "react";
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
import { EventReviews } from "../../reviews/event-reviews";

type Props = {
  /** The event to show, or null when none is open. */
  event: EventListing | null;
  /** Whether the signed-in user saved it. */
  saved: boolean;
  onClose: () => void;
};

/** The photo a source gave with the event: the source wants it shown as it is, so it is not cut to fit. */
function sourcePhotoOf({ image, organiser }: EventListing) {
  return image && !image.illustrative && !organiser ? image : null;
}

/**
 * An event opened from the list or the map, in a HeroUI Modal: the whole screen on a phone, a window in the middle
 * on a computer. The picture on top, then title, text, facts and source, which scroll; Directions and the heart stay
 * at the bottom, always in reach. On a computer the picture gives up height first, so most events fit without scrolling.
 */
export function EventDetails({ event, saved, onClose }: Props) {
  // While the window closes there is no open event any more: the last one stays on screen until the animation ends.
  const last = useRef(event);
  if (event) last.current = event;
  const shown = last.current;

  return (
    <Modal.Backdrop isOpen={event !== null} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container placement="bottom" className="p-0 sm:w-full sm:p-8">
        <Modal.Dialog className="event-details h-full max-w-none gap-0 overflow-hidden rounded-none bg-background p-0 sm:my-auto sm:h-auto sm:max-w-xl sm:rounded-3xl">
          {shown &&
            (shown.ageGate ? <AgeGate event={shown} gate={shown.ageGate} onClose={onClose} /> : <Details key={shown.id} event={shown} saved={saved} onClose={onClose} />)}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** In a window too short for the whole event, down to a height where a picture still says something. */
const PICTURE_SHRINKS = "shrink-0 sm:min-h-44 sm:shrink";

const onPicture = "absolute top-[max(0.875rem,env(safe-area-inset-top))] z-10 size-11 min-w-11 bg-white/95 text-[#171412] hover:bg-white";

function Details({ event, saved, onClose }: { event: EventListing; saved: boolean; onClose: () => void }) {
  const t = useMessages();
  const report = useReportEngagement();
  useEffect(() => report(event.id, "opened"), [report, event.id]);
  // Several photos are shown whole, like the one of a source: each has its own shape.
  const photos = event.image && event.morePhotos ? [event.image, ...event.morePhotos] : null;
  const wholePhoto = photos ? null : sourcePhotoOf(event);
  const credit = event.organiser ? null : event.image?.credit;
  return (
    <>
      <Button isIconOnly variant="ghost" onPress={onClose} aria-label={t.backToEvents} className={`left-3.5 ${onPicture}`}>
        <ArrowLeftIcon className="size-5" />
      </Button>
      <ShareButton event={event} className={`right-3.5 ${onPicture}`} />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        {photos ? (
          <PhotoGallery photos={photos} className={PICTURE_SHRINKS} />
        ) : wholePhoto ? (
          <WholePhoto image={wholePhoto} className={PICTURE_SHRINKS} />
        ) : (
          <EventPhoto image={event.image} className={`h-[min(38dvh,21rem)] w-full ${PICTURE_SHRINKS}`} noteAt="right-3.5 bottom-10" fullNote />
        )}
        <div className={`relative grid shrink-0 gap-4 bg-background px-4 pt-5 pb-5 sm:px-6 ${photos || wholePhoto ? "" : "-mt-7 rounded-t-3xl"}`}>
          <div className="flex items-center gap-3.5">
            {event.ongoing ? <DateSign day={event.lastDay} until /> : <DateSign day={event.nextDay} />}
            <div className="grid min-w-0 gap-0.5">
              <span className="text-[0.9375rem] font-semibold text-accent-soft-foreground">{eventKind(event, t)}</span>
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
          {credit && !event.image?.illustrative && <PhotoCredit credit={credit} />}
          {event.organiser ? <OrganiserLine organiser={event.organiser} /> : <SourceLine event={event} />}
          <EventReviews event={event} />
        </div>
      </div>

      <div className="flex gap-2.5 border-t border-separator px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
        <EventActions event={event} className="flex-1" />
        <SaveButton event={event} day={event.nextDay} saved={saved} />
      </div>
    </>
  );
}
