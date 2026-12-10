/**
 * Builds the Chrome Web Store images from the built extension (run npm run build first):
 * promo tile 440x280, marquee 1400x560 and five 1280x800 screenshots, in vi and en.
 * Run from the repository root: node studio/brand/store.mjs
 * The chat page is made up; no real account, name or message is used.
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mark } from './mark.mjs';
import { assertLinesFit, keep, lines } from './lines.mjs';
import { COPY, FONT_CSS, chatPage } from './scene.mjs';

const dist = fileURLToPath(new URL('../../dist', import.meta.url));
const out = 'studio/brand/kit-v2.0/store';

const dataUri = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const markUri = `data:image/svg+xml;utf8,${encodeURIComponent(mark({ small: true }))}`;
const compose = (cap, tab, chat, panel) => `<!doctype html><html><body style="margin:0;width:1280px;height:800px;background:#f1f3f5;font-family:BVP,Arial,sans-serif;color:#2e4256;position:relative">
  <style>${FONT_CSS}</style>
  <div style="height:80px;display:flex;align-items:center;padding:0 24px;font-size:26px;font-weight:600">${keep(cap)}</div>
  <div style="position:absolute;left:24px;top:80px;width:820px;height:696px;border:1px solid #d3dae1;border-radius:8px;overflow:hidden;box-sizing:border-box;background:#fff">
    <div style="height:36px;background:#dde3e8;display:flex;align-items:flex-end;padding-left:8px"><div style="background:#fff;border-radius:8px 8px 0 0;height:28px;padding:0 12px;display:flex;align-items:center;gap:8px;font-size:12px;color:#131b23;max-width:240px"><img src="${markUri}" width="14" height="14"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${tab}</span></div></div>
    <img src="${dataUri(chat)}" style="display:block;width:818px;height:658px">
  </div>
  <img src="${dataUri(panel)}" style="position:absolute;left:860px;top:80px;width:400px;height:696px;border:1px solid #d3dae1;border-radius:8px;box-sizing:border-box">
</body></html>`;

const banner = (c, w, h, big) => `<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;background:#2e4256;font-family:BVP,Arial,sans-serif;display:flex;align-items:center;gap:${big ? 56 : 24}px;padding:0 ${big ? 120 : 28}px;box-sizing:border-box">
  <style>${FONT_CSS}</style>
  <img src="data:image/svg+xml;utf8,${encodeURIComponent(mark({ dark: false }))}" width="${big ? 240 : 96}" height="${big ? 240 : 96}">
  <div><div style="color:#f1f3f5;font-weight:600;font-size:${big ? 56 : 28}px;line-height:1.25">${lines(big ? c.head : c.tile)}</div>
  <div style="color:#9fb3c4;font-size:${big ? 26 : 14}px;margin-top:${big ? 16 : 8}px;line-height:1.4">${big ? lines(c.sub) : ''}</div></div></body></html>`;

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const id = new URL(worker.url()).host;

async function seed(items) {
  const p = await context.newPage();
  await p.goto(`chrome-extension://${id}/popup.html`);
  await p.evaluate((d) => chrome.storage.local.set(d), items);
  await p.close();
}

for (const lang of ['vi', 'en']) {
  const c = COPY[lang];
  const dir = `${out}/${lang}`;
  mkdirSync(dir, { recursive: true });
  const cover = { namesMode: 'blur', previewMode: 'blur', avatarsMode: 'blur', chatNamesMode: 'blur', chatMode: 'blur', chatAvatarsMode: 'blur' };
  const none = { namesMode: 'off', previewMode: 'off', avatarsMode: 'off', chatNamesMode: 'off', chatMode: 'off', chatAvatarsMode: 'off' };
  const meta = (extra) => ({ pinned: false, following: false, tags: [], updatedAt: 1, ...extra });
  const threads = {
    'space/b': meta({ threadId: 'space/b', alias: c.alias[0], pinned: true, tags: [c.tags[0]] }),
    'space/c': meta({ threadId: 'space/c', originalTitle: c.people[2][0], tags: [c.tags[1]] }),
    'space/d': meta({ threadId: 'space/d', originalTitle: c.people[3][0], doneAt: 1, doneSeen: 1000 }),
    'space/e': meta({ threadId: 'space/e', alias: c.alias[1], remindAt: Date.now() + 7200_000 }),
  };

  const shots = [
    { settings: cover, threads: {}, current: 0, act: async () => {} },
    { settings: { ...cover, meeting: true }, threads: {}, current: 0, act: async () => {} },
    { settings: cover, threads, current: 1, act: async () => {} },
    {
      settings: none,
      threads,
      current: 0,
      act: async (page) => {
        await page.keyboard.press('Control+Shift+K');
        await page.waitForTimeout(300);
      },
    },
    { settings: { ...none, focus: 'open' }, threads, current: 0, act: async () => {} },
  ];

  for (const [i, shot] of shots.entries()) {
    // The last three are about conversations, so that section is the one open in the panel.
    const collapsed = i > 1 ? { privacy: true, guide: true, backup: true } : {};
    const layout = { order: ['privacy', 'unflow', 'guide', 'backup'], collapsed };
    await seed({ 'gcp-lang': lang, 'gcp-settings': shot.settings, 'gcp-threads': shot.threads, 'gcp-panel-layout': layout });
    await context.route('https://chat.google.com/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: chatPage(c, shot.current) }));
    const page = await context.newPage();
    await page.setViewportSize({ width: 818, height: 658 });
    await page.goto(`https://chat.google.com/app/chat/${'abcdefgh'[shot.current]}`);
    await page.waitForSelector('html[data-gcp-ready]');
    await page.waitForTimeout(500);
    await shot.act(page);
    const chat = await page.screenshot();
    const tabTitle = await page.title();
    await page.close();
    await context.unroute('https://chat.google.com/**');

    const panel = await context.newPage();
    await panel.setViewportSize({ width: 400, height: 696 });
    await panel.goto(`chrome-extension://${id}/popup.html`);
    await panel.waitForTimeout(500);
    const panelShot = await panel.screenshot();
    await panel.close();

    const sheet = await context.newPage();
    await sheet.setViewportSize({ width: 1280, height: 800 });
    await sheet.setContent(compose(c.caps[i], tabTitle, chat, panelShot));
    await sheet.waitForTimeout(300);
    await sheet.screenshot({ path: `${dir}/screenshot-${i + 1}.png` });
    await sheet.close();
  }

  for (const [name, w, h, big] of [['promo-tile', 440, 280, false], ['marquee', 1400, 560, true]]) {
    const p = await context.newPage();
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(banner(c, w, h, big));
    await p.waitForTimeout(300);
    await assertLinesFit(p, `${lang}/${name}`);
    await p.screenshot({ path: `${dir}/${name}.png` });
    await p.close();
  }
}
await context.close();
console.log('store images built');
