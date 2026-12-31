/** A picture someone uploaded, in the picture store (services/pictures/picture-store.ts). */
export interface StoredPicture {
  /** "<folder>/<random>.jpg". */
  key: string;
  width: number;
  height: number;
}

/** In a form's "pictureOrder": the next of the files sent, instead of the key of a picture already there. */
export const NEW_PICTURE = "new";
