import { test, expect, filterOf } from './fixtures';

test('the page is covered from the first paint', async ({ openChat }) => {
  const page = await openChat();

  // Covered by the first-paint rule, or already by the saved setting if that loaded first.
  expect(['blur(8px)', 'blur(3px)']).toContain(await page.evaluate('window.firstPaint'));
  await expect.poll(() => filterOf(page, '.Vb5pDe')).toBe('blur(3px)');
});

test('settings saved by version 1.0 still apply after the upgrade', async ({ seed, openChat }) => {
  await seed({
    'gcp-settings': { namesMode: 'hide', previewMode: 'off', blurIntensity: 6, hoverReveal: false },
  });
  const page = await openChat();

  await expect(page.locator('.Vb5pDe').first()).toBeHidden();
  await expect.poll(() => filterOf(page, '.rHUJK')).toBe('none');
});

test('the shortcut blurs the whole page and back', async ({ openChat }) => {
  const page = await openChat();

  await page.keyboard.press('Control+Shift+P');
  await expect.poll(() => filterOf(page, 'nav')).toBe('blur(18px)');
  await page.keyboard.press('Control+Shift+P');
  await expect.poll(() => filterOf(page, 'nav')).toBe('none');
});

test('warns when message text can no longer be found', async ({ seed, openChat }) => {
  await seed({ 'gcp-settings': { chatMode: 'blur' }, 'gcp-lang': 'vi' });
  const page = await openChat('renamed-by-google');

  await expect(page.locator('#gcp-warning')).toContainText('nội dung tin nhắn', {
    timeout: 10_000,
  });
});
