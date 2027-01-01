import * as library from 'pdfjs-dist/legacy/build/pdf.mjs';
// Without workers, which a page inside an app cannot start. The library finds this one by itself.
import 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';

Object.assign(globalThis, { pdfLibrary: library });
