// The real pictures of the events that come from a source. The importers download those the source lets us keep into R2
// (bucket whats-around-me-event-pictures, folder sources/) and give them this address; the app serves them itself.

import type { EventImage } from "./event";

/** "/source-pictures/<source>/<name>": the same shape as in the importers (src/pictures/picture-name.ts). */
const ADDRESS = /^\/source-pictures\/([a-z0-9-]+)\/([0-9a-f]{32}\.(webp|jpg|png))$/;

const CONTENT_TYPES: Readonly<Record<string, string>> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/** Where the picture at this address is in the bucket, and what it is; null for any other address. */
export function storedSourcePicture(path: string): { key: string; contentType: string } | null {
  const match = ADDRESS.exec(path);
  return match && { key: `sources/${match[1]}/${match[2]}`, contentType: CONTENT_TYPES[match[3]] };
}

/** The picture as the page shows it, from this same site; null when we do not keep a copy. */
export function keptPicture(image: EventImage | null): EventImage | null {
  if (!image) return null;
  const { pathname } = new URL(image.url);
  return storedSourcePicture(pathname) && { ...image, url: pathname };
}
