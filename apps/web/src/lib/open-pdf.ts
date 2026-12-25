import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { rowsOf } from '@/lib/pdf-rows';

/**
 * Opens a PDF inside the browser, so neither the file nor its password is ever sent anywhere. The PDF library is large
 * and only loaded when it is needed.
 */
export async function readPdf(file: Blob, password: string): Promise<string[]> {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  GlobalWorkerOptions.workerSrc = workerUrl;
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), password, verbosity: 0 });
  try {
    return await rowsOf(await task.promise);
  } catch (error) {
    if ((error as Error).name === 'PasswordException') {
      throw new Error(password ? 'That password does not open this file. Try again.' : 'This file needs its password.');
    }
    throw new Error('This file could not be read. Check that it is the PDF from CAMS or KFintech.');
  } finally {
    await task.destroy();
  }
}
