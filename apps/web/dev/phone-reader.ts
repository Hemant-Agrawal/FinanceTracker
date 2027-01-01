import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { build, type Alias, type Plugin } from 'vite';
import type { Texts } from '../src/lib/i18n';

// Writes what the mobile app reads statements and receipts with: npm run reader -w @richebutler/web
// It is the same code as on the website, as two plain scripts that need nothing from outside.

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Only the texts of the files that are used, or it would be all of the website's. */
const texts: Plugin = {
  name: 'reader-texts',
  resolveId: id => (id === 'virtual:reader-texts' ? '\0reader-texts' : undefined),
  async load(id) {
    if (id !== '\0reader-texts') return;
    const files = readdirSync(at('../src/lib')).filter(name => name.endsWith('.ts') && !name.endsWith('.test.ts'));
    const places = [...files.map(name => `../src/lib/${name}`), '../src/phone-reader/tasks.ts'];
    const code = places.map(place => readFileSync(at(place), 'utf8')).join('\n');
    const all: Record<string, Texts> = {};
    for (const language of ['hi', 'de', 'es', 'fr']) {
      const { default: known } = (await import(`../src/lib/texts/${language}.ts`)) as { default: Texts };
      all[language] = Object.fromEntries(Object.entries(known).filter(([key]) => code.includes(`'${key}'`)));
    }
    return `export default ${JSON.stringify(all)}`;
  },
};

const standIns: Alias[] = [
  { find: '@/lib/i18n', replacement: at('../src/phone-reader/i18n.ts') },
  { find: 'pdfjs-dist/legacy/build/pdf.mjs', replacement: at('../src/phone-reader/pdf-library.ts') },
  { find: 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url', replacement: at('../src/phone-reader/no-worker.ts') },
  { find: '@', replacement: at('../src') },
];

export async function scriptOf(entry: 'main' | 'pdf'): Promise<string> {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    plugins: [texts],
    resolve: { alias: entry === 'main' ? standIns : [] },
    build: {
      write: false,
      // Android 10 and iOS 16 and later. Older ones get a new engine from the store as well.
      target: ['chrome111', 'safari16.4'],
      lib: { entry: at(`../src/phone-reader/${entry}.ts`), formats: ['iife'], name: entry },
    },
  });
  const [{ output }] = result as unknown as [{ output: { type: string; code?: string }[] }];
  return output.find(({ type }) => type === 'chunk')!.code!;
}

export const READER_FILES = {
  main: at('../../mobile/assets/reader/main.js'),
  pdf: at('../../mobile/assets/reader/pdf.js'),
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const entry of ['pdf', 'main'] as const) {
    const code = await scriptOf(entry);
    writeFileSync(READER_FILES[entry], code);
    console.log(`Wrote ${READER_FILES[entry]}, ${Math.round(code.length / 1024)} KB`);
  }
}
