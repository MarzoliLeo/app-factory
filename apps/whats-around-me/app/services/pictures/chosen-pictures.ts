import { NEW_PICTURE } from "../../models/stored-picture";
import { MAX_PICTURE_BYTES, readJpeg, type Jpeg } from "./jpeg";

/** A new one, or the key of one already sent that stays. */
export type ChosenPicture = Jpeg | string;

/** Room for the texts beside the pictures. */
const TEXT_BYTES = 100_000;

/** Asked before the form is read: more than this many pictures can weigh. */
export function isTooHeavy(request: Request, maxPictures: number): boolean {
  return Number(request.headers.get("Content-Length") ?? 0) > maxPictures * MAX_PICTURE_BYTES + TEXT_BYTES;
}

/**
 * "picture" is each file and "pictureOrder" the whole list: NEW_PICTURE for the next file, otherwise the key of a picture
 * already sent. The browser writes both (components/pictures/picture-inputs.tsx).
 */
export async function readChosenPictures(form: FormData, max: number): Promise<ChosenPicture[] | "unreadable"> {
  const files = form.getAll("picture").filter((file): file is File => file instanceof File && file.size > 0);
  const pictures: ChosenPicture[] = [];
  for (const entry of form.getAll("pictureOrder").slice(0, max).map(String)) {
    if (entry !== NEW_PICTURE) {
      pictures.push(entry);
      continue;
    }
    const file = files.shift();
    const jpeg = file && readJpeg(new Uint8Array(await file.arrayBuffer()));
    if (!jpeg) return "unreadable";
    pictures.push(jpeg);
  }
  return pictures;
}
