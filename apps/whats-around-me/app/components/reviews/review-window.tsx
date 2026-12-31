import { useState } from "react";
import { Button, Modal, Spinner } from "@heroui/react";
import { useFetcher } from "react-router";

import { MAX_REVIEW_TEXT, STARS, type EventReview, type ReviewField, type Stars } from "../../models/event-review";
import type { EventImage } from "../../models/event";
import { useMessages } from "../../hooks/use-messages";
import type { ReviewAnswer } from "../../pages/event-reviews";
import { EventPhoto } from "../events/event-card/event-photo";
import { TextAreaField } from "../forms/text-area-field";
import { AuthorAvatar } from "./author-avatar";
import { ReviewPhotosField } from "./review-photos-field";
import { ReviewStar } from "./review-star";
import { StarsField } from "./stars-field";

export interface ReviewedEvent {
  id: string;
  title: string;
  image: EventImage | null;
  adultsOnly?: boolean;
}

type Props = {
  event: ReviewedEvent;
  /** Theirs, to change it. */
  mine: EventReview | null;
  /** See authorNumber; null when signed out. */
  author: number | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

/** The review, in a window of its own: from the open event, and from a past event in Saved. */
export function ReviewWindow({ isOpen, onOpenChange, ...form }: Props) {
  const t = useMessages();
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container placement="center" className="p-4">
        <Modal.Dialog className="grid max-h-[calc(100dvh-2rem)] w-full max-w-md grid-cols-[minmax(0,1fr)] gap-4 overflow-x-hidden overflow-y-auto rounded-3xl p-5">
          <div className="flex items-center gap-3 pr-10">
            <EventPhoto image={form.event.image} className="size-13 shrink-0 rounded-field" />
            <div className="grid min-w-0">
              <span className="text-sm text-muted">{t.reviews.form.yours}</span>
              <p className="truncate font-bold">{form.event.title}</p>
            </div>
          </div>
          <Modal.CloseTrigger aria-label={t.close} />
          <ReviewForm {...form} onDone={() => onOpenChange(false)} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function ReviewForm({ event, mine, author, onDone }: Omit<Props, "isOpen" | "onOpenChange"> & { onDone: () => void }) {
  const t = useMessages().reviews;
  const fetcher = useFetcher<ReviewAnswer>();
  const [stars, setStars] = useState<Stars | null>(mine?.stars ?? null);
  const answer = fetcher.data;
  const sending = fetcher.state !== "idle";
  const sent = answer?.done === true && !sending;
  const errorOf = (field: ReviewField) => (answer?.done === false && answer.errors?.includes(field) ? t.errors[field] : null);

  return (
    <div className="relative">
      {/* Once sent the form stays, unseen: the window keeps its size under the thanks. */}
      <fetcher.Form method="post" action="/event-reviews" encType="multipart/form-data" noValidate inert={sent} className={`grid gap-4 ${sent ? "invisible" : ""}`}>
        <input type="hidden" name="intent" value="write" />
        <input type="hidden" name="event" value={event.id} />
        <div className="grid gap-1">
          <Modal.Heading className="text-center text-2xl font-extrabold tracking-tight">{t.form.title}</Modal.Heading>
          <StarsField value={stars} onChange={setStars} error={errorOf("stars")} />
        </div>
        <TextAreaField name="text" label={questionFor(stars, t.form.questions)} rows={4} fixedSize maxLength={MAX_REVIEW_TEXT} defaultValue={mine?.text ?? ""} error={errorOf("text")} />
        {!event.adultsOnly && <ReviewPhotosField sent={mine?.photos ?? []} error={errorOf("photos")} />}
        {answer?.done === false && answer.refusal && (
          <p role="alert" className="text-sm text-danger">
            {t.refusals[answer.refusal]}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth isPending={sending} isDisabled={stars === null}>
          {sending && <Spinner color="current" size="sm" />}
          {t.form.send}
        </Button>
        {author !== null && <Signature author={author} />}
      </fetcher.Form>
      {sent && stars && <Thanks stars={stars} onDone={onDone} />}
    </div>
  );
}

/** How the others will see who wrote it. */
function Signature({ author }: { author: number }) {
  const t = useMessages().reviews;
  const { name, initials } = t.nickname(author);
  return (
    <p className="-mt-1 flex items-center justify-center gap-2 text-sm text-muted">
      <AuthorAvatar author={author} initials={initials} className="size-7 text-[0.6875rem]" />
      {t.form.signedAs(name)}
    </p>
  );
}

/** What to tell depends on how it went. */
function questionFor(stars: Stars | null, questions: Record<"any" | "liked" | "better" | "wrong", string>): string {
  if (stars === null) return questions.any;
  if (stars >= 4) return questions.liked;
  return stars === 3 ? questions.better : questions.wrong;
}

function Thanks({ stars, onDone }: { stars: Stars; onDone: () => void }) {
  const t = useMessages().reviews.form;
  return (
    <div role="status" className="absolute inset-0 grid place-content-center justify-items-center gap-3 text-center">
      <span aria-hidden className="flex gap-1.5">
        {[...STARS].reverse().map((star) => (
          <span key={star} className="star-jump" style={{ animationDelay: `${star * 0.09}s` }}>
            <ReviewStar lit={star <= stars} className="size-9" />
          </span>
        ))}
      </span>
      <p className="text-2xl font-extrabold tracking-tight">{t.thanks}</p>
      <p className="text-muted">{t.thanksText}</p>
      <Button autoFocus variant="secondary" onPress={onDone} className="mt-2">
        {t.done}
      </Button>
    </div>
  );
}
