import type { PDFDocumentProxy } from 'pdfjs-dist';

export interface Piece {
  x: number;
  y: number;
  width: number;
  text: string;
}

export interface PdfLine {
  page: number;
  /** Height on the page, larger is higher up. */
  y: number;
  /** From left to right. */
  pieces: Piece[];
}

/** Pieces on the same line can sit a little higher or lower, for example with another font. */
const SAME_LINE = 3;

/** Puts the loose pieces of text on each page back into lines, from top to bottom and left to right. */
export async function linesOf(pdf: PDFDocumentProxy): Promise<PdfLine[]> {
  const all: PdfLine[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const { items } = await page.getTextContent();
    const pieces: Piece[] = items.flatMap(item =>
      'str' in item && item.str.trim() !== ''
        ? [{ x: item.transform[4], y: item.transform[5], width: item.width, text: item.str }]
        : []
    );
    pieces.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines: Piece[][] = [];
    for (const piece of pieces) {
      const line = lines.at(-1);
      if (line && Math.abs(line[0]!.y - piece.y) <= SAME_LINE) line.push(piece);
      else lines.push([piece]);
    }
    for (const line of lines) {
      line.sort((a, b) => a.x - b.x);
      all.push({ page: number, y: line[0]!.y, pieces: line });
    }
    page.cleanup();
  }
  return all;
}

/** Some files place every letter on its own. Only a visible gap is a space. */
export const GAP = 1;

export function textOf({ pieces }: PdfLine): string {
  let text = '';
  let end = 0;
  for (const piece of pieces) {
    text += text === '' || piece.x - end < GAP ? piece.text : ` ${piece.text}`;
    end = piece.x + piece.width;
  }
  return text.replace(/\s+/g, ' ').trim();
}

export const rowsOf = async (pdf: PDFDocumentProxy): Promise<string[]> => (await linesOf(pdf)).map(textOf);

/**
 * Leaves out what an import does not need, before the lines are sent to the server: the address and contact details
 * above the first folio, PANs and email addresses.
 */
export function withoutPersonalDetails(rows: string[]): string[] {
  const period = rows.find(row => /\d-[A-Za-z]{3}-\d{4}\s+to\s+\d/i.test(row));
  const first = rows.findIndex(row => /folio\s*no/i.test(row));
  return [...(period ? [period] : []), ...(first === -1 ? [] : rows.slice(first))].map(row =>
    row
      .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '')
      .replace(/\S+@\S+\.\S+/g, '')
      .slice(0, 1000)
  );
}
