// Draws public/signin-night.svg and src/signin/night-windows.ts: a neighbourhood at night, for the sign-in pages. Our own artwork, no outside images.
// Run again after a change: node scripts/night-scene.mjs
import { writeFileSync } from 'node:fs';

const WIDTH = 1672;
const HEIGHT = 941;

let state = 41;
const random = () => {
  state = (state * 1664525 + 1013904223) >>> 0;
  return state / 2 ** 32;
};
const between = (low, high) => low + random() * (high - low);
const box = (x, y, w, h) => `M${Math.round(x)} ${Math.round(y)}h${Math.round(w)}v${Math.round(h)}h${-Math.round(w)}z`;

/** Unlit windows in the part of the picture that stays visible. Some of them light up now and then. */
const dark = [];

const LIGHTS = { warm: '#f0b866', soft: '#a9753a', cool: '#b9cdf2' };

/** One row of apartment blocks. Rows are drawn from far to near. */
function row({ roof, vary, blockWidth, fill, window, gap, lit, tanks, spareAbove = 0 }) {
  let blocks = '';
  const lights = { warm: '', soft: '', cool: '' };
  for (let x = -30; x < WIDTH; ) {
    const width = between(...blockWidth);
    const top = roof + between(-vary, vary);
    blocks += box(x, top, width, HEIGHT - top);
    // Stairwell head, water tank and aerial, as on most Indian rooftops.
    if (tanks && random() < 0.8) {
      const stairs = x + between(0.1, 0.5) * width;
      blocks += box(stairs, top - 20, 34, 20);
      const tank = x + between(0.6, 0.8) * width;
      blocks += box(tank, top - 6, 24, 6) + box(tank + 2, top - 25, 20, 19) + box(tank + 7, top - 29, 10, 4);
      if (random() < 0.6) blocks += box(stairs + 16, top - 52, 2, 32) + box(stairs + 8, top - 48, 18, 2);
    }
    const [w, h] = window;
    const columns = Math.floor((width - gap[0]) / (w + gap[0]));
    const inset = (width - columns * (w + gap[0]) + gap[0]) / 2;
    for (let y = top + gap[1]; y < HEIGHT - 20; y += h + gap[1]) {
      for (let column = 0; column < columns; column++) {
        if (random() > lit) {
          const left = Math.round(x + inset + column * (w + gap[0]));
          if (y + h < spareAbove && left < 1000) dark.push({ x: left, y: Math.round(y), width: w, height: h });
          continue;
        }
        const kind = random();
        lights[kind < 0.45 ? 'warm' : kind < 0.85 ? 'soft' : 'cool'] += box(x + inset + column * (w + gap[0]), y, w, h);
      }
    }
    x += width + between(0, 14);
  }
  const drawn = Object.entries(lights).map(([kind, path]) => `<path fill="${LIGHTS[kind]}" d="${path}"/>`);
  return `<path fill="${fill}" d="${blocks}"/>${drawn.join('')}`;
}

const stars = Array.from({ length: 70 }, () => box(between(0, WIDTH), between(0, 420), 1.6, 1.6)).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#05070d"/><stop offset=".55" stop-color="#0e1730"/><stop offset=".8" stop-color="#1c2747"/></linearGradient></defs>
<path fill="url(#sky)" d="M0 0h${WIDTH}v${HEIGHT}H0z"/>
<path fill="#8fa0c8" opacity=".5" d="${stars}"/>
<g opacity=".55">${row({ roof: 575, vary: 45, blockWidth: [60, 130], fill: '#141d38', window: [5, 6], gap: [8, 11], lit: 0.16 })}</g>
${row({ roof: 665, vary: 40, blockWidth: [110, 200], fill: '#0c1224', window: [9, 11], gap: [13, 17], lit: 0.17, tanks: true, spareAbove: 745 })}
${row({ roof: 790, vary: 34, blockWidth: [170, 290], fill: '#060911', window: [16, 19], gap: [24, 27], lit: 0.2, tanks: true, spareAbove: HEIGHT })}
</svg>
`;
writeFileSync(new URL('../public/signin-night.svg', import.meta.url), svg);

const chosen = Array.from({ length: 12 }, () => dark.splice(Math.floor(random() * dark.length), 1)[0]);
const rows = chosen.map(item => `  { x: ${item.x}, y: ${item.y}, width: ${item.width}, height: ${item.height} },`);
writeFileSync(
  new URL('../src/signin/night-windows.ts', import.meta.url),
  `/** Written by scripts/night-scene.mjs, so the lights sit exactly on windows in the picture. */
export const NIGHT_WINDOWS = [
${rows.join('\n')}
];
`
);
console.log(`${Math.round(svg.length / 1024)} KB`);
