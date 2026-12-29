import { hidePersonal, laidOut } from '@/lib/ai-text';
import { drawPages, readPdfLines } from '@/lib/open-pdf';
import { bytesOf, isPdf } from '@/lib/open-table';
import { drawn, isPicture } from '@/lib/picture';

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
  if (isPicture(file)) return { pictures: [asJpeg(await drawn(file, LONGEST))] };
  if (!isPdf(await bytesOf(file))) throw new Error('Choose a PDF or a picture.');
  const lines = asPictures ? [] : await readPdfLines(file, password);
  if (lines.length >= FEWEST_LINES) return { text: hidePersonal(laidOut(lines)) };
  const pages = await drawPages(file, password, MOST_PAGES, LONGEST);
  return { pictures: pages.map(asJpeg) };
}

const asJpeg = (canvas: HTMLCanvasElement) => canvas.toDataURL('image/jpeg', 0.85);
