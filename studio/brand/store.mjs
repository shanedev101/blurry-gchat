/**
 * Builds the Chrome Web Store images from the built extension (run npm run build first):
 * promo tile 440x280, marquee 1400x560 and three 1280x800 screenshots, in vi and en.
 * Run from the repository root: node studio/brand/store.mjs
 * The chat page is made up; no real account, name or message is used.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mark } from './mark.mjs';

const dist = fileURLToPath(new URL('../../dist', import.meta.url));
const fontDir = fileURLToPath(new URL('../../src/brand/fonts/', import.meta.url));
// Embedded, because a made-up page cannot load file: fonts.
const font = (name) => `data:font/woff2;base64,${readFileSync(fontDir + name).toString('base64')}`;
const out = 'studio/brand/kit-v2.0/store';

const FONT_CSS = [400, 500, 600]
  .map(
    (w) => `
@font-face{font-family:BVP;font-weight:${w};src:url(${font(`be-vietnam-pro-latin-${w}-normal.woff2`)});unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+20AC}
@font-face{font-family:BVP;font-weight:${w};src:url(${font(`be-vietnam-pro-vietnamese-${w}-normal.woff2`)});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}`
  )
  .join('');

const COPY = {
  vi: {
    head: 'Che tên và tin nhắn trong Google Chat',
    sub: 'Làm mờ hoặc ẩn tên, tin nhắn và ảnh. Một nút che hết trước khi chia sẻ màn hình.',
    caps: [
      'Che tên, tin nhắn và ảnh trong danh sách và cuộc trò chuyện',
      'Một nút che hết trước khi chia sẻ màn hình',
      'Đặt tên riêng cho cuộc trò chuyện, cả trên tiêu đề và tab',
      'Dọn nhiều cuộc trò chuyện cùng lúc, có hoàn tác',
      'Lọc theo thẻ, ghim, nhắc việc và đã xử lý',
    ],
    people: [
      ['Nhóm thiết kế', 'Bản nháp đã sẵn sàng'],
      ['Minh Anh', 'Mai họp lúc 9 giờ nhé'],
      ['Đội kinh doanh', 'Gửi báo giá cho khách'],
      ['Thu Hà', 'Cảm ơn bạn nhiều'],
      ['Dự án Mùa Xuân', 'Đã cập nhật tiến độ'],
      ['Quốc Bảo', 'Để mình xem lại'],
      ['Nhóm vận hành', 'Ca tối ổn định'],
      ['Ngọc Lan', 'Hẹn gặp lại sau'],
    ],
    alias: ['Khách A', 'Khách B'],
    tags: ['bán hàng', 'gấp'],
    msgs: ['Mình gửi bản mới, bạn xem giúp nhé.', 'Ok, chiều nay mình phản hồi.', 'Cảm ơn, đã nhận được.'],
    ask: 'khách',
  },
  en: {
    head: 'Cover names and messages in Google Chat',
    sub: 'Blur or hide names, messages and photos. One button covers everything before you share your screen.',
    caps: [
      'Cover names, messages and photos in the list and the open chat',
      'One button covers everything before you share your screen',
      'Give a conversation your own name, in the title and the tab',
      'Clear many conversations at once, with Undo',
      'Filter by tag, pin, reminder and handled',
    ],
    people: [
      ['Design team', 'The draft is ready'],
      ['Emma Clark', 'Meeting at 9 tomorrow'],
      ['Sales crew', 'Send the quote today'],
      ['Noah Reed', 'Thanks a lot'],
      ['Project Spring', 'Progress is updated'],
      ['Liam Hart', 'Let me take another look'],
      ['Ops team', 'Evening shift is stable'],
      ['Ava Stone', 'Talk to you later'],
    ],
    alias: ['Client A', 'Client B'],
    tags: ['sales', 'urgent'],
    msgs: ['Sending the new version, please take a look.', 'Okay, I will reply this afternoon.', 'Thanks, received.'],
    ask: 'client',
  },
};

const HUES = ['#4d6781', '#76918f', '#8a7a9e', '#9a7f6a', '#5f8a74', '#7a869a', '#6d7f8f', '#8f7f7f'];

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

/** A sidebar row with the structure of the real page (names in bdi, nine levels deep). */
function row(i, [name, text]) {
  return `<span role="listitem" class="IL9EXe PL5Wwe dHI9xe" data-starred="false" data-group-id="space/${'abcdefgh'[i]}" data-display-timestamp="1000"
    style="display:block;position:relative;height:48px;width:260px;box-sizing:border-box">
    <div class="fh7VDd"><div class="LoYJxb" role="link"><div class="Eb3cg"><div class="ajDw2c" style="display:flex;align-items:center;gap:10px;padding:8px 12px">
    <div class="E2XEef"><div class="SwwApf qkl0pe" style="width:32px;height:32px;border-radius:50%;background:${HUES[i]};color:#fff;display:grid;place-items:center;font-size:13px;overflow:hidden">${name[0]}<img class="iiJ4W" src="${PIXEL}" style="display:none"></div></div>
    <div class="JwR1Pc" style="min-width:0"><div class="wzx93"><span class="t5F5nf NXfF8b ojqkvd" role="presentation" style="display:block">
    <span class="yue6if jy2fzc" role="presentation" style="display:block;font-weight:600;font-size:14px"><bdi>${name}</bdi></span>
    <span class="cPjwNc" role="presentation" style="display:block;font-size:12px;color:#4d6781">${text}</span></span></div></div>
    </div></div></div></div></span>`;
}

/** The chat page. `current` is the open conversation, whose name is the title and the tab. */
function chatPage(c, current = 0) {
  const name = c.people[current][0];
  const msg = (i, who, text) =>
    `<div data-is-message="true" style="display:flex;gap:12px;margin:0 0 20px">
       <span class="d8C7wd" style="width:36px;height:36px;border-radius:50%;background:${HUES[i]};flex:none"></span>
       <div><span class="njhDLd" style="font-weight:600;font-size:14px">${who}</span>
       <div class="DTp27d" style="font-size:14px;margin-top:2px">${text}</div></div></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${name} - Chat</title></head>
  <body style="margin:0;font-family:BVP,Arial,sans-serif;background:#fff;color:#131b23;display:flex;height:100vh">
  <style>${FONT_CSS}</style>
  <div class="Y2L8Ee" style="width:260px;background:#f1f3f5;border-right:1px solid #d3dae1;padding-top:12px">${c.people.map((p, i) => row(i, p)).join('')}</div>
  <main style="flex:1;padding:28px 36px">
    <div class="FKiqKb" style="margin-bottom:24px;border-bottom:1px solid #d3dae1;padding-bottom:16px"><div class="EK9Mqd"><span class="YtEe7c GVSFtd"><span class="nk7hB Pa7Iqd NXfF8b" role="presentation">
      <span class="wWf0Bc ojqkvd" style="font-size:22px"><bdi>${name}</bdi></span></span></span></div></div>
    ${msg(1, c.people[1][0], c.msgs[0])}${msg(3, c.people[3][0], c.msgs[1])}${msg(5, c.people[5][0], c.msgs[2])}
  </main></body></html>`;
}

const dataUri = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const markUri = `data:image/svg+xml;utf8,${encodeURIComponent(mark({ small: true }))}`;
const compose = (cap, tab, chat, panel) => `<!doctype html><html><body style="margin:0;width:1280px;height:800px;background:#f1f3f5;font-family:BVP,Arial,sans-serif;color:#2e4256;position:relative">
  <style>${FONT_CSS}</style>
  <div style="height:80px;display:flex;align-items:center;padding:0 24px;font-size:26px;font-weight:600">${cap}</div>
  <div style="position:absolute;left:24px;top:80px;width:820px;height:696px;border:1px solid #d3dae1;border-radius:8px;overflow:hidden;box-sizing:border-box;background:#fff">
    <div style="height:36px;background:#dde3e8;display:flex;align-items:flex-end;padding-left:8px"><div style="background:#fff;border-radius:8px 8px 0 0;height:28px;padding:0 12px;display:flex;align-items:center;gap:8px;font-size:12px;color:#131b23;max-width:240px"><img src="${markUri}" width="14" height="14"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${tab}</span></div></div>
    <img src="${dataUri(chat)}" style="display:block;width:818px;height:658px">
  </div>
  <img src="${dataUri(panel)}" style="position:absolute;left:860px;top:80px;width:400px;height:696px;border:1px solid #d3dae1;border-radius:8px;box-sizing:border-box">
</body></html>`;

const banner = (c, w, h, big) => `<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;background:#2e4256;font-family:BVP,Arial,sans-serif;display:flex;align-items:center;gap:${big ? 56 : 24}px;padding:0 ${big ? 120 : 28}px;box-sizing:border-box">
  <style>${FONT_CSS}</style>
  <img src="data:image/svg+xml;utf8,${encodeURIComponent(mark({ dark: false }))}" width="${big ? 240 : 96}" height="${big ? 240 : 96}">
  <div><div style="color:#f1f3f5;font-weight:600;font-size:${big ? 56 : 24}px;line-height:1.2">${big ? c.head : c.head.split(/ trong | in /)[0]}</div>
  <div style="color:#9fb3c4;font-size:${big ? 26 : 14}px;margin-top:${big ? 16 : 8}px;line-height:1.4">${big ? c.sub : ''}</div></div></body></html>`;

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
    'space/c': meta({ threadId: 'space/c', tags: [c.tags[1]] }),
    'space/d': meta({ threadId: 'space/d', doneAt: 1, doneSeen: 1000 }),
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
    await seed({ 'gcp-lang': lang, 'gcp-settings': shot.settings, 'gcp-threads': shot.threads });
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
    await p.screenshot({ path: `${dir}/${name}.png` });
    await p.close();
  }
}
await context.close();
console.log('store images built');
