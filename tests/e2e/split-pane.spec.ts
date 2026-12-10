/**
 * Home split view (address /app/home, tab title just Chat): the open chat's name sits in a
 * header labelled with it. Also proves a toolbar press never reaches Google's own row handlers.
 */
import { test, expect, filterOf } from './fixtures';

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

const fullRow = (id: string, name: string) =>
  `<span role="listitem" class="IL9EXe" data-group-id="space/${id}" data-display-timestamp="1000"
    style="display:block;position:relative;height:28px;width:260px">
    <div class="E2XEef"><img class="iiJ4W" src="${PIXEL}"></div>
    <span class="yue6if"><bdi>${name}</bdi></span><span class="cPjwNc">Preview ${name}</span></span>`;

const page = `<!doctype html><html><head><title>Chat</title></head><body>
  <header role="banner"><button><span>Menu</span></button></header>
  <div id="list">${fullRow('a', 'Name 1')}${fullRow('b', 'Name 2')}</div>
  <header aria-label="Name 1"><button><span id="pane-name">Name 1</span></button></header>
  <script>
    window.__pressed = 0;
    document.getElementById('list').addEventListener('mousedown', () => window.__pressed++);
    document.getElementById('list').addEventListener('pointerdown', () => window.__pressed++);
  </script>
</body></html>`;

test('the pane header is covered and shows the alias in Home split view', async ({
  context,
  seed,
}) => {
  await seed({
    'gcp-lang': 'en',
    'gcp-settings': { namesMode: 'blur', chatNamesMode: 'blur' },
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
  await tab.goto('https://chat.google.com/app/home');
  await tab.waitForSelector('html[data-gcp-ready]');

  await expect(tab.locator('#pane-name')).toHaveAttribute('data-gcp-alias', 'Client A');

  // Without an alias the same header is blurred instead.
  await seed({ 'gcp-threads': {} });
  await tab.reload();
  await tab.waitForSelector('html[data-gcp-ready]');
  await expect(tab.locator('#pane-name')).toHaveAttribute('data-gcp-el', 'chat-title');
  await expect.poll(() => filterOf(tab, '#pane-name')).toContain('blur');
});

test('pressing a toolbar button does not reach the row', async ({ context, seed }) => {
  await seed({ 'gcp-lang': 'en' });
  await context.route('https://chat.google.com/**', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: page })
  );
  const tab = await context.newPage();
  await tab.goto('https://chat.google.com/app/home');
  await tab.waitForSelector('html[data-gcp-ready]');

  const row = tab.locator('[data-group-id="space/b"]');
  await row.hover();
  await row.locator('.gcp-tb-pin').click();

  await expect(row.locator('.gcp-badge-pin')).toHaveCount(1);
  expect(await tab.evaluate(() => (window as unknown as { __pressed: number }).__pressed)).toBe(0);
});
