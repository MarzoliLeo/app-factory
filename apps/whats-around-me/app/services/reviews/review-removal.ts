import type { PictureStore } from "../pictures/picture-store";
import type { ReviewRepository, ReviewRow } from "./review-repository";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Long enough for next year's edition to show them, and the one after to start with fresh ones. */
const KEEP_DAYS = 730;
const REMOVED_PER_RUN = 50;

/** Takes reviews away, always with their photos: no file stays without the review it belongs to. */
export class ReviewRemoval {
  constructor(
    private readonly reviews: Pick<ReviewRepository, "find" | "remove" | "writtenBefore">,
    private readonly pictures: Pick<PictureStore, "remove">,
  ) {}

  /** Asked by its author: anyone else's stays. */
  async byAuthor(userId: string, id: string): Promise<void> {
    const review = await this.reviews.find(id);
    if (review?.userId === userId) await this.erase(review);
  }

  async byReviewer(id: string): Promise<void> {
    const review = await this.reviews.find(id);
    if (review) await this.erase(review);
  }

  /** Once a day. */
  async ofOldOnes(now: Date): Promise<void> {
    const old = await this.reviews.writtenBefore(new Date(now.getTime() - KEEP_DAYS * DAY_MS), REMOVED_PER_RUN);
    for (const review of old) await this.erase(review);
  }

  private async erase({ id, photos }: ReviewRow): Promise<void> {
    await this.pictures.remove(photos);
    await this.reviews.remove(id);
  }
}
