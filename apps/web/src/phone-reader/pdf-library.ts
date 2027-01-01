import type * as Library from 'pdfjs-dist';

// Stands in for the library itself, which the app loads before this from a file of its own, see pdf.ts.
const { pdfLibrary } = globalThis as unknown as { pdfLibrary: typeof Library };
export const { getDocument, GlobalWorkerOptions } = pdfLibrary;
