// An event a person publishes themselves: what they fill in, and where it stands between them and the reviewer.

import { MAX_MORE_IMAGES } from "whats-around-me-event-contract";

import type { Admission, EventCategory, EventImage } from "./event";
import { sharedEventUrl } from "./event-address";
import type { Coordinates } from "./location";

/** The source name of these events in the "event" table: their ids are "organiser:<submission id>". */
export const ORGANISER_SOURCE = "organiser";

/** Everything the form asks. Null = left empty: the event then says nothing about it. */
export interface SubmissionDetails extends Coordinates {
  title: string;
  description: string | null;
  category: EventCategory;
  firstDay: string;
  lastDay: string;
  /** "21:00", local to the venue. */
  startTime: string | null;
  endTime: string | null;
  venueName: string | null;
  address: string;
  admission: Admission | null;
  link: string | null;
  /** Shown with the event. */
  organiserName: string;
  /** Email, only for the reviewer. Before 2026-12-22 it could also be a phone number. */
  contact: string;
  /** Optional, only for the reviewer; missing in the events sent before 2026-12-22. */
  phone?: string | null;
  /** The cover is upright, like a poster: the open event shows it whole. Decided from its size, not asked. */
  poster: boolean;
  /** For adults only, as the author or the reviewer marked it; missing in the events sent before 2026-12-22. */
  adultsOnly?: boolean;
}

/** What the author writes; whether the picture is a poster comes from the picture itself. */
export type DraftDetails = Omit<SubmissionDetails, "poster">;

/** The cover and four more. */
export const MAX_PICTURES = 1 + MAX_MORE_IMAGES;

/** In the form's "pictureOrder": the next of the files sent, instead of the key of a picture already there. */
export const NEW_PICTURE = "new";

export interface SubmissionPicture {
  /** "<submission id>/<random>.jpg" in the picture store. */
  key: string;
  width: number;
  height: number;
}

/**
 * pending: waiting for the reviewer; approved: as it is, online; rejected: sent back with a reason.
 * A pending or rejected change of an event that is already online leaves the approved version online (publishedAt).
 */
export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface Submission {
  id: string;
  userId: string;
  status: SubmissionStatus;
  details: SubmissionDetails;
  /** The first is the cover; none: the event shows an illustrative image. */
  pictures: SubmissionPicture[];
  /** Those of the version online; they differ from `pictures` while a change waits for approval. */
  publishedPictures: SubmissionPicture[];
  /** When the version online was approved; null when nothing is online. */
  publishedAt: Date | null;
  rejectionReason: string | null;
  submittedAt: Date;
  /** How many times people opened and saved it. */
  opened: number;
  saved: number;
}

export function submissionEventId(submissionId: string): string {
  return `${ORGANISER_SOURCE}:${submissionId}`;
}

/** The submission an event comes from; null for the events of the sources. */
export function submissionIdOf(eventId: string): string | null {
  return eventId.startsWith(`${ORGANISER_SOURCE}:`) ? eventId.slice(ORGANISER_SOURCE.length + 1) : null;
}

export function pictureUrl(picture: SubmissionPicture): string {
  return `/event-pictures/${picture.key}`;
}

/** A picture of a submission as the pages show it. */
export function submissionImage(picture: SubmissionPicture, credit: string | null = null): EventImage {
  return { url: pictureUrl(picture), width: picture.width, height: picture.height, credit, licence: null, licenceUrl: null };
}

/** The address of the event inside this app: a search around it, on its days, with the event open. */
export function publishedEventUrl(origin: string, id: string, { latitude, longitude, firstDay, lastDay }: SubmissionDetails): string {
  const search = new URLSearchParams({ lat: latitude.toFixed(5), lon: longitude.toFixed(5), from: firstDay, to: lastDay });
  return sharedEventUrl({ origin, search: search.toString() }, submissionEventId(id));
}
