import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';
import de from '@/lib/texts/de';
import es from '@/lib/texts/es';
import fr from '@/lib/texts/fr';
import hi from '@/lib/texts/hi';

const SOURCE = fileURLToPath(new URL('../..', import.meta.url));

function filesIn(folder: string): string[] {
  return readdirSync(folder).flatMap(name => {
    const path = `${folder}/${name}`;
    if (statSync(path).isDirectory()) return name === 'texts' ? [] : filesIn(path);
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

/** Every text handed to t() or rich() in the code of the app. */
function used(): Set<string> {
  const found = new Set<string>();
  const read = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node)) found.add(node.text);
    else if (ts.isConditionalExpression(node)) [node.whenTrue, node.whenFalse].forEach(read);
  };
  for (const path of filesIn(SOURCE)) {
    const kind = path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, kind);
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node) && /^(t|rich)$/.test(node.expression.getText()) && node.arguments[0]) {
        read(node.arguments[0]);
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return found;
}

const SERVER = fileURLToPath(new URL('../../../../server/src', import.meta.url));

/** What the server refuses with. A place for a value is `{}`, because the two sides name them differently. */
function ofServer(): Set<string> {
  const found = new Set<string>();
  const shape = (node: ts.Node): string | null => {
    if (ts.isStringLiteralLike(node)) return node.text;
    if (!ts.isTemplateExpression(node)) return null;
    return node.head.text + node.templateSpans.map(span => `{}${span.literal.text}`).join('');
  };
  for (const path of ['core', 'http'].flatMap(folder => filesIn(`${SERVER}/${folder}`))) {
    const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node): void => {
      if (ts.isNewExpression(node) && node.expression.getText() === 'CoreError') {
        const text = node.arguments?.[1] && shape(node.arguments[1]);
        if (text) found.add(text);
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return found;
}

const placesOf = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

const all: [string, Record<string, string>][] = [
  ['Hindi', hi],
  ['German', de],
  ['Spanish', es],
  ['French', fr],
];

it.each(all)('has every text of the app in %s', (_, texts) => {
  // Signs and names alone are the same in every language.
  const missing = [...used()].filter(text => /\p{L}{2}/u.test(text) && !(text in texts));
  expect(missing).toEqual([]);
});

it.each(all)('has every refusal of the server in %s', (_, texts) => {
  const known = new Set(Object.keys(texts).map(text => text.replace(/\{\w+\}/g, '{}')));
  expect([...ofServer()].filter(text => /\p{L}{2}/u.test(text) && !known.has(text))).toEqual([]);
});

it.each(all)('knows the same messages of the server in %s', (_, texts) => {
  expect(Object.keys(hi).filter(text => !(text in texts))).toEqual([]);
});

it.each(all)('keeps all places for values in %s', (_, texts) => {
  const wrong = Object.entries(texts).filter(([en, text]) => `${placesOf(en)}` !== `${placesOf(text)}`);
  expect(wrong).toEqual([]);
});
