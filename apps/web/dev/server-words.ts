import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import ts from 'typescript';
import { COUNTRY_CODES } from '../src/lib/countries';
import type { Texts } from '../src/lib/i18n';

// Writes the translations of what the server says in English for the mobile app: npm run words -w @richebutler/web
// They are the same as on the website. The app has the texts of its own pages itself.

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export const WORDS = at('../../mobile/assets/words');
const HISTORY = at('../src/pages/history-words.ts');

function filesIn(folder: string): string[] {
  return readdirSync(folder).flatMap(name => {
    const path = `${folder}/${name}`;
    if (statSync(path).isDirectory()) return filesIn(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

/** Every text in some code. A place for a value is `{}`, because the two sides name them differently. */
function textsOf(path: string): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node)) found.push(node.text);
    if (ts.isTemplateExpression(node)) {
      found.push(node.head.text + node.templateSpans.map(span => `{}${span.literal.text}`).join(''));
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true));
  return found;
}

/** What people can choose as their country. A phone does not know the names, as a browser does. */
const namesOfCountries = () =>
  Object.fromEntries(
    ['en', 'hi', 'de', 'es', 'fr'].map(language => {
      const names = new Intl.DisplayNames(language, { type: 'region' });
      return [language, Object.fromEntries(COUNTRY_CODES.map(code => [code, names.of(code) ?? code]))];
    })
  );

/** What each file holds, by its name. */
export async function wordFiles(): Promise<Record<string, string>> {
  const places = [...filesIn(at('../../server/src')), HISTORY];
  const said = new Set(places.flatMap(textsOf).filter(text => /\p{L}{2}/u.test(text)));
  const shape = (key: string) => key.replace(/\|\w+$/, '').replace(/\{\w+\}/g, '{}');
  const files: Record<string, unknown> = {};
  for (const language of ['hi', 'de', 'es', 'fr']) {
    const { default: known } = (await import(`../src/lib/texts/${language}.ts`)) as { default: Texts };
    files[language] = Object.fromEntries(
      Object.entries(known).filter(([key, text]) => said.has(shape(key)) && text !== key)
    );
  }
  files.countries = namesOfCountries();
  // What each line of the history says, by its action.
  const lines = readFileSync(HISTORY, 'utf8').matchAll(/^ {2}'([a-z_]+\.[a-z_]+)': t\('([^']+)'\)/gm);
  files.history = Object.fromEntries([...lines].map(([, action, text]) => [action, text]));
  return Object.fromEntries(
    Object.entries(files).map(([name, content]) => [`${name}.json`, `${JSON.stringify(content, null, 1)}\n`])
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(WORDS, { recursive: true });
  for (const [name, content] of Object.entries(await wordFiles())) {
    writeFileSync(`${WORDS}/${name}`, content);
    console.log(`Wrote ${WORDS}/${name}, ${Math.round(content.length / 1024)} KB`);
  }
}
