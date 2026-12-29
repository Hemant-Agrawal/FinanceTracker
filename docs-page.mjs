// Makes site/docs.html from the readme, so the two never say different things. Run with: npm run site
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Marked } from 'marked';

const REPOSITORY = 'https://github.com/Hemant-Agrawal/RicheButler';
const PARTS = ['Run it on your server', 'Look after your server', 'Use the app'];

const readme = readFileSync('README.md', 'utf8');
/** The same names GitHub gives headings, so links work in both places. */
const idOf = text =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replaceAll(/\s/g, '-');

const sections = PARTS.map(title => {
  const start = readme.indexOf(`\n## ${title}\n`);
  if (start < 0) throw new Error(`The readme has no part called "${title}".`);
  const end = readme.indexOf('\n## ', start + 1);
  return readme.slice(start, end < 0 ? undefined : end);
});

const ids = new Set();
const contents = [];
const linkedIds = [];
let codes = 0;

const marked = new Marked({
  renderer: {
    heading({ tokens, depth, text }) {
      const id = idOf(text);
      if (ids.has(id)) throw new Error(`Two headings are called "${text}".`);
      ids.add(id);
      const html = this.parser.parseInline(tokens);
      if (depth === 2) contents.push({ id, html, items: [] });
      if (depth === 3) contents.at(-1).items.push({ id, html });
      return `<h${depth} id="${id}">${html}</h${depth}>\n`;
    },
    link({ href, tokens }) {
      let to = href;
      if (href.startsWith('#')) linkedIds.push(href.slice(1));
      else if (!/^https?:/.test(href)) {
        if (!existsSync(href.split('#')[0])) throw new Error(`The readme links to "${href}", which does not exist.`);
        to = `${REPOSITORY}/blob/master/${href}`;
      }
      return `<a href="${to}">${this.parser.parseInline(tokens)}</a>`;
    },
    code({ text }) {
      const id = `code-${++codes}`;
      const safe = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      return `<div class="command"><pre id="${id}" tabindex="0"><code>${safe}</code></pre><button class="button plain small" type="button" data-copy="${id}" hidden>Copy</button><span class="said" role="status"></span></div>\n`;
    },
  },
});

const body = sections.map(text => `<section>${marked.parse(text)}</section>`).join('\n');
const lost = linkedIds.find(id => !ids.has(id));
if (lost) throw new Error(`The readme links to "#${lost}", which is not on the documentation page.`);

const list = contents
  .map(
    part =>
      `<li><a href="#${part.id}">${part.html}</a>${
        part.items.length
          ? `<ul>${part.items.map(item => `<li><a href="#${item.id}">${item.html}</a></li>`).join('')}</ul>`
          : ''
      }</li>`
  )
  .join('\n');

const page = readFileSync('site/docs.template.html', 'utf8')
  .replace('<!-- contents -->', () => list)
  .replace('<!-- body -->', () => body);
writeFileSync('site/docs.html', page);
console.log(`site/docs.html written, with ${ids.size} headings.`);
