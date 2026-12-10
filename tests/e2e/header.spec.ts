import { test, expect, filterOf } from './fixtures';

test('the open chat title and the tab title are covered with the names', async ({
  seed,
  openChat,
}) => {
  await seed({ 'gcp-settings': { chatNamesMode: 'blur' } });
  const page = await openChat('DTp27d', '/app/chat/a');

  await expect.poll(() => filterOf(page, '#chat-title')).toContain('blur');
  await expect.poll(() => page.title()).toBe('Chat');
});

test('an alias replaces the real name in the title and in the tab', async ({ seed, openChat }) => {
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
  const page = await openChat('DTp27d', '/app/chat/a');

  await expect.poll(() => page.title()).toBe('Client A - Chat');
  const shown = await page
    .locator('#chat-title')
    .evaluate((el) => getComputedStyle(el, '::after').content);
  expect(shown).toBe('"Client A"');
  expect(await page.locator('#chat-title').evaluate((el) => getComputedStyle(el).fontSize)).toBe(
    '0px'
  );
});

test('the real title comes back when the names cover is off', async ({ seed, openChat }) => {
  await seed({ 'gcp-settings': { chatNamesMode: 'off' } });
  const page = await openChat('DTp27d', '/app/chat/a');

  await expect.poll(() => page.title()).toBe('Lan Nguyen - Chat');
});

test('Ctrl+Shift+Enter in the switcher clears every open conversation, and Undo brings them back', async ({
  seed,
  openChat,
}) => {
  await seed({ 'gcp-lang': 'en' });
  const page = await openChat();

  await page.keyboard.press('Control+Shift+K');
  await expect(page.locator('.gcp-sw-sweep')).toHaveText('Mark 3 matching as done');
  await page.keyboard.press('Control+Shift+Enter');

  await expect(page.locator('#gcp-toast')).toContainText('Marked 3 as done');
  await expect(page.locator('.gcp-done')).toHaveCount(3);

  await page.locator('#gcp-toast button').click();
  await expect(page.locator('.gcp-done')).toHaveCount(0);
  await expect(page.locator('#gcp-toast')).toHaveCount(0);
});
