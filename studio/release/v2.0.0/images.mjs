/**
 * Builds the channel images for this release: avatar, banners and post images, in vi and en.
 * Run from the repository root after node studio/brand/store.mjs:
 * node studio/release/v2.0.0/images.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { mark, symbol, COLOURS } from '../../brand/mark.mjs';
import { FONT_CSS } from '../../brand/scene.mjs';
import { assertLinesFit, lines } from '../../brand/lines.mjs';

const here = 'studio/release/v2.0.0';
const { NAVY, FOG, SILVER } = COLOURS;
const svgUri = (s) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
const png = (path) => `data:image/png;base64,${readFileSync(path).toString('base64')}`;
const MARK = svgUri(mark({ dark: false }));

const COPY = {
  vi: {
    head: ['Che tin nhắn, ghim và gắn thẻ', 'trong Google Chat'],
    sub: ['Tự che khi bạn trình bày trong Meet.', 'Ghim, gắn thẻ và nhắc việc như báo thức.'],
    foot: ['Tiện ích Chrome. Mã nguồn mở. Dữ liệu ở lại máy bạn.'],
  },
  en: {
    head: ['Blur, pin and tag', 'your Google Chat'],
    sub: ['Covers itself while you present in Meet.', 'Pin, tag and set reminders that ring.'],
    foot: ['Chrome extension. Open source. Your data stays on your device.'],
  },
};

const page = (w, h, body) => `<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${NAVY};color:${FOG};font-family:BVP,Arial,sans-serif"><style>${FONT_CSS}</style>${body}</body></html>`;

/** Mark, name and statement in one row, centred, so platform crops keep it. */
const banner = (c, w, h, size) => page(w, h, `<div style="height:100%;display:flex;align-items:center;justify-content:center;gap:${size * 0.5}px">
  <img src="${MARK}" width="${size * 2.2}" height="${size * 2.2}">
  <div><div style="font-size:${size}px;font-weight:600;line-height:1.1">Hushpane</div>
  <div style="font-size:${size * 0.48}px;margin-top:${size * 0.2}px;line-height:1.35">${lines(c.head)}</div>
  <div style="font-size:${size * 0.3}px;margin-top:${size * 0.15}px;color:${SILVER};line-height:1.4">${lines(c.sub)}</div></div></div>`);

const post = (c, w, h, shot) => page(w, h, `<div style="height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 64px;gap:${h > w ? 64 : 36}px">
  <div style="display:flex;align-items:center;gap:20px"><img src="${MARK}" width="80" height="80"><span style="font-size:40px;font-weight:600">Hushpane</span></div>
  <div style="font-size:${h > w ? 68 : 58}px;font-weight:600;line-height:1.25">${lines(c.head)}</div>
  <img src="${shot}" style="width:100%;border-radius:16px">
  <div style="font-size:28px;color:${SILVER};line-height:1.45">${lines(c.foot)}</div></div>`);

const browser = await chromium.launch();
async function shoot(html, width, height, path) {
  const p = await browser.newPage({ viewport: { width, height } });
  await p.setContent(html);
  await p.evaluate(() => document.fonts.ready);
  await assertLinesFit(p, path);
  await p.screenshot({ path });
  await p.close();
}

for (const [lang, c] of Object.entries(COPY)) {
  const dir = `${here}/${lang}/images`;
  mkdirSync(dir, { recursive: true });
  // Full bleed navy with the symbol inside the circle that platforms crop to.
  const avatar = page(1024, 1024, `<img src="${svgUri(symbol(FOG))}" style="width:1024px;height:1024px">`);
  await shoot(avatar, 1024, 1024, `${dir}/avatar-1024.png`);
  await shoot(banner(c, 1500, 500, 96), 1500, 500, `${dir}/banner-x-1500x500.png`);
  await shoot(banner(c, 1640, 624, 104), 1640, 624, `${dir}/cover-facebook-1640x624.png`);
  // YouTube keeps only the central 1546x423 on small screens.
  await shoot(banner(c, 2560, 1440, 100), 2560, 1440, `${dir}/banner-youtube-2560x1440.png`);
  const shot = png(`studio/brand/kit-v2.0/store/${lang}/screenshot-3.png`);
  await shoot(post(c, 1080, 1080, shot), 1080, 1080, `${dir}/post-1080x1080.png`);
  await shoot(post(c, 1080, 1920, shot), 1080, 1920, `${dir}/story-1080x1920.png`);
}
await browser.close();
console.log('release images built');
