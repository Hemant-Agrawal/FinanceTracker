// Fails when a page links to a page, file or heading that does not exist. Runs after every build.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const HOST = 'https://guide.test';
const BASE = '/RicheButler/docs/';
const pages = readdirSync('dist', { recursive: true }).filter(file => file.endsWith('.html'));
const texts = new Map(pages.map(file => [join('dist', file), readFileSync(join('dist', file), 'utf8')]));
const problems = new Set();
let count = 0;

for (const [file, text] of texts) {
  const here = `${HOST}${BASE}${file.slice('dist/'.length).replace(/index\.html$/, '')}`;
  for (const [, raw] of text.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = new URL(raw.replaceAll('&amp;', '&'), here);
    if (url.origin !== HOST) continue;
    count++;
    // The landing page lives beside this one, and is not part of this build.
    if (!url.pathname.startsWith(BASE)) {
      problems.add(`${file}: ${raw} leaves the guide`);
      continue;
    }
    let target = join('dist', decodeURIComponent(url.pathname.slice(BASE.length)));
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
    if (!existsSync(target)) problems.add(`${file}: ${raw} does not exist`);
    else if (url.hash && !texts.get(target)?.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)) {
      problems.add(`${file}: ${raw} has no such heading`);
    }
  }
}

if (problems.size > 0) {
  console.error([...problems].join('\n'));
  process.exit(1);
}
console.log(`${count} links on ${pages.length} pages are fine.`);
