/** A picture ready to be kept: only JPEG, the format the browser turns every picture into before sending it. */
export interface Jpeg {
  bytes: Uint8Array<ArrayBuffer>;
  width: number;
  height: number;
}

/** The browser sends about 1 MB at most (see prepare-picture.ts); more means something else is being uploaded. */
export const MAX_PICTURE_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 6000;

/** Start-of-frame markers, the ones that carry the size (the others in the range are tables). */
const isFrameStart = (marker: number) => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);

/** Reads the picture's size from the file itself, so nothing that is not a JPEG is ever kept. Null when it is not one. */
export function readJpeg(bytes: Uint8Array<ArrayBuffer>): Jpeg | null {
  if (bytes.length > MAX_PICTURE_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 2;
  while (at + 9 < bytes.length && bytes[at] === 0xff) {
    if (isFrameStart(bytes[at + 1])) {
      const height = view.getUint16(at + 5);
      const width = view.getUint16(at + 7);
      return width > 0 && height > 0 && width <= MAX_SIDE && height <= MAX_SIDE ? { bytes, width, height } : null;
    }
    at += 2 + view.getUint16(at + 2);
  }
  return null;
}
