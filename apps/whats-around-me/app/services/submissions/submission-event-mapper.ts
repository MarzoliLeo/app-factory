import type { ImportedEvent } from "whats-around-me-event-contract";

import type { EventOrganiser } from "../../models/event";
import { pictureUrl, publishedEventUrl, type Submission, type SubmissionDetails } from "../../models/event-submission";

/** The approved submission as the search knows events: the same shape the importers send. */
export function toEvent({ id, details, picture }: Submission, origin: string): { imported: ImportedEvent; organiser: EventOrganiser } {
  const { title, description, category, firstDay, lastDay, venueName, address, latitude, longitude, admission } = details;
  return {
    imported: {
      sourceId: id,
      groupId: null,
      title,
      description,
      category,
      firstDay,
      lastDay,
      days: [],
      openingHours: hours(details, "it"),
      venueName,
      address,
      latitude,
      longitude,
      edition: null,
      suggestedCompany: [], // The form does not ask it, and nothing here is guessed.
      image: picture && {
        url: pictureUrl(picture),
        width: picture.width,
        height: picture.height,
        credit: details.organiserName,
        licence: null,
        licenceUrl: null,
      },
      admission,
      url: details.link ?? publishedEventUrl(origin, id, details),
      translations: { en: { title: null, description: null, url: null, openingHours: hours(details, "en") } },
    },
    organiser: { name: details.organiserName, link: details.link, poster: details.poster && picture !== null },
  };
}

/** "21:00–04:00", "dalle 21:00" / "from 21:00"; null without a starting time. */
function hours({ startTime, endTime }: SubmissionDetails, language: "it" | "en"): string | null {
  if (!startTime) return null;
  if (endTime) return `${startTime}–${endTime}`;
  return language === "it" ? `dalle ${startTime}` : `from ${startTime}`;
}
