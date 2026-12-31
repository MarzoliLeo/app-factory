import type { EventImage } from "../../models/event";
import { ORGANISER_SOURCE, submissionEventId, type Submission } from "../../models/event-submission";
import { ILLUSTRATIONS, illustrationImage } from "../../models/illustration";
import { ownIllustration } from "../illustrations/illustration-picker";
import type { StoredEventRepository } from "../import/stored-event-repository";

/** The abstract image of the events sent without a picture, for their author and for the reviewer. */
export class SubmissionCovers {
  constructor(private readonly events: Pick<StoredEventRepository, "illustrationsOf">) {}

  /** By submission id; the events with a picture of their own are left out. */
  async of(submissions: Submission[]): Promise<Record<string, EventImage>> {
    const bare = submissions.filter(({ pictures }) => pictures.length === 0);
    // Online already: the one it was given then, also if there are more images to choose from today.
    const given = bare.some(({ publishedAt }) => publishedAt) ? await this.events.illustrationsOf(ORGANISER_SOURCE) : [];
    const covers: Record<string, EventImage> = {};
    for (const { id, details } of bare) {
      const event = { id: submissionEventId(id), category: details.category };
      const online = given.find((row) => row.id === event.id && row.category === event.category)?.illustration ?? null;
      const key = ILLUSTRATIONS.has(online) ? online : ownIllustration(event);
      if (key) covers[id] = illustrationImage(key);
    }
    return covers;
  }
}
