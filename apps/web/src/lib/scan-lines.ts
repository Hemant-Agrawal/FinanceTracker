import type { ScanPage } from '@richebutler/contract';
import type { PdfLine, Piece } from '@/lib/pdf-rows';

/** The width of an A4 page in a PDF. The reader for statements was made for pages of this size. */
const PAGE_WIDTH = 595;

/** Repairs what is often misread: a line after a date that looks like a 1, and commas in amounts that look like points. */
const repaired = (text: string): string =>
  text
    .replace(/\b(\d{2}[/-]\d{2}[/-]20\d{2})[1Il|]?\s*(?=\d{2}:\d{2}\b)/g, '$1 ')
    .replace(/\b(\d{2}[/-]\d{2}[/-]20\d{2})[1Il|]\b/g, '$1')
    .replace(
      /(?<![\d.,])\d{1,3}(?:[.,]\d{2})*[.,]\d{3}\.\d{2}(?!\d)/g,
      amount => amount.slice(0, -3).replace(/\./g, ',') + amount.slice(-3)
    )
    .trim();

const middleOf = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/**
 * Turns what was found in a picture into lines like those of a PDF, so the same reader and the same checks are used. A
 * photo is never quite straight: every word is compared with its neighbour on the left, which follows a tilted line.
 */
export function linesOfScan(pages: ScanPage[]): PdfLine[] {
  return pages.flatMap(({ width, height, words }, index) => {
    const scale = PAGE_WIDTH / width;
    const boxes = words
      .filter(word => word.text.trim() !== '')
      .map(({ text, box }) => {
        const [topLeft, topRight, bottomRight, bottomLeft] = box;
        return {
          text: repaired(text),
          left: { x: (topLeft[0] + bottomLeft[0]) / 2, y: (topLeft[1] + bottomLeft[1]) / 2 },
          right: { x: (topRight[0] + bottomRight[0]) / 2, y: (topRight[1] + bottomRight[1]) / 2 },
          size: Math.hypot(bottomLeft[0] - topLeft[0], bottomLeft[1] - topLeft[1]),
        };
      })
      .sort((a, b) => a.left.x - b.left.x);
    // Short words say little about the tilt of the page.
    const long = boxes.filter(box => box.right.x - box.left.x > box.size * 4);
    const slopes = long.map(box => ({
      y: box.left.y,
      slope: (box.right.y - box.left.y) / (box.right.x - box.left.x),
    }));
    const usual = middleOf(slopes.map(item => item.slope));
    /** Seen from the side, lines at the top and the bottom are tilted differently. */
    const slopeAt = (y: number) => {
      const near = slopes.filter(item => Math.abs(item.y - y) < height / 8);
      return near.length >= 5 ? middleOf(near.map(item => item.slope)) : usual;
    };

    const lines: (typeof boxes)[] = [];
    for (const box of boxes) {
      let best: { line: typeof boxes; off: number } | null = null;
      for (const line of lines) {
        const last = line.at(-1)!;
        const expected = last.right.y + (box.left.x - last.right.x) * slopeAt(last.right.y);
        const off = Math.abs(box.left.y - expected);
        const overlaps = box.left.x < last.right.x - box.size;
        if (!overlaps && off < Math.min(box.size, last.size) * 0.55 && (!best || off < best.off)) best = { line, off };
      }
      if (best) best.line.push(box);
      else lines.push([box]);
    }
    return lines
      .map(line => {
        // The height at the left edge of the page, so lines keep their order and distance.
        const first = line[0]!;
        const y = (height - (first.left.y - first.left.x * slopeAt(first.left.y))) * scale;
        const pieces: Piece[] = line.map(box => ({
          x: box.left.x * scale,
          y,
          width: (box.right.x - box.left.x) * scale,
          text: box.text,
        }));
        return { page: index + 1, y, pieces };
      })
      .sort((a, b) => b.y - a.y);
  });
}
