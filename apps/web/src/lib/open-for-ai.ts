import { hidePersonal, laidOut } from '@/lib/ai-text';
import { drawPages, readPdfLines } from '@/lib/open-pdf';
import { bytesOf, isPdf } from '@/lib/open-table';

export const isPicture = (file: File) =>
  file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);

/** Large enough for small print, and small enough to send. */
const LONGEST = 1800;
const MOST_PAGES = 20;
/** A scan may still have a few words, such as a page number. */
const FEWEST_LINES = 5;

/** What would be sent: the text of a file, or pictures as data addresses. */
export type ForAi = { text: string; pictures?: undefined } | { pictures: string[]; text?: undefined };

/** Gets a file ready on this device. Nothing is sent yet. */
export async function openForAi(
  file: File,
  password: string,
  /** Draws a PDF even when it has text. */
  { asPictures = false } = {}
): Promise<ForAi> {
  if (isPicture(file)) return { pictures: [await shrink(file)] };
  if (!isPdf(await bytesOf(file))) throw new Error('Choose a PDF or a picture.');
  const lines = asPictures ? [] : await readPdfLines(file, password);
  if (lines.length >= FEWEST_LINES) return { text: hidePersonal(laidOut(lines)) };
  const pages = await drawPages(file, password, MOST_PAGES, LONGEST);
  return { pictures: pages.map(asJpeg) };
}

/** Drawing it again also drops what a phone hides in a photo, such as where it was taken. */
async function shrink(file: File): Promise<string> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error('This picture cannot be opened here. Save it as JPG or PNG, or take a screenshot of it.');
  }
  const scale = Math.min(1, LONGEST / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const context = canvas.getContext('2d')!;
  // Clear parts of a PNG would turn black.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return asJpeg(canvas);
}

const asJpeg = (canvas: HTMLCanvasElement) => canvas.toDataURL('image/jpeg', 0.85);
