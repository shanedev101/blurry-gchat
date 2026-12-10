/**
 * Runs the extension on markup copied from the real Google Chat page (2026-12-09, structure
 * only: classes and nesting, with made-up names). The real page has no .Vb5pDe or .rHUJK in
 * this layout, so this proves the cover does not depend on those class names.
 */
import { test, expect, filterOf } from './fixtures';

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

const fullRow = (id: string, name: string, preview: string) =>
  `<span role="listitem" class="IL9EXe PL5Wwe dHI9xe" jsname="CmABtb" tabindex="-1" data-starred="false"
    data-group-id="space/${id}" data-display-timestamp="1000"><div class="fh7VDd"><div class="LoYJxb" role="link">
    <div class="Eb3cg"><div class="ajDw2c"><div class="E2XEef"><div class="SwwApf qkl0pe"><img class="iiJ4W" src="${PIXEL}"></div></div>
    <div class="JwR1Pc"><div class="wzx93"><span class="t5F5nf NXfF8b ojqkvd" jsname="dfY7oc" role="presentation">
    <span class="yue6if jy2fzc" role="presentation"><bdi>${name}</bdi></span>
    <span class="cPjwNc" role="presentation">${preview}</span></span></div></div></div></div></div></div></span>`;

// Home lists each conversation twice; the icon-only copy has no name and another time.
const railRow = (id: string) =>
  `<span role="listitem" class="IL9EXe" data-group-id="space/${id}" data-display-timestamp="900">
    <div class="E2XEef"><div class="SwwApf qkl0pe"><img class="iiJ4W" src="${PIXEL}"></div></div></span>`;

const page = `<!doctype html><html><head><title>Name 1 - Chat</title></head><body>
  <div class="Y2L8Ee">${['a', 'b', 'c'].map((id, i) => railRow(id) + fullRow(id, `Name ${i + 1}`, `Preview ${i + 1}`)).join('')}</div>
  <div class="FKiqKb"><div class="EK9Mqd"><span class="YtEe7c GVSFtd"><span class="nk7hB Pa7Iqd NXfF8b" role="presentation">
    <span class="wWf0Bc ojqkvd"><bdi id="header-name">Name 1</bdi></span></span></span></div></div>
</body></html>`;

test('covers rows and header on the real structure and ignores the icon-only copies', async ({
  context,
  seed,
}) => {
  await seed({
    'gcp-lang': 'en',
    'gcp-settings': {
      namesMode: 'blur',
      previewMode: 'blur',
      avatarsMode: 'blur',
      chatNamesMode: 'blur',
    },
  });
  await context.route('https://chat.google.com/**', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: page })
  );
  const tab = await context.newPage();
  await tab.goto('https://chat.google.com/app/chat/a');
  await tab.waitForSelector('html[data-gcp-ready]');

  await expect(tab.locator('bdi[data-gcp-el="name"]')).toHaveCount(3);
  await expect(tab.locator('.cPjwNc[data-gcp-el="preview"]')).toHaveCount(3);
  await expect.poll(() => filterOf(tab, '[data-group-id="space/b"] bdi')).toContain('blur');
  await expect.poll(() => filterOf(tab, '[data-group-id="space/b"] .cPjwNc')).toContain('blur');
  await expect.poll(() => filterOf(tab, '[data-group-id="space/b"] img')).toContain('blur');

  await expect(tab.locator('#header-name')).toHaveAttribute('data-gcp-el', 'chat-title');
  await expect.poll(() => filterOf(tab, '#header-name')).toContain('blur');
  await expect.poll(() => tab.title()).toBe('Chat');

  // Only full rows get a toolbar that can show; the icon-only copy never does.
  const rail = tab.locator('[data-group-id="space/a"]').first();
  await expect(rail.locator('.gcp-tb')).toBeHidden();

  await tab.keyboard.press('Control+Shift+K');
  await expect(tab.locator('.gcp-sw-sweep')).toHaveText('Mark 3 matching as done');
  await tab.keyboard.press('Control+Shift+Enter');
  await expect(tab.locator('#gcp-toast')).toContainText('Marked 3 as done');
});

test('an alias shows in the header and the tab on the real structure', async ({
  context,
  seed,
}) => {
  await seed({
    'gcp-threads': {
      'space/a': {
        threadId: 'space/a',
        alias: 'Client A',
        pinned: false,
        following: false,
        tags: [],
        updatedAt: 1,
      },
    },
  });
  await context.route('https://chat.google.com/**', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: page })
  );
  const tab = await context.newPage();
  await tab.goto('https://chat.google.com/app/chat/a');
  await tab.waitForSelector('html[data-gcp-ready]');

  await expect.poll(() => tab.title()).toBe('Client A - Chat');
  await expect(tab.locator('#header-name')).toHaveAttribute('data-gcp-alias', 'Client A');
});
