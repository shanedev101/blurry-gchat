/**
 * Turns the word Hushpane into outlined paths (Be Vietnam Pro 600) and builds the wordmarks
 * and horizontal lockups. Needs the dev tools: npm i --no-save opentype.js wawoff2
 * Run from the repository root: node studio/brand/wordmark.mjs
 */
import opentype from 'opentype.js';
import wawoff2 from 'wawoff2';
import { readFileSync, writeFileSync } from 'node:fs';
import { COLOURS, mark } from './mark.mjs';

const WORD = 'Hushpane';
const woff = readFileSync('src/brand/fonts/be-vietnam-pro-latin-600-normal.woff2');
const ttf = await wawoff2.decompress(woff);
const font = opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength));

const SIZE = 112;
const path = font.getPath(WORD, 0, 0, SIZE, { kerning: true });
const box = path.getBoundingBox();
const round = (v) => Math.round(v * 100) / 100;
const n = (v) => String(round(v));
/** Path data from the glyph commands (M, L, Q, C, Z), absolute coordinates. */
const d = path.commands
  .map((c) => {
    if (c.type === 'Z') return 'Z';
    if (c.type === 'M' || c.type === 'L') return `${c.type}${n(c.x)} ${n(c.y)}`;
    if (c.type === 'Q') return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
    return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
  })
  .join('');
const width = round(box.x2 - box.x1);
const height = round(box.y2 - box.y1);

const wordSvg = (fill) =>
  `<svg viewBox="${round(box.x1 - 8)} ${round(box.y1 - 8)} ${width + 16} ${height + 16}" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="${d}" fill="${fill}"/></svg>\n`;

/** Square mark on the left, the word on the right, centred on the mark. */
function lockup(onLight) {
  const inner = mark({ dark: onLight }).replace(/^<svg[^>]*>|<\/svg>\n?$/g, '');
  const fill = onLight ? COLOURS.NAVY : COLOURS.FOG;
  const gap = 24;
  const x = 256 + gap - box.x1;
  const y = 128 - (box.y1 + box.y2) / 2;
  const total = round(256 + gap + width + 16);
  return `<svg viewBox="0 0 ${total} 256" fill="none" xmlns="http://www.w3.org/2000/svg">${inner}<path transform="translate(${round(x)} ${round(y)})" d="${d}" fill="${fill}"/></svg>\n`;
}

const dir = 'studio/brand/kit-v2.0/svg';
writeFileSync(`${dir}/wordmark_navy.svg`, wordSvg(COLOURS.NAVY));
writeFileSync(`${dir}/wordmark_white.svg`, wordSvg('#FFFFFF'));
writeFileSync(`${dir}/lockup_horizontal_on_light.svg`, lockup(true));
writeFileSync(`${dir}/lockup_horizontal_on_dark.svg`, lockup(false));
console.log('wordmark built', width, height);
