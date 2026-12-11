/**
 * Builds the YouTube thumbnail (1280x720) in vi and en: big words on the left, the covered
 * chat on the right. Run from the repository root after node studio/brand/store.mjs:
 * node studio/release/v2.0.0/thumbnail.mjs
 */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mark, COLOURS } from '../../brand/mark.mjs';
import { FONT_CSS } from '../../brand/scene.mjs';
import { assertLinesFit, lines } from '../../brand/lines.mjs';

const { NAVY, FOG, SILVER } = COLOURS;
const MARK = `data:image/svg+xml;utf8,${encodeURIComponent(mark({ dark: false }))}`;
const COPY = {
  vi: { big: ['Che ngay', 'tin nhắn'], sub: ['Google Chat', 'Tự che khi họp Meet'] },
  en: { big: ['Hide your', 'messages'], sub: ['Google Chat', 'Auto cover in Meet'] },
};

const html = (c, shot) => `<!doctype html><html><body style="margin:0;width:1280px;height:720px;overflow:hidden;position:relative;background:${NAVY};color:${FOG};font-family:BVP,Arial,sans-serif"><style>${FONT_CSS}</style>
  <div style="position:absolute;left:660px;top:90px;width:818px;height:658px;border-radius:24px;transform:rotate(-4deg);box-shadow:0 30px 80px rgb(0 0 0 / 45%);background:url(${shot}) -25px -117px no-repeat"></div>
  <div style="position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:18px"><img src="${MARK}" width="84" height="84"><span style="font-size:44px;font-weight:600">Hushpane</span></div>
  <div style="position:absolute;left:64px;top:210px;width:580px;font-size:112px;font-weight:600;line-height:1.18">${lines(c.big)}</div>
  <div style="position:absolute;left:64px;top:530px;width:580px;font-size:46px;color:${SILVER};line-height:1.4">${lines(c.sub)}</div>
</body></html>`;

const browser = await chromium.launch();
for (const [lang, c] of Object.entries(COPY)) {
  const shot = `data:image/png;base64,${readFileSync(`studio/brand/kit-v2.0/store/${lang}/screenshot-1.png`).toString('base64')}`;
  const path = `studio/release/v2.0.0/${lang}/images/thumbnail-youtube-1280x720.png`;
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.setContent(html(c, shot));
  await page.evaluate(() => document.fonts.ready);
  await assertLinesFit(page, path);
  await page.screenshot({ path });
  await page.close();
  console.log(path);
}
await browser.close();
