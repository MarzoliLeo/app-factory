import { useEffect } from "react";
import { Button, Modal, Spinner } from "@heroui/react";
import { useFetcher } from "react-router";

import { MAX_AUTHOR_NAME, MAX_REVIEW_TEXT, type EventReview } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";
import type { ReviewAnswer } from "../../pages/event-reviews";
import { TextAreaField } from "../forms/text-area-field";
import { TextField } from "../forms/text-field";
import { StarsField } from "./stars-field";

type Props = {
  event: { id: string; title: string };
  /** Theirs, to change it. */
  mine: EventReview | null;
  usualName: string | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

/** The review, in a window of its own: from the open event, and from a past event in Saved. */
export function ReviewWindow({ isOpen, onOpenChange, ...form }: Props) {
  const t = useMessages();
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container placement="center" className="p-4">
        <Modal.Dialog className="grid max-h-[calc(100dvh-2rem)] w-full max-w-md gap-4 overflow-y-auto rounded-card p-4">
          <div className="grid gap-0.5 pr-10">
            <Modal.Heading className="text-lg font-bold tracking-tight">{t.reviews.form.title}</Modal.Heading>
            <p className="line-clamp-2 text-sm leading-snug text-muted">{form.event.title}</p>
          </div>
          <Modal.CloseTrigger aria-label={t.close} />
          <ReviewForm {...form} onSent={() => onOpenChange(false)} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function ReviewForm({ event, mine, usualName, onSent }: Omit<Props, "isOpen" | "onOpenChange"> & { onSent: () => void }) {
  const t = useMessages().reviews;
  const fetcher = useFetcher<ReviewAnswer>();
  const answer = fetcher.data;
  const sending = fetcher.state !== "idle";
  const sent = answer?.done === true && !sending;
  useEffect(() => {
    if (sent) onSent();
  }, [sent]);
  const errorOf = (field: "stars" | "text" | "authorName") => (answer?.done === false && answer.errors?.includes(field) ? t.errors[field] : null);

  return (
    <fetcher.Form method="post" action="/event-reviews" noValidate className="grid gap-4">
      <input type="hidden" name="intent" value="write" />
      <input type="hidden" name="event" value={event.id} />
      <StarsField defaultValue={mine?.stars ?? null} error={errorOf("stars")} />
      <TextAreaField name="text" label={t.form.text} hint={t.form.textHint} rows={4} maxLength={MAX_REVIEW_TEXT} defaultValue={mine?.text ?? ""} error={errorOf("text")} />
      <TextField name="authorName" label={t.form.name} hint={t.form.nameHint} required autoComplete="given-name" maxLength={MAX_AUTHOR_NAME} defaultValue={mine?.authorName ?? usualName ?? ""} error={errorOf("authorName")} />
      {answer?.done === false && answer.refusal && (
        <p role="alert" className="text-sm text-danger">
          {t.refusals[answer.refusal]}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth isPending={sending}>
        {sending && <Spinner color="current" size="sm" />}
        {t.form.send}
      </Button>
    </fetcher.Form>
  );
}
