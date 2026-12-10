/**
 * Builds the release clip (9:16 and 16:9, vi and en, silent, captions burned in) from the
 * built extension running on the made-up chat page. Needs ffmpeg on PATH and npm run build.
 * Run from the repository root: node studio/release/v2.0.0/video.mjs
 */
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mark, COLOURS } from '../../brand/mark.mjs';
import { COPY, FONT_CSS, chatPage } from '../../brand/scene.mjs';
import { assertLinesFit, lines } from '../../brand/lines.mjs';

const here = 'studio/release/v2.0.0';
const dist = fileURLToPath(new URL('../../../dist', import.meta.url));
const { NAVY, FOG, SILVER } = COLOURS;
const FPS = 30;
const FADE = 0.35;

const LINES = {
  vi: {
    open: ['Người ngồi cạnh đang đọc', 'được tin nhắn của bạn?'],
    blur: ['Bật Hushpane, tên và', 'tin nhắn mờ đi ngay.'],
    hover: ['Cần đọc?', 'Rê chuột vào là hiện.'],
    meeting: ['Trình bày trong Google Meet?', 'Chat tự được che.'],
    alarm: ['Đến giờ trả lời khách?', 'Hushpane nhắc như báo thức.'],
    filter: ['Ghim, gắn thẻ và nhắc việc', 'để không sót cuộc nào.'],
    cta: ['Che tin nhắn. Quản lý cuộc trò chuyện.', 'Mã nguồn mở, dữ liệu không rời máy bạn.'],
  },
  en: {
    open: ['Can the person next to you', 'read your messages?'],
    blur: ['Turn on Hushpane and', 'your chat blurs at once.'],
    hover: ['Need to read one?', 'Just point at it.'],
    meeting: ['Presenting in Google Meet?', 'Your chat covers itself.'],
    alarm: ['Time to reply to a client?', 'It rings like an alarm.'],
    filter: ['Pin, tag and set reminders', 'so nothing slips.'],
    cta: ['Blur your chats. Keep them organized.', 'Open source, nothing leaves your device.'],
  },
};
/** Seconds each scene stays, long enough to read its caption. */
const LENGTHS = { open: 3.6, blur: 3.6, hover: 3.2, meeting: 3.8, alarm: 3.8, filter: 3.8, cta: 3.5 };

const none = { namesMode: 'off', previewMode: 'off', avatarsMode: 'off', chatNamesMode: 'off', chatMode: 'off', chatAvatarsMode: 'off' };
const cover = { namesMode: 'blur', previewMode: 'blur', avatarsMode: 'blur', chatNamesMode: 'blur', chatMode: 'blur', chatAvatarsMode: 'blur', hoverReveal: true };
const uri = (buf) => `data:image/png;base64,${buf.toString('base64')}`;

/** Screenshots of the real extension in each state, one per scene. */
async function capture(lang) {
  const c = COPY[lang];
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
  });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  const id = new URL(worker.url()).host;
  await context.route('https://chat.google.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: chatPage(c) })
  );
  const seed = async (items) => {
    const p = await context.newPage();
    await p.goto(`chrome-extension://${id}/popup.html`);
    await p.evaluate((d) => chrome.storage.local.set(d), items);
    await p.close();
  };
  const chat = async (settings, hover) => {
    await seed({ 'gcp-lang': lang, 'gcp-settings': settings, 'gcp-threads': {} });
    const page = await context.newPage();
    await page.setViewportSize({ width: 700, height: 520 });
    await page.goto('https://chat.google.com/app/chat/a');
    await page.waitForSelector('html[data-gcp-ready]');
    if (hover) await page.locator('.DTp27d').first().hover();
    await page.waitForTimeout(600);
    const shot = uri(await page.screenshot());
    const at = hover ? await page.locator('.DTp27d').first().boundingBox() : null;
    await page.close();
    return { shot, at };
  };

  const open = await chat(none);
  const blur = await chat(cover);
  const hover = await chat(cover, true);
  const meeting = await chat({ ...cover, meeting: true });

  const meta = (threadId, extra) => ({ threadId, pinned: false, following: false, tags: [], updatedAt: 1, ...extra });
  // A reminder that comes due while the page is open, so the alarm box appears.
  await seed({ 'gcp-lang': lang, 'gcp-settings': none, 'gcp-threads': {} });
  const ringing = await context.newPage();
  await ringing.setViewportSize({ width: 700, height: 520 });
  await ringing.goto('https://chat.google.com/app/chat/a');
  await ringing.waitForSelector('html[data-gcp-ready]');
  await seed({ 'gcp-threads': { 'space/c': meta('space/c', { originalTitle: c.people[2][0], remindAt: 5 }) } });
  await ringing.waitForSelector('#gcp-alarm');
  await ringing.waitForTimeout(2500);
  const alarm = { shot: uri(await ringing.screenshot()), at: null };
  await ringing.close();
  await seed({
    'gcp-lang': lang,
    'gcp-settings': none,
    'gcp-panel-layout': { order: ['unflow', 'privacy', 'guide', 'backup'], collapsed: { privacy: true, guide: true, backup: true } },
    'gcp-threads': {
      'space/b': meta('space/b', { originalTitle: c.people[1][0], pinned: true, tags: [c.tags[0]] }),
      'space/c': meta('space/c', { originalTitle: c.people[2][0], remindAt: 5, tags: [c.tags[1]] }),
      'space/e': meta('space/e', { originalTitle: c.people[4][0] }),
      'space/f': meta('space/f', { originalTitle: c.people[5][0], doneAt: 1 }),
    },
  });
  const panel = await context.newPage();
  await panel.setViewportSize({ width: 400, height: 640 });
  await panel.goto(`chrome-extension://${id}/popup.html`);
  await panel.waitForTimeout(700);
  const filter = { shot: uri(await panel.screenshot()), at: null };
  await context.close();
  return { open, blur, hover, meeting, alarm, filter };
}

/** A page whose window.seek(seconds) draws that moment of the clip. */
function stage(lang, shots, w, h) {
  const tall = h > w;
  const names = Object.keys(LENGTHS);
  let t = 0;
  const times = names.map((n) => ({ from: t, to: (t += LENGTHS[n]) }));
  const imageBox = tall ? 'left:40px;top:640px;width:1000px;height:820px' : 'left:360px;top:250px;width:1200px;height:790px';
  const caption = tall
    ? 'left:80px;right:80px;top:270px;height:320px;font-size:64px'
    : 'left:120px;right:120px;top:50px;height:170px;font-size:56px';
  const scenes = names
    .map((n, i) => {
      if (n === 'cta') {
        return `<section id="s${i}"><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;padding:0 90px;text-align:center">
          <img src="data:image/svg+xml;utf8,${encodeURIComponent(mark({ dark: false }))}" width="300" height="300">
          <div style="font-size:110px;font-weight:600">Hushpane</div>
          <div style="font-size:46px;color:${SILVER};line-height:1.4">${lines(LINES[lang][n])}</div></div></section>`;
      }
      const { shot, at } = shots[n];
      // The pointer sits on the revealed message, in the same coordinates as the 700px wide shot.
      const pointer = at
        ? `<svg width="44" height="44" viewBox="0 0 24 24" style="position:absolute;left:${((at.x + 150) / 700) * 100}%;top:${((at.y + 10) / 520) * 100}%"><path d="M3 2l7 19 2.5-7.5L20 11z" fill="#000" stroke="#fff" stroke-width="1.5"/></svg>`
        : '';
      return `<section id="s${i}"><div style="position:absolute;${caption};display:flex;align-items:center;justify-content:center;text-align:center;font-weight:600;line-height:1.28"><div>${lines(tall ? LINES[lang][n] : [LINES[lang][n].join(' ')])}</div></div>
        <div style="position:absolute;${imageBox};display:flex;align-items:center;justify-content:center"><div class="zoom" style="position:relative;max-width:100%;max-height:100%">
        <img src="${shot}" style="display:block;${n === 'filter' ? `height:${tall ? 960 : 790}px;` : `width:${tall ? 1000 : 1060}px;`}border-radius:20px">${pointer}</div></div></section>`;
    })
    .join('');
  return {
    seconds: t,
    html: `<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${NAVY};color:${FOG};font-family:BVP,Arial,sans-serif">
<style>${FONT_CSS} section{position:absolute;inset:0;opacity:0}</style>${scenes}
<script>
  const times = ${JSON.stringify(times)};
  window.seek = (s) => times.forEach(({ from, to }, i) => {
    const el = document.getElementById('s' + i);
    // The first scene is fully there on frame one, and the last one stays.
    const fadeIn = i === 0 ? 1 : Math.min(1, Math.max(0, (s - from) / ${FADE}));
    el.style.opacity = s < to || i === times.length - 1 ? fadeIn : Math.max(0, 1 - (s - to) / ${FADE});
    const zoom = el.querySelector('.zoom');
    if (zoom) zoom.style.transform = 'scale(' + (1 + 0.04 * Math.min(1, Math.max(0, (s - from) / (to - from)))) + ')';
  });
</script></body></html>`,
  };
}

const browser = await chromium.launch();
for (const lang of Object.keys(LINES)) {
  const shots = await capture(lang);
  const dir = `${here}/${lang}/video`;
  mkdirSync(dir, { recursive: true });
  for (const [name, w, h] of [['hushpane-9x16', 1080, 1920], ['hushpane-16x9', 1920, 1080]]) {
    const { html, seconds } = stage(lang, shots, w, h);
    const frames = mkdtempSync(join(tmpdir(), 'hushpane-'));
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await assertLinesFit(page, `${lang}/${name}`, 60);
    const total = Math.round(seconds * FPS);
    for (let i = 0; i < total; i++) {
      await page.evaluate((s) => window.seek(s), i / FPS);
      await page.screenshot({ path: join(frames, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    await page.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(frames, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', `${dir}/${name}.mp4`]);
    rmSync(frames, { recursive: true, force: true });
    console.log(`${dir}/${name}.mp4 ${seconds.toFixed(1)}s`);
  }
}
await browser.close();
