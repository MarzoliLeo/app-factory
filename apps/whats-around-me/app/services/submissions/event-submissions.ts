import type { Locale } from "../../i18n/messages";
import { addDays } from "../../models/day-range";
import { monthStart } from "../../models/plan";
import type { DraftDetails, Submission, SubmissionPicture } from "../../models/event-submission";
import type { Jpeg } from "./jpeg";
import type { PictureStore } from "./picture-store";
import type { SubmissionPublisher } from "./submission-publisher";
import type { SubmissionRepository } from "./submission-repository";

export interface Draft {
  details: DraftDetails;
  /** A new picture, "keep" for the one already sent, null for none: the event will show an illustrative image. */
  picture: Jpeg | "keep" | null;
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
  async send(userId: string, { details, picture, locale }: Draft, perMonth: number, id: string = crypto.randomUUID()): Promise<SendResult> {
    if (await this.hasTooManyWaiting(userId)) return "tooManyWaiting";
    if ((await this.submissions.sentSince(userId, monthStart(this.now()))) >= perMonth) return "monthlyLimit";
    const kept = picture && picture !== "keep" ? await this.pictures.add(id, picture) : null;
    await this.submissions.add(id, userId, { details: withPoster(details, kept), picture: kept, locale, submittedAt: this.now() });
    return "sent";
  }

  /** The changes wait for the reviewer; what is online, if anything, stays as it was until they are approved. */
  async change(userId: string, id: string, { details, picture, locale }: Draft): Promise<SendResult> {
    const before = await this.find(userId, id);
    if (!before) return "notFound";
    if (before.status !== "pending" && (await this.hasTooManyWaiting(userId))) return "tooManyWaiting";

    const next = picture === "keep" ? before.picture : picture && (await this.pictures.add(id, picture));
    await this.submissions.replace(id, { details: withPoster(details, next), picture: next, locale, submittedAt: this.now() });
    if (![next?.key, before.publishedPicture?.key].includes(before.picture?.key)) await this.pictures.remove([before.picture]);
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

  private async erase({ id, publishedAt, picture, publishedPicture }: Submission): Promise<void> {
    if (publishedAt) await this.publisher.remove(id);
    await this.pictures.remove([picture, publishedPicture]);
    await this.submissions.remove(id);
  }
}

/** An upright picture is read as a poster: the open event shows it whole instead of cutting it like on the cards. */
function withPoster(details: DraftDetails, picture: SubmissionPicture | null) {
  return { ...details, poster: picture !== null && picture.height > picture.width };
}
