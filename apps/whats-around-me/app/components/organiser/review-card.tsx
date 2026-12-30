import { useState } from "react";
import { Button } from "@heroui/react";
import { Form } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import { pictureUrl } from "../../models/event-submission";
import type { ReviewedSubmission } from "../../services/submissions/submission-repository";
import { CheckField } from "../forms/check-field";
import { TextAreaField } from "../forms/text-area-field";
import { ExternalIcon } from "../icons";
import { SubmissionSummary } from "./submission-summary";

type Props = {
  submission: ReviewedSubmission;
  /** "waiting": approve or send back; "online": take offline. */
  list: "waiting" | "online";
  /** The reviewer pressed a button without writing the reason. */
  reasonMissing: boolean;
};

/** An event as its author sent it, whole, with the reviewer's buttons. */
export function ReviewCard({ submission, list, reasonMissing }: Props) {
  const messages = useMessages();
  const t = messages.organiser;
  const [askReason, setAskReason] = useState(false);
  const { id, details, pictures, email, publishedAt, submittedAt } = submission;
  const refusal = list === "waiting" ? "reject" : "takeOffline";
  return (
    <article className="grid gap-4 py-6 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6">
      {pictures.length > 0 && (
        <div className="grid content-start gap-2">
          {pictures.map((picture) => (
            <a key={picture.key} href={pictureUrl(picture)} target="_blank" rel="noopener noreferrer">
              <img src={pictureUrl(picture)} alt={t.posterAlt(details.title)} width={picture.width} height={picture.height} className="h-auto max-h-96 w-full rounded-card bg-default object-contain" />
            </a>
          ))}
        </div>
      )}
      <div className="grid min-w-0 content-start gap-3 md:col-start-2">
        {list === "waiting" && publishedAt && <p className="text-sm font-semibold text-accent-soft-foreground">{t.review.changeOfOnline}</p>}
        <h3 className="text-lg leading-snug font-bold tracking-tight">{details.title}</h3>
        <SubmissionSummary details={details} />
        {details.admission && <p className="text-sm">{[messages.admission[details.admission.kind], details.admission.prices].filter(Boolean).join(": ")}</p>}
        {details.description && <p className="text-sm whitespace-pre-line">{details.description}</p>}
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <OutsideLink href={`https://www.google.com/maps/search/?api=1&query=${details.latitude},${details.longitude}`}>{t.checkMap}</OutsideLink>
          {details.link && <OutsideLink href={details.link}>{new URL(details.link).hostname}</OutsideLink>}
        </p>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm break-words">
          <dt className="text-muted">{t.organiserName}</dt>
          <dd>{details.organiserName}</dd>
          <dt className="text-muted">{t.review.contact}</dt>
          <dd>{details.contact}</dd>
          {details.phone && (
            <>
              <dt className="text-muted">{t.review.phone}</dt>
              <dd>{details.phone}</dd>
            </>
          )}
          <dt className="text-muted">{t.review.account}</dt>
          <dd>{email}</dd>
        </dl>

        <Form method="post" className="grid gap-3 pt-1">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="seenAt" value={submittedAt.getTime()} />
          {askReason && (
            <div className="animate-fade-in">
              <TextAreaField name="reason" label={t.review.reason} rows={3} maxLength={1000} required error={reasonMissing ? t.review.reasonMissing : null} />
            </div>
          )}
          {list === "waiting" && !askReason && (
            <CheckField name="adultsOnly" defaultSelected={details.adultsOnly}>
              {t.adultsOnly}
            </CheckField>
          )}
          <div className="flex flex-wrap gap-2">
            {askReason ? (
              <>
                <Button type="submit" name="intent" value={refusal} variant="danger">
                  {t.review.confirmReject}
                </Button>
                <Button variant="ghost" onPress={() => setAskReason(false)}>
                  {t.cancel}
                </Button>
              </>
            ) : (
              <>
                {list === "waiting" && (
                  <Button type="submit" name="intent" value="approve">
                    {t.review.approve}
                  </Button>
                )}
                <Button variant="secondary" onPress={() => setAskReason(true)}>
                  {t.review[refusal]}
                </Button>
              </>
            )}
          </div>
        </Form>
      </div>
    </article>
  );
}

function OutsideLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-1 underline underline-offset-3">
      <span className="truncate">{children}</span>
      <ExternalIcon className="size-3.5 shrink-0" />
    </a>
  );
}
