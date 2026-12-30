import type { Locale } from "../../i18n/messages";
import { addDays } from "../../models/day-range";
import { monthStart } from "../../models/plan";
import { MAX_PICTURES, type DraftDetails, type Submission, type SubmissionPicture } from "../../models/event-submission";
import type { Jpeg } from "./jpeg";
import { without, type PictureStore } from "./picture-store";
import type { SubmissionPublisher } from "./submission-publisher";
import type { SubmissionRepository } from "./submission-repository";

export interface Draft {
  details: DraftDetails;
  /** In the order chosen, the cover first: the new ones, and the keys of those already sent that stay. */
  pictures: (Jpeg | string)[];
  locale: Locale;
  /** The author wants it on top of the searches as soon as it is online (new events only). */
  feature?: boolean;
}

export type SendResult = "sent" | "tooManyWaiting" | "monthlyLimit" | "notFound";

/** What people can do with the events they publish: send, change, delete. Always and only their own. */
export class EventSubmissions {
  /** Someone with this many events waiting has to wait too: a limit against floods of fake events. */
  static readonly MAX_WAITING = 10;
  /** How many days after the event the submission is kept, for the author to look at it. */
  static readonly KEEP_DAYS = 30;
  private static readonly REMOVED_PER_RUN = 50;

  constructor(
    private readonly submissions: SubmissionRepository,
    private readonly pictures: PictureStore,
    private readonly publisher: SubmissionPublisher,
    private readonly now: () => Date = () => new Date(),
  ) {}

  list(userId: string): Promise<Submission[]> {
    return this.submissions.ofUser(userId);
  }

  async find(userId: string, id: string): Promise<Submission | null> {
    const found = await this.submissions.find(id);
    return found?.userId === userId ? found : null;
  }

  /** `perMonth`: how many events the person's plan lets them send in a calendar month. `id`: the one it will have. */
  async send(userId: string, { details, pictures, locale }: Draft, perMonth: number, id: string = crypto.randomUUID()): Promise<SendResult> {
    if (await this.hasTooManyWaiting(userId)) return "tooManyWaiting";
    if ((await this.submissions.sentSince(userId, monthStart(this.now()))) >= perMonth) return "monthlyLimit";
    const kept = await this.keep(id, pictures, []);
    await this.submissions.add(id, userId, { details: withPoster(details, kept), pictures: kept, locale, submittedAt: this.now() });
    return "sent";
  }

  /** The changes wait for the reviewer; what is online, if anything, stays as it was until they are approved. */
  async change(userId: string, id: string, { details, pictures, locale }: Draft): Promise<SendResult> {
    const before = await this.find(userId, id);
    if (!before) return "notFound";
    if (before.status !== "pending" && (await this.hasTooManyWaiting(userId))) return "tooManyWaiting";

    const next = await this.keep(id, pictures, before.pictures);
    await this.submissions.replace(id, { details: withPoster(details, next), pictures: next, locale, submittedAt: this.now() });
    await this.pictures.remove(without(before.pictures, [...next, ...before.publishedPictures]));
    return "sent";
  }

  /** Deletes everything about it: from the search at once, then the pictures and the submission. */
  async remove(userId: string, id: string): Promise<void> {
    const found = await this.find(userId, id);
    if (found) await this.erase(found);
  }

  /** Once a day: the submissions of events long past. */
  async removeOld(today: string): Promise<void> {
    const old = await this.submissions.endedBefore(addDays(today, -EventSubmissions.KEEP_DAYS), EventSubmissions.REMOVED_PER_RUN);
    for (const submission of old) await this.erase(submission);
  }

  private async hasTooManyWaiting(userId: string): Promise<boolean> {
    return (await this.submissions.waitingOf(userId)) >= EventSubmissions.MAX_WAITING;
  }

  /** Stores the new pictures and finds the others among those already sent: a key of anything else is ignored. */
  private async keep(id: string, chosen: Draft["pictures"], sent: SubmissionPicture[]): Promise<SubmissionPicture[]> {
    const kept = await Promise.all(chosen.slice(0, MAX_PICTURES).map((one) => (typeof one === "string" ? sent.find(({ key }) => key === one) : this.pictures.add(id, one))));
    return kept.filter((picture) => picture !== undefined);
  }

  private async erase({ id, publishedAt, pictures, publishedPictures }: Submission): Promise<void> {
    if (publishedAt) await this.publisher.remove(id);
    await this.pictures.remove([...pictures, ...publishedPictures]);
    await this.submissions.remove(id);
  }
}

/** An upright cover is read as a poster: the open event shows it whole instead of cutting it like on the cards. */
function withPoster(details: DraftDetails, [cover]: SubmissionPicture[]) {
  return { ...details, poster: cover !== undefined && cover.height > cover.width };
}
