/**
 * Release checks that drive the real panel and the built content script together:
 * panel widths and languages, settings reaching the page, master switch, meeting mode,
 * backup and clear, icon and manifest, unread prefix, and a long list under load.
 */
import { test, expect, filterOf } from './fixtures';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const panelUrl = (id: string) => `chrome-extension://${id}/popup.html`;

async function openSection(panel: Page, id: string): Promise<void> {
  const section = panel.locator(`[data-section-id="${id}"]`);
  if (!(await section.locator('.psec-body').isVisible())) await section.locator('.psec-head').click();
}

const seg = (panel: Page, group: string, val: string) =>
  panel.locator(`#${group} .seg[data-val="${val}"]`);

for (const width of [320, 400, 640]) {
  for (const lang of ['vi', 'en'] as const) {
    test(`panel fits at ${width}px in ${lang}`, async ({ context, extensionId }, info) => {
      const panel = await context.newPage();
      await panel.setViewportSize({ width, height: 900 });
      await panel.goto(panelUrl(extensionId));
      await panel.locator(`[data-lang="${lang}"]`).click();
      for (const id of ['privacy', 'unflow', 'guide', 'backup']) {
        const s = panel.locator(`[data-section-id="${id}"]`);
        if ((await s.count()) && !(await s.locator('.psec-body').isVisible())) {
          await s.locator('.psec-head').click();
        }
      }
      const report = await panel.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const clipped = [...document.querySelectorAll<HTMLElement>('button, label, .row-label, .row-desc, h1, h2, p')]
          .filter((el) => el.offsetParent !== null && el.scrollWidth > el.clientWidth + 1)
          .map((el) => `${el.tagName}.${el.className}:${(el.textContent || '').trim().slice(0, 30)}`);
        return { overflow, clipped };
      });
      const shots = process.env.SHOTS_DIR;
      const file = `panel-${width}-${lang}.png`;
      await panel.screenshot({ path: shots ? `${shots}/${file}` : info.outputPath(file), fullPage: true });
      expect(report.overflow).toBeLessThanOrEqual(0);
      expect(report.clipped).toEqual([]);
    });
  }
}

test('panel settings reach the page, persist, and the master switch restores everything', async ({
  context,
  extensionId,
  openChat,
}) => {
  const chat = await openChat();
  const panel = await context.newPage();
  await panel.goto(panelUrl(extensionId));

  // Defaults cover the list only; the open chat is still readable.
  await expect.poll(() => filterOf(chat, '.Vb5pDe')).toBe('blur(3px)');
  expect(await filterOf(chat, '.DTp27d')).toBe('none');
  expect(await chat.title()).toBe('Lan Nguyen - Chat');

  await seg(panel, 'chatNamesMode', 'blur').click();
  await seg(panel, 'chatMode', 'blur').click();
  await expect.poll(() => filterOf(chat, '#chat-title')).toContain('blur');
  await expect.poll(() => filterOf(chat, '.DTp27d')).toContain('blur');
  await expect.poll(() => chat.title()).toBe('Chat');

  await seg(panel, 'chatMode', 'hide').click();
  await expect
    .poll(() => chat.locator('.DTp27d').evaluate((el) => getComputedStyle(el).visibility + getComputedStyle(el).opacity))
    .not.toBe('visible1');

  await seg(panel, 'chatMode', 'off').click();
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('none');
  await seg(panel, 'chatMode', 'blur').click();

  // Saved settings survive a reload of both pages.
  await chat.reload();
  await chat.waitForSelector('html[data-gcp-ready]');
  expect(await filterOf(chat, '.DTp27d')).toContain('blur');
  await expect.poll(() => chat.title()).toBe('Chat');
  await panel.reload();
  await expect(seg(panel, 'chatMode', 'blur')).toHaveClass(/active/);

  // Hover reveal: on shows the real text under the pointer, off never does.
  const row = chat.locator('span[role="listitem"]').first();
  await row.hover();
  await expect.poll(() => filterOf(chat, '.Vb5pDe')).toMatch(/^(none|blur\(0px\))$/);
  await chat.mouse.move(600, 400);
  const hover = panel.locator('#hoverReveal');
  await panel.bringToFront();
  await openSection(panel, 'privacy');
  if (await hover.isChecked()) await panel.locator('#row-hoverReveal').click();
  await chat.bringToFront();
  await row.hover();
  await expect.poll(() => filterOf(chat, '.Vb5pDe')).toContain('blur');

  // Master off puts everything back and removes the toolbar; on brings it back.
  await panel.bringToFront();
  await panel.locator('.master').click();
  await panel.locator('#confirm-ok').click();
  await expect.poll(() => filterOf(chat, '.Vb5pDe')).toBe('none');
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('none');
  await expect.poll(() => chat.title()).toBe('Lan Nguyen - Chat');
  await expect(chat.locator('.gcp-tb').first()).toBeHidden();
  await panel.locator('.master').click();
  await expect.poll(() => filterOf(chat, '.DTp27d')).toContain('blur');
  await expect.poll(() => chat.title()).toBe('Chat');
});

test('meeting mode never overwrites the saved settings', async ({ context, extensionId, openChat, seed }) => {
  await seed({ 'gcp-settings': { namesMode: 'hide', previewMode: 'off', chatMode: 'off', chatNamesMode: 'off', hoverReveal: false } });
  const chat = await openChat();
  const panel = await context.newPage();
  await panel.goto(panelUrl(extensionId));
  const saved = () =>
    panel.evaluate(async () => (await chrome.storage.local.get('gcp-settings'))['gcp-settings']);
  const before = await saved();

  await panel.locator('#meeting-toggle').click();
  await expect.poll(() => filterOf(chat, '.DTp27d')).toContain('blur');
  await expect.poll(() => chat.title()).toBe('Chat');
  await panel.locator('#meeting-toggle').click();
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('none');
  await expect.poll(() => chat.title()).toBe('Lan Nguyen - Chat');

  const after = await saved();
  for (const key of ['namesMode', 'previewMode', 'chatMode', 'chatNamesMode', 'hoverReveal'] as const) {
    expect(after?.[key]).toBe(before?.[key]);
  }
});

test('backup exports a dated file, imports it, accepts the old name, rejects junk, and clears', async ({
  context,
  extensionId,
  seed,
}, info) => {
  await seed({
    'gcp-threads': {
      'space/a': { threadId: 'space/a', alias: 'Client A', pinned: true, following: false, tags: ['x'], updatedAt: 5 },
    },
  });
  const panel = await context.newPage();
  panel.on('dialog', (d) => void d.accept());
  await panel.goto(panelUrl(extensionId));
  await openSection(panel, 'backup');

  const [download] = await Promise.all([
    panel.waitForEvent('download'),
    panel.locator('#backup-export').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^hushpane-backup-\d{8}\.json$/);
  const path = info.outputPath('backup.json');
  await download.saveAs(path);
  const bundle = JSON.parse(readFileSync(path, 'utf8'));
  expect(bundle.app).toBe('hushpane');
  expect(bundle.data.threads['space/a'].alias).toBe('Client A');

  const threads = () =>
    panel.evaluate(async () => (await chrome.storage.local.get('gcp-threads'))['gcp-threads']);
  const importFile = async (name: string, body: string) => {
    await panel.locator('#backup-file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(body) });
  };
  const status = panel.locator('#backup-status');

  await panel.locator('#backup-reset').click();
  await panel.locator('#reset-ok').click();
  await expect.poll(async () => Object.keys((await threads()) ?? {}).length).toBe(0);

  await importFile('b.json', JSON.stringify(bundle));
  await expect.poll(async () => (await threads())?.['space/a']?.alias).toBe('Client A');
  await expect(status).toHaveClass(/saved/);

  const old = { ...bundle, app: 'shroudly', data: { threads: { 'space/z': { ...bundle.data.threads['space/a'], threadId: 'space/z', alias: 'Old' } } } };
  await importFile('old.json', JSON.stringify(old));
  await expect.poll(async () => (await threads())?.['space/z']?.alias).toBe('Old');

  for (const junk of ['not json', JSON.stringify({ app: 'other', version: 1, data: {} }), JSON.stringify({ app: 'hushpane', version: 99, data: {} })]) {
    await importFile('junk.json', junk);
    await expect(status).toHaveClass(/err/);
    await expect(status).not.toHaveText('');
  }
});

test('manifest name and the 16px icon are right', async ({ context, extensionId }) => {
  const panel = await context.newPage();
  await panel.goto(panelUrl(extensionId));
  const info = await panel.evaluate(async () => {
    const m = chrome.runtime.getManifest();
    const img = new Image();
    img.src = chrome.runtime.getURL('icons/icon16.png');
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, 16, 16).data;
    let opaque = 0;
    const colors = new Set<string>();
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] > 200) opaque++;
      colors.add(`${px[i] >> 4},${px[i + 1] >> 4},${px[i + 2] >> 4}`);
    }
    return { name: m.name, size: [img.naturalWidth, img.naturalHeight], opaque, colors: colors.size };
  });
  expect(info.name).toBe('Hushpane - Blur & Organize Google Chat');
  expect(info.size).toEqual([16, 16]);
  expect(info.opaque).toBeGreaterThan(60);
  expect(info.colors).toBeGreaterThan(2);
});

test('the unread count stays in the tab title with a cover or an alias', async ({ context, seed, openChat }) => {
  await seed({
    'gcp-settings': { chatNamesMode: 'blur' },
    'gcp-threads': { 'space/a': { threadId: 'space/a', alias: 'Client A', pinned: false, following: false, tags: [], updatedAt: 1 } },
  });
  const chat = await openChat();
  await chat.evaluate(() => (document.title = '(3) Lan Nguyen - Chat'));
  await expect.poll(() => chat.title()).toBe('(3) Chat');
  void context;
  const noAlias = await openChat('DTp27d', '/app/chat/zzz');
  await noAlias.evaluate(() => (document.title = '(12+) Lan Nguyen - Chat'));
  await expect.poll(() => noAlias.title()).toBe('(12+) Chat');
});

test('a long list is covered quickly, scrolls, and raises no errors', async ({ context, extensionId }) => {
  const errors: string[] = [];
  const rows = Array.from({ length: 400 }, (_, i) =>
    `<span role="listitem" data-group-id="space/r${i}" data-display-timestamp="${1000 + i}" style="display:block;position:relative;height:28px;width:260px"><div><span class="Vb5pDe">Name ${i}</span> <span class="rHUJK">text ${i}</span></div></span>`
  ).join('');
  await context.route('https://chat.google.com/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: `<!doctype html><title>Chat</title><nav id="n" style="height:600px;overflow:auto">${rows}</nav>` })
  );
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  void extensionId;
  const t0 = Date.now();
  await page.goto('https://chat.google.com/app/home');
  await page.waitForSelector('html[data-gcp-ready]');
  await expect.poll(() => page.locator('[data-gcp-el="name"]').count(), { timeout: 8000 }).toBe(400);
  const coverMs = Date.now() - t0;

  const scrollMs = await page.evaluate(async () => {
    const nav = document.getElementById('n')!;
    const start = performance.now();
    for (let y = 0; y < nav.scrollHeight; y += 400) {
      nav.scrollTop = y;
      await new Promise((r) => requestAnimationFrame(r));
    }
    return performance.now() - start;
  });
  expect(await filterOf(page, '[data-group-id="space/r399"] .Vb5pDe')).toContain('blur');
  console.log(`cover ${coverMs}ms, scroll ${Math.round(scrollMs)}ms`);
  expect(coverMs).toBeLessThan(6000);
  expect(scrollMs).toBeLessThan(4000);
  expect(errors).toEqual([]);
});

test('a sweep skips pinned and reminded rows, and Undo restores only what it marked', async ({
  seed,
  openChat,
}) => {
  const meta = (id: string, extra: object) => ({
    threadId: `space/${id}`, pinned: false, following: false, tags: [], updatedAt: 1, ...extra,
  });
  await seed({
    'gcp-lang': 'en',
    'gcp-threads': {
      'space/a': meta('a', { pinned: true }),
      'space/b': meta('b', { remindAt: Date.now() - 60_000 }),
    },
  });
  const page = await openChat();

  await page.keyboard.press('Control+Shift+K');
  await expect(page.locator('.gcp-sw-sweep')).toHaveText('Mark 1 matching as done');
  await page.keyboard.press('Control+Shift+Enter');
  await expect(page.locator('#gcp-toast')).toContainText('Marked 1 as done');
  await expect(page.locator('.gcp-done')).toHaveCount(1);
  await expect(page.locator('[data-group-id="space/c"].gcp-done')).toHaveCount(1);

  await page.locator('#gcp-toast button').click();
  await expect(page.locator('.gcp-done')).toHaveCount(0);
  await expect(page.locator('[data-group-id="space/a"] .gcp-badge-pin')).toHaveCount(1);
});

test('the switcher opens with Cmd+Shift+K and Esc closes it', async ({ seed, openChat }) => {
  await seed({ 'gcp-lang': 'en' });
  const page = await openChat();
  await page.keyboard.press('Meta+Shift+K');
  await expect(page.locator('.gcp-sw-sweep')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.gcp-sw-sweep')).toHaveCount(0);
});

test('cover on leave blurs when the window loses focus and clears when it returns', async ({
  context,
  seed,
  openChat,
}) => {
  await seed({ 'gcp-settings': { coverOnLeave: true } });
  const page = await openChat();
  await expect.poll(() => filterOf(page, '.DTp27d')).toBe('none');

  // Playwright pretends every page is focused; switch that off to get real focus.
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  const other = await context.newPage();
  await other.goto('about:blank');
  await other.bringToFront();
  await expect.poll(() => page.evaluate(() => document.hasFocus())).toBe(false);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect.poll(() => filterOf(page, '.DTp27d')).toContain('blur');
  await expect.poll(() => filterOf(page, '.Vb5pDe')).toContain('blur');

  await page.bringToFront();
  await expect.poll(() => page.evaluate(() => document.hasFocus())).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect.poll(() => filterOf(page, '.DTp27d')).toBe('none');
});

test('an extension update leaves a clickable reload notice on open pages', async ({
  context,
  openChat,
}) => {
  const chat = await openChat();
  await expect.poll(() => filterOf(chat, '.Vb5pDe')).toContain('blur');

  const worker = context.serviceWorkers()[0];
  await worker.evaluate(() => chrome.runtime.reload()).catch(() => {});

  await expect(chat.locator('#gcp-warning')).toContainText(/tải lại|reload/i, { timeout: 8000 });
});

test('toolbar buttons explain themselves and show their state', async ({ seed, openChat }) => {
  await seed({ 'gcp-lang': 'en' });
  const page = await openChat();
  const row = page.locator('[data-group-id="space/b"]');
  await row.hover();

  const pin = row.locator('.gcp-tb-pin');
  const done = row.locator('.gcp-tb-done');
  await expect(pin).toHaveAttribute('title', /^Pin: mark this conversation as important/);
  await expect(done).toHaveAttribute('title', /^Done: dim this conversation/);
  await expect(row.locator('.gcp-tb-remind')).toHaveAttribute('title', /^Remind:/);
  await expect(pin).toHaveAttribute('aria-pressed', 'false');

  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(pin).toHaveAttribute('title', 'Unpin this conversation.');
  await done.click();
  await expect(done).toHaveAttribute('title', /^Reopen/);
  await expect(done).toHaveAttribute('aria-pressed', 'true');
});

test('unpinning the last pinned row drops the Pinned filter instead of emptying the list', async ({
  seed,
  openChat,
}) => {
  await seed({
    'gcp-lang': 'en',
    'gcp-settings': { focus: 'pinned' },
    'gcp-threads': {
      'space/a': { threadId: 'space/a', pinned: true, following: false, tags: [], updatedAt: 1 },
    },
  });
  const page = await openChat();
  await expect(page.locator('[data-gcp-hide]')).toHaveCount(2);
  await expect(page.locator('#gcp-focus')).toContainText('Pinned');

  const row = page.locator('[data-group-id="space/a"]');
  await row.hover();
  await row.locator('.gcp-tb-pin').click();

  await expect(page.locator('[data-gcp-hide]')).toHaveCount(0);
  await expect(page.locator('#gcp-focus')).toHaveCount(0);
});

test('a page that loads with a saved filter keeps it', async ({ seed, openChat }) => {
  await seed({
    'gcp-settings': { focus: 'pinned' },
    'gcp-threads': {
      'space/a': { threadId: 'space/a', pinned: true, following: false, tags: [], updatedAt: 1 },
    },
  });
  const page = await openChat();
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-gcp-hide]')).toHaveCount(2);
});

for (const lang of ['vi', 'en'] as const) {
  test(`the how-to section explains all five buttons and the quick switch (${lang})`, async ({
    context,
    extensionId,
  }) => {
    const panel = await context.newPage();
    await panel.setViewportSize({ width: 360, height: 900 });
    await panel.goto(panelUrl(extensionId));
    await panel.locator(`[data-lang="${lang}"]`).click();
    await openSection(panel, 'guide');

    const items = panel.locator('.guide-item');
    await expect(items).toHaveCount(5);
    for (const key of ['pin', 'done', 'remind', 'tag', 'alias']) {
      const item = panel.locator('.guide-item', { has: panel.locator(`[data-i18n="guide.${key}.how"]`) });
      await expect(item.locator('.guide-name')).not.toHaveText('');
      await expect(item.locator('.guide-when')).not.toHaveText('');
      await expect(item.locator('.guide-how')).not.toHaveText('');
    }
    const names = await panel.locator('.guide-name').allTextContents();
    expect(names).toEqual(lang === 'vi' ? ['Ghim', 'Xong', 'Nhắc', 'Thẻ', 'Tên'] : ['Pin', 'Done', 'Remind', 'Tag', 'Name']);
    // The shortcut line names a real key, not the {mod} placeholder.
    const text = await panel.locator('.guide-switch').textContent();
    expect(text).toMatch(/(Ctrl|Cmd)\+Shift\+K/);
    expect(text).not.toContain('{mod}');
    expect(await panel.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('remind menu stays visible inside a row that clips its overflow', async ({ openChat }) => {
  const page = await openChat();
  const row = page.locator('[data-group-id="space/b"]');
  await row.evaluate((el) => {
    el.style.overflow = 'hidden';
    el.style.height = '60px';
    el.style.width = '400px';
  });
  await row.hover();
  await row.locator('.gcp-tb-remind').click();

  const buttons = row.locator('.gcp-remind button');
  expect(await buttons.count()).toBeGreaterThan(1);
  for (let i = 0; i < (await buttons.count()); i++) {
    const hit = await buttons.nth(i).evaluate((b) => {
      const r = b.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b;
    });
    expect(hit).toBe(true);
  }
});

test('pressing inside the remind menu or the editor does not open the row', async ({ openChat }) => {
  const page = await openChat();
  const row = page.locator('[data-group-id="space/b"]');
  await page.evaluate(() => {
    (window as unknown as { opened: number }).opened = 0;
    document.addEventListener('mousedown', (e) => {
      if (!(e.target as HTMLElement).closest('.gcp-remind, .gcp-edit, .gcp-tb')) return;
      (window as unknown as { opened: number }).opened++;
    });
  });
  await row.hover();
  await row.locator('.gcp-tb-remind').click();
  await row.locator('.gcp-remind button').first().click();
  expect(await page.evaluate(() => (window as unknown as { opened: number }).opened)).toBe(0);
});

test('pressing a tag badge removes the tag without opening the row', async ({ seed, openChat }) => {
  await seed({
    'gcp-threads': { 'space/b': { pinned: false, tags: ['work'], title: 'b' } },
  });
  const page = await openChat();
  const row = page.locator('[data-group-id="space/b"]');
  await row.evaluate((el) => {
    el.style.height = '60px';
    el.addEventListener('mousedown', () => el.setAttribute('data-pressed', '1'));
  });
  await row.locator('.gcp-badge-tag').click();

  await expect(row.locator('.gcp-badge-tag')).toHaveCount(0);
  await expect(row).not.toHaveAttribute('data-pressed', '1');
});
