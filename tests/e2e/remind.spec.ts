import { test, expect } from './fixtures';

const threads = (extra: object) => ({
  'gcp-threads': {
    'space/b': {
      threadId: 'space/b',
      originalTitle: 'Design team',
      pinned: false,
      following: false,
      tags: [],
      updatedAt: 1,
      remindAt: 1000,
      ...extra,
    },
  },
});

test('a due reminder rings in Chat and as a notification until it is answered', async ({
  context,
  seed,
  openChat,
}) => {
  await seed({ 'gcp-settings': { namesMode: 'off' }, 'gcp-lang': 'en' });
  const page = await openChat();
  const worker = context.serviceWorkers()[0];
  const notices = () =>
    worker.evaluate(
      () =>
        new Promise<string[]>((resolve) =>
          chrome.notifications.getAll((all) => resolve(Object.keys(all)))
        )
    );
  const alarm = page.locator('#gcp-alarm');

  await seed(threads({}));
  await expect(alarm).toContainText('Time to come back: Design team');
  await expect.poll(notices).toEqual(['gcp-remind']);
  // Unlike an ordinary message it does not go away by itself.
  await page.waitForTimeout(12_000);
  await expect(alarm).toBeVisible();

  // Snooze moves the reminder about 10 minutes ahead and quiets both.
  const before = Date.now();
  await alarm.locator('[data-action="snooze"]').click();
  await expect(alarm).toHaveCount(0);
  await expect.poll(notices).toEqual([]);
  const remindAt = () =>
    worker.evaluate(async () => {
      const stored = await chrome.storage.local.get('gcp-threads');
      return (stored['gcp-threads'] as Record<string, { remindAt: number }>)['space/b'].remindAt;
    });
  await expect.poll(remindAt).toBeGreaterThanOrEqual(before + 9 * 60_000);

  // Due again: Open goes to the conversation, and it does not ring a second time.
  await seed(threads({ remindAt: 2000 }));
  await alarm.locator('[data-action="open"]').click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { clicked?: string[] }).clicked))
    .toEqual(['b']);
  await seed(threads({ remindAt: 2000, pinned: true }));
  await page.waitForTimeout(1000);
  await expect(alarm).toHaveCount(0);
});
