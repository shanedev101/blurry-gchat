/** A made-up Meet page: presenting covers Chat, stopping uncovers it. */
import { test, expect, filterOf } from './fixtures';

test('presenting in Meet covers Chat until presenting stops', async ({
  context,
  seed,
  openChat,
}) => {
  await seed({ 'gcp-lang': 'en', 'gcp-settings': { namesMode: 'off', chatMode: 'off' } });
  const chat = await openChat();
  // Stands in for the screen picker, which a test cannot click.
  await context.addInitScript(() => {
    if (location.host !== 'meet.google.com') return;
    navigator.mediaDevices.getDisplayMedia = async () => {
      const stream = document.createElement('canvas').captureStream();
      (window as unknown as { shared: MediaStream }).shared = stream;
      return stream;
    };
  });
  await context.route('https://meet.google.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><button id="present"
        onclick="navigator.mediaDevices.getDisplayMedia({video:true})">Present</button>`,
    })
  );
  const meet = await context.newPage();
  await meet.goto('https://meet.google.com/abc-defg-hij');
  expect(await filterOf(chat, '.DTp27d')).toBe('none');

  await meet.click('#present');
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('blur(3px)');

  // Stopped by the page itself, as Meet's own stop button does.
  await meet.evaluate(() =>
    (window as unknown as { shared: MediaStream }).shared.getTracks().forEach((t) => t.stop())
  );
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('none');

  // Closing the tab while presenting also uncovers.
  await meet.click('#present');
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('blur(3px)');
  await meet.close();
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('none');
});
