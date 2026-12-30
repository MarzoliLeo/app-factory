import type { SubmissionPicture } from "../../models/event-submission";
import type { Jpeg } from "./jpeg";

/** The pictures of the submissions, in their own R2 bucket (Cloudflare's file storage), apart from the sources' files. */
export class PictureStore {
  constructor(private readonly bucket: R2Bucket) {}

  /** A new name every time: a changed picture never replaces the one online, and browsers never show the old one. */
  async add(submissionId: string, { bytes, width, height }: Jpeg): Promise<SubmissionPicture> {
    const key = `${submissionId}/${crypto.randomUUID()}.jpg`;
    await this.bucket.put(key, bytes, { httpMetadata: { contentType: "image/jpeg" } });
    return { key, width, height };
  }

  async read(key: string): Promise<ReadableStream | null> {
    return (await this.bucket.get(key))?.body ?? null;
  }

  async remove(pictures: SubmissionPicture[]): Promise<void> {
    const keys = [...new Set(pictures.map((picture) => picture.key))];
    if (keys.length > 0) await this.bucket.delete(keys);
  }
}

/** The pictures that are not among the others. */
export function without(pictures: SubmissionPicture[], others: SubmissionPicture[]): SubmissionPicture[] {
  const keys = new Set(others.map(({ key }) => key));
  return pictures.filter(({ key }) => !keys.has(key));
}
