import { reviewSubject, signatureOf, summaryOf, type EventReview, type EventReviews, type ReviewRefusal } from "../../models/event-review";
import { dayIn } from "../../models/time-zone";
import type { CurrentUser } from "../auth/current-user";
import type { StoredEventRepository } from "../import/stored-event-repository";
import type { SavedEventRepository } from "../saved/saved-event-repository";
import type { SubmissionRepository } from "../submissions/submission-repository";
import type { ReviewInput } from "./review-input";
import { starsOf, type ReviewedEvent, type ReviewRepository, type ReviewRow } from "./review-repository";

const DAY_MS = 24 * 60 * 60 * 1000;
/** New or changed reviews of one person in a day: more than anyone goes to see. */
const MAX_A_DAY = 10;
/** The id of an event someone published here: "organiser:<submission id>". */
const ORGANISER_PREFIX = "organiser:";

/** An event that can be reviewed, with what decides whether it can be now. */
interface Reviewable extends ReviewedEvent {
  firstDay: string;
  adultsOnly: boolean;
}

/** Reading and writing the reviews of an event. */
export class EventReviewService {
  constructor(
    private readonly reviews: ReviewRepository,
    private readonly events: Pick<StoredEventRepository, "byIds">,
    private readonly saved: Pick<SavedEventRepository, "forReview">,
    private readonly submissions: Pick<SubmissionRepository, "find">,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * The event, from the search or, when it is over and has left it, from what this person saved. Null: neither has it.
   */
  async find(eventId: string, userId: string | null): Promise<Reviewable | null> {
    const [row] = await this.events.byIds([eventId]);
    if (row) return { subject: reviewSubject(row), eventId, eventTitle: row.title, firstDay: row.firstDay, adultsOnly: row.adultsOnly };
    const copy = userId && (await this.saved.forReview(userId, eventId));
    if (!copy) return null;
    return { subject: copy.subject ?? eventId, eventId, eventTitle: copy.event.title, firstDay: copy.event.firstDay, adultsOnly: copy.event.adultsOnly ?? false };
  }

  /** What to keep with a saved event: once it is over there is no other way to know which event it was. */
  async subjectOf(eventId: string): Promise<string | null> {
    return (await this.find(eventId, null))?.subject ?? null;
  }

  async of(event: Reviewable, user: CurrentUser | null, today: string): Promise<EventReviews> {
    const userId = user?.id ?? null;
    const [{ latest, counts }, own, refusal] = await Promise.all([this.reviews.of(event.subject), userId ? this.reviews.ofUser(userId) : [], this.refusal(event, userId, today)]);
    const mine = own.find((row) => row.subject === event.subject);
    return {
      summary: summaryOf(counts),
      reviews: latest.filter((row) => row.id !== mine?.id).map(toReview),
      mine: mine ? toReview(mine) : null,
      refusal,
      signature: user && signatureOf(user.email),
    };
  }

  /** Someone's own reviews by event. */
  async writtenBy(userId: string): Promise<Map<string, EventReview>> {
    const own = await this.reviews.ofUser(userId);
    return new Map(own.map((row) => [row.eventId, toReview(row)]));
  }

  /** Null once it is written. */
  async write(event: Reviewable, { id: userId, email }: CurrentUser, input: ReviewInput, today: string): Promise<ReviewRefusal | null> {
    const refusal = (await this.refusal(event, userId, today)) ?? ((await this.wroteTooMany(userId)) ? "tooMany" : null);
    if (refusal) return refusal;
    const { subject, eventId, eventTitle } = event;
    await this.reviews.write(userId, { subject, eventId, eventTitle }, { ...input, authorName: signatureOf(email) }, this.now());
    return null;
  }

  private async refusal({ eventId, firstDay }: Reviewable, userId: string | null, today: string): Promise<ReviewRefusal | null> {
    if (firstDay > today) return "notStarted";
    if (!userId || !eventId.startsWith(ORGANISER_PREFIX)) return null;
    const submission = await this.submissions.find(eventId.slice(ORGANISER_PREFIX.length));
    return submission?.userId === userId ? "ownEvent" : null;
  }

  private async wroteTooMany(userId: string): Promise<boolean> {
    const since = this.now().getTime() - DAY_MS;
    return (await this.reviews.ofUser(userId)).filter((row) => row.createdAt.getTime() > since).length >= MAX_A_DAY;
  }
}

/** Without anything about who wrote it but the signature. */
function toReview(row: ReviewRow): EventReview {
  return { id: row.id, stars: starsOf(row), text: row.text, authorName: row.authorName, day: dayIn(row.createdAt, "UTC") };
}
