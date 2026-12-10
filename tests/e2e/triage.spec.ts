import { test, expect, filterOf } from './fixtures';

const row = (page: import('@playwright/test').Page, id: string) =>
  page.locator(`span[role="listitem"][data-group-id="space/${id}"]`);

test('the row toolbar fits in a narrow sidebar and marks a row done until it has news', async ({
  seed,
  openChat,
}) => {
  await seed({ 'gcp-settings': { namesMode: 'off', previewMode: 'off' }, 'gcp-lang': 'en' });
  const page = await openChat();
  const b = row(page, 'b');

  await b.hover();
  const bar = await b.locator('.gcp-tb').boundingBox();
  expect(bar?.width).toBeLessThanOrEqual(260);
  await b.locator('.gcp-tb-done').click();

  await expect(b).toHaveClass(/gcp-done/);
  await expect(b.locator('.gcp-badge-done')).toHaveText('Done');
  expect(await b.evaluate((el) => getComputedStyle(el).opacity)).toBe('0.55');

  await b.evaluate((el) => el.setAttribute('data-display-timestamp', '2000'));
  await page.locator('nav').evaluate((nav) => nav.appendChild(document.createElement('i')));
  await expect(b).not.toHaveClass(/gcp-done/);
});

test('the filter hides other rows, the list closes up, and one click shows all again', async ({
  seed,
  openChat,
}) => {
  await seed({
    'gcp-lang': 'en',
    'gcp-threads': {
      'space/a': {
        threadId: 'space/a',
        pinned: true,
        following: false,
        tags: [],
        updatedAt: 1,
      },
    },
    'gcp-settings': { focus: 'pinned' },
  });
  const page = await openChat();

  await expect(row(page, 'a')).toBeVisible();
  await expect(row(page, 'b')).toBeHidden();
  const top = (id: string) => row(page, id).evaluate((el) => el.getBoundingClientRect().top);
  expect(await top('a')).toBeLessThan(60);
  await expect(page.locator('#gcp-focus')).toContainText('1 of 3');

  await page.locator('#gcp-focus').click();
  await expect(row(page, 'b')).toBeVisible();
  await expect(page.locator('#gcp-focus')).toHaveCount(0);
});

test('a due reminder shows a number on the toolbar icon and in the panel', async ({
  context,
  extensionId,
  seed,
  openChat,
}) => {
  await seed({
    'gcp-lang': 'en',
    'gcp-threads': {
      'space/c': {
        threadId: 'space/c',
        alias: 'Late one',
        pinned: false,
        following: false,
        tags: [],
        updatedAt: 1,
        remindAt: Date.now() - 1000,
      },
    },
  });
  const page = await openChat();
  await expect(row(page, 'c')).toHaveClass(/gcp-due/);
  await expect(row(page, 'c').locator('.gcp-badge-due')).toBeVisible();

  const worker = context.serviceWorkers()[0];
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('1');

  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(panel.getByText('Come back now')).toBeVisible();
  await panel.locator('.unflow-done').click();
  await expect.poll(() => worker.evaluate(() => chrome.action.getBadgeText({}))).toBe('');
});

test('the reminder menu sets a time that shows on the row', async ({ seed, openChat }) => {
  await seed({ 'gcp-lang': 'en' });
  const page = await openChat();
  const a = row(page, 'a');

  await a.hover();
  await a.locator('.gcp-tb-remind').click();
  await a.getByRole('menuitem', { name: 'In 3 hours' }).click();

  await expect(a.locator('.gcp-badge').first()).toContainText('Remind');
  await a.hover();
  await a.locator('.gcp-tb-remind').click();
  await a.getByRole('menuitem', { name: 'No reminder' }).click();
  await expect(a.locator('.gcp-badge')).toHaveCount(0);
});

test('the quick switcher finds a conversation by alias and opens it from the keyboard', async ({
  seed,
  openChat,
}) => {
  await seed({
    'gcp-lang': 'en',
    'gcp-settings': { meeting: true },
    'gcp-threads': {
      'space/b': {
        threadId: 'space/b',
        alias: 'Client B',
        pinned: false,
        following: false,
        tags: ['sales'],
        updatedAt: 1,
      },
    },
  });
  const page = await openChat();

  await page.keyboard.press('Control+Shift+K');
  await expect(page.locator('#gcp-switcher input')).toBeFocused();
  await page.keyboard.type('#sal');
  await expect(page.locator('.gcp-sw-row')).toHaveCount(1);
  await expect(page.locator('.gcp-sw-name')).toHaveText('Client B');

  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+Shift+K');
  await page.keyboard.type('crew');
  // In meeting mode a real name is blurred in the switcher too.
  await expect.poll(() => filterOf(page, '.gcp-sw-name')).toContain('blur');
  await page.keyboard.press('Enter');
  await expect(page.locator('#gcp-switcher')).toHaveCount(0);
  expect(await page.evaluate('window.clicked')).toEqual(['c']);
});

test('shift+enter in the switcher sweeps through conversations quickly', async ({
  seed,
  openChat,
}) => {
  await seed({ 'gcp-lang': 'en', 'gcp-settings': { namesMode: 'off' } });
  const page = await openChat();

  await page.keyboard.press('Control+Shift+K');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.press('Shift+Enter');

  await expect(page.locator('#gcp-switcher')).toHaveCount(1);
  await expect(row(page, 'a')).toHaveClass(/gcp-done/);
});
