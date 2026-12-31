import { t } from '@/lib/i18n';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { linesOf, textOf, type PdfLine } from '@/lib/pdf-rows';

/** The file is protected, and no password or a wrong one was given. */
export class PasswordNeeded extends Error {}

/**
 * Opens a PDF inside the browser, so nothing is sent before the person has seen what is in it. The PDF library is large
 * and only loaded when it is needed.
 */
export const readPdfLines = (file: Blob, password: string): Promise<PdfLine[]> => withPdf(file, password, linesOf);

async function withPdf<T>(file: Blob, password: string, read: (pdf: PDFDocumentProxy) => Promise<T>): Promise<T> {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  GlobalWorkerOptions.workerSrc = workerUrl;
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), password, verbosity: 0 });
  try {
    return await read(await task.promise);
  } catch (error) {
    if ((error as Error).name === 'PasswordException') {
      throw new PasswordNeeded(
        password ? t('That password does not open this file. Try again.') : t('This file needs its password.')
      );
    }
    throw new Error(t('This file could not be read. Check that it is the PDF you received, not a picture of it.'));
  } finally {
    await task.destroy();
  }
}

/** Draws the pages of a scan, which has no text of its own. */
export const drawPages = (file: Blob, password: string, most: number, longest: number): Promise<HTMLCanvasElement[]> =>
  withPdf(file, password, async pdf => {
    const pages: HTMLCanvasElement[] = [];
    for (let number = 1; number <= Math.min(pdf.numPages, most); number++) {
      const page = await pdf.getPage(number);
      const plain = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: longest / Math.max(plain.width, plain.height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      pages.push(canvas);
      page.cleanup();
    }
    return pages;
  });

export const readPdf = async (file: Blob, password: string): Promise<string[]> =>
  (await readPdfLines(file, password)).map(textOf);
