/**
 * Builds the Hushpane kit: SVGs in kit-v2.0/svg and PNG icons in ../../icons.
 * Run from the repository root: node studio/brand/kit.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { COLOURS, mark, symbol } from './mark.mjs';

const svgDir = 'studio/brand/kit-v2.0/svg';
mkdirSync(svgDir, { recursive: true });

const files = {
  'mark_dark.svg': mark(),
  'mark_light.svg': mark({ dark: false }),
  'mark_small_dark.svg': mark({ small: true }),
  'mark_small_light.svg': mark({ small: true, dark: false }),
  'symbol_navy.svg': symbol(COLOURS.NAVY),
  'symbol_white.svg': symbol('#FFFFFF'),
  'symbol_black.svg': symbol('#000000'),
  'symbol_small_navy.svg': symbol(COLOURS.NAVY, true),
};
for (const [name, text] of Object.entries(files)) writeFileSync(`${svgDir}/${name}`, text);

const browser = await chromium.launch();
const page = await browser.newPage();
const icons = { 16: 'mark_small_dark.svg', 32: 'mark_small_dark.svg', 48: 'mark_dark.svg', 128: 'mark_dark.svg' };
for (const [size, name] of Object.entries(icons)) {
  const s = Number(size);
  await page.setViewportSize({ width: s, height: s });
  await page.setContent(
    `<body style="margin:0;background:transparent"><img src="data:image/svg+xml;utf8,${encodeURIComponent(files[name])}" width="${s}" height="${s}"></body>`
  );
  await page.screenshot({ path: `icons/icon${s}.png`, omitBackground: true });
}
await browser.close();
console.log('kit built');
