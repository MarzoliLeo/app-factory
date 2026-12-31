import type { StoredPicture } from "../../models/stored-picture";
import type { ChosenPicture } from "./chosen-pictures";
import type { Jpeg } from "./jpeg";

/** The pictures people upload, in their own R2 bucket (Cloudflare's file storage), apart from the sources' files. */
export class PictureStore {
  constructor(private readonly bucket: R2Bucket) {}

  /** A new name every time: a changed picture never replaces the one online, and browsers never show the old one. */
  async add(folder: string, { bytes, width, height }: Jpeg): Promise<StoredPicture> {
    const key = `${folder}/${crypto.randomUUID()}.jpg`;
    await this.bucket.put(key, bytes, { httpMetadata: { contentType: "image/jpeg" } });
    return { key, width, height };
  }

  /** Stores the new ones and finds the others among those already sent: a key of anything else is ignored. */
  async keep(folder: string, chosen: ChosenPicture[], sent: StoredPicture[]): Promise<StoredPicture[]> {
    const kept = await Promise.all(chosen.map((one) => (typeof one === "string" ? sent.find(({ key }) => key === one) : this.add(folder, one))));
    return kept.filter((picture) => picture !== undefined);
  }

  async read(key: string): Promise<ReadableStream | null> {
    return (await this.bucket.get(key))?.body ?? null;
  }

  async remove(pictures: StoredPicture[]): Promise<void> {
    const keys = [...new Set(pictures.map((picture) => picture.key))];
    if (keys.length > 0) await this.bucket.delete(keys);
  }
}

/** The pictures that are not among the others. */
export function without(pictures: StoredPicture[], others: StoredPicture[]): StoredPicture[] {
  const keys = new Set(others.map(({ key }) => key));
  return pictures.filter(({ key }) => !keys.has(key));
}
