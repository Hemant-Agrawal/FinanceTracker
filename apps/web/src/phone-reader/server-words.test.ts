// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { wordFiles, WORDS } from '../../dev/server-words';

it('gives the mobile app the newest words. If not, run: npm run words -w @richebutler/web', async () => {
  for (const [name, content] of Object.entries(await wordFiles())) {
    const kept = await readFile(`${WORDS}/${name}`, 'utf8');
    // The names of countries come from Node, which changes them now and then. Only which ones there are matters.
    const shape = (text: string) => (name === 'countries.json' ? text.replace(/": ".*"/g, '') : text);
    expect(shape(kept) === shape(content), name).toBe(true);
  }
}, 60_000);
