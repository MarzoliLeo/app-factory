/** The longest side kept: enough to read a poster on a phone when zoomed in. */
const MAX_SIDE = 1800;
const QUALITY = 0.82;

/**
 * Turns the chosen picture into a JPEG of about 0.5 MB, in the browser: a phone's photo weighs 5 MB and would take long
 * to send. Redrawing it also drops what the photo says about its author, such as where it was taken.
 * Fails when the browser cannot open the file.
 */
export async function preparePicture(file: File): Promise<File> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const paper = canvas.getContext("2d");
  if (!paper) throw new Error("No 2D canvas");
  paper.fillStyle = "#ffffff"; // JPEG has no transparency: see-through parts would turn black.
  paper.fillRect(0, 0, canvas.width, canvas.height);
  paper.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const jpeg = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", QUALITY));
  if (!jpeg) throw new Error("The picture could not be converted");
  return new File([jpeg], "picture.jpg", { type: "image/jpeg" });
}
