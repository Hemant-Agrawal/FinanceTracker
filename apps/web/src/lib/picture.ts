export const isPicture = (file: File) =>
  file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);

/** Drawing it again also drops what a phone hides in a photo, such as where it was taken. */
export async function drawn(file: File, longest: number): Promise<HTMLCanvasElement> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error('This picture cannot be opened here. Save it as JPG or PNG, or take a screenshot of it.');
  }
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const context = canvas.getContext('2d')!;
  // Clear parts of a PNG would turn black.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas;
}

/** Small print stays readable, and a photo of 8 MB becomes one of about 400 KB. */
const KEPT = 2000;
const MOST_BYTES = 5 * 1024 * 1024;

/** What is really sent to be kept with a transaction. */
export async function smaller(file: File): Promise<Blob> {
  if (!isPicture(file)) {
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new Error('Choose a picture or a PDF.');
    if (file.size > MOST_BYTES) throw new Error(`${file.name} is larger than 5 MB.`);
    return new Blob([file], { type: 'application/pdf' });
  }
  const canvas = await drawn(file, KEPT);
  return new Promise((done, fail) => {
    canvas.toBlob(
      blob => (blob ? done(blob) : fail(new Error('This picture could not be made smaller.'))),
      'image/jpeg',
      0.82
    );
  });
}

const SQUARE = 256;

/** The middle of a picture as a small square, for the round picture beside a name. */
export async function squareOf(file: File): Promise<Blob> {
  const whole = await drawn(file, 1200);
  const side = Math.min(whole.width, whole.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SQUARE;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(whole, (whole.width - side) / 2, (whole.height - side) / 2, side, side, 0, 0, SQUARE, SQUARE);
  return new Promise((done, fail) => {
    canvas.toBlob(
      blob => (blob ? done(blob) : fail(new Error('This picture could not be made smaller.'))),
      'image/jpeg',
      0.85
    );
  });
}
