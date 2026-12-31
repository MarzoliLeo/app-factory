import { AlertDialog, Button, Chip } from "@heroui/react";
import { Form } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import { useToday } from "../../hooks/use-today";
import type { EventImage } from "../../models/event";
import { publishedEventUrl, submissionImage, type Submission } from "../../models/event-submission";
import { canBeFeatured } from "../../models/featured";
import { PLAN_LIMITS, type Plan } from "../../models/plan";
import { EventPhoto } from "../events/event-card/event-photo";
import { TrashIcon } from "../icons";
import { FeaturedLabel } from "../plans/featured-label";
import { ButtonLink } from "../ui/button-link";
import { FeatureButton } from "./feature-button";
import { SubmissionSummary } from "./submission-summary";

const CHIP_COLORS = { pending: "warning", approved: "success", rejected: "danger", past: "default" } as const;

type Props = {
  submission: Submission;
  /** The abstract image it shows when it has no picture. */
  illustration: EventImage | null;
  plan: Plan;
  /** It is on top of the searches now, or will be once online. */
  featured: boolean;
  /** How many more the author can put there. */
  featuredLeft: number;
};

/** One of the author's own events: where it stands, and what they can do with it. */
export function MyEventCard({ submission, illustration, plan, featured, featuredLeft }: Props) {
  const { organiser: t, plans } = useMessages();
  const today = useToday();
  const { id, status, details, pictures: [cover], publishedAt, rejectionReason } = submission;
  const past = details.lastDay < today;
  const shown = past ? "past" : status;
  return (
    <article className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <EventPhoto image={cover ? submissionImage(cover) : illustration} className="aspect-[4/5] w-full rounded-field" />
      <div className="grid min-w-0 content-start gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Chip color={CHIP_COLORS[shown]} variant="soft" size="sm">
            {t.status[shown]}
          </Chip>
          {featured && publishedAt && <FeaturedLabel />}
        </div>
        <h2 className="text-lg leading-snug font-bold tracking-tight text-pretty">{details.title}</h2>
        <SubmissionSummary details={details} />
        {!past && status === "rejected" && rejectionReason && (
          <p className="text-sm">
            <span className="font-semibold">{t.reason}:</span> {rejectionReason}
          </p>
        )}
        {!past && details.adultsOnly && PLAN_LIMITS[plan].featured > 0 && <p className="text-sm text-muted">{plans.featured.notForAdults}</p>}
        {!past && featured && !publishedAt && (
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <span aria-hidden="true" className="gold-star size-4.5" />
            {plans.featured.soon}
          </p>
        )}
        {!past && publishedAt && status !== "approved" && <p className="text-sm text-muted">{status === "pending" ? t.onlineMeanwhile : t.onlineAnyway}</p>}
        {publishedAt && PLAN_LIMITS[plan].statistics && <p className="text-sm font-semibold">{plans.statistics(submission.opened, submission.saved)}</p>}
        <div className="-ml-1 flex flex-wrap items-center gap-2 pt-1">
          {!past && (
            <ButtonLink to={`/my-events/${id}`} variant="secondary" size="sm" viewTransition>
              {t.edit}
            </ButtonLink>
          )}
          {!past && publishedAt && (
            <ButtonLink to={publishedEventUrl("http://app", id, details).replace("http://app", "")} variant="ghost" size="sm">
              {t.open}
            </ButtonLink>
          )}
          {!featured && canBeFeatured(submission, today) && <FeatureButton id={id} title={details.title} plan={plan} left={featuredLeft} />}
          <RemoveButton id={id} title={details.title} />
        </div>
      </div>
    </article>
  );
}

/** Asks before deleting: it cannot be undone. */
function RemoveButton({ id, title }: { id: string; title: string }) {
  const t = useMessages().organiser;
  return (
    <AlertDialog>
      <Button size="sm" variant="ghost" isIconOnly aria-label={`${t.remove}: ${title}`} className="text-muted">
        <TrashIcon className="size-4" />
      </Button>
      <AlertDialog.Backdrop isDismissable>
        <AlertDialog.Container size="sm">
          <AlertDialog.Dialog>
            <AlertDialog.Header>
              <AlertDialog.Heading>{t.removeTitle(title)}</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>{t.removeBody}</AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="secondary">
                {t.cancel}
              </Button>
              <Form method="post" action="/my-events">
                <input type="hidden" name="id" value={id} />
                <Button type="submit" variant="danger">
                  {t.remove}
                </Button>
              </Form>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
