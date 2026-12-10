import { test, expect, filterOf } from './fixtures';

test('meeting mode covers everything and blocks hover reveal', async ({
  context,
  extensionId,
  openChat,
}) => {
  const chat = await openChat();
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('none');

  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${extensionId}/popup.html`);
  await panel.getByRole('button', { name: 'Che để chia sẻ màn hình' }).click();

  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('blur(3px)');
  await chat.bringToFront();
  await chat.locator('span[role="listitem"]').first().hover();
  await expect.poll(() => filterOf(chat, '.Vb5pDe')).toBe('blur(3px)');

  await panel.bringToFront();
  await panel.getByRole('button', { name: 'Thôi che' }).click();
  await expect.poll(() => filterOf(chat, '.DTp27d')).toBe('none');
});

for (const scheme of ['light', 'dark'] as const) {
  test(`panel fits and stays offline (${scheme})`, async ({ context, extensionId }, info) => {
    const panel = await context.newPage();
    const remote: string[] = [];
    panel.on('request', (r) => r.url().startsWith('http') && remote.push(r.url()));
    await panel.emulateMedia({ colorScheme: scheme });
    await panel.setViewportSize({ width: 320, height: 800 });
    await panel.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(panel.getByRole('heading', { name: 'Che những gì' })).toBeVisible();

    const overflow = await panel.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(await panel.evaluate(() => document.fonts.check('600 14px "Be Vietnam Pro"'))).toBe(
      true
    );
    expect(remote).toEqual([]);
    await panel.screenshot({ path: info.outputPath(`panel-${scheme}.png`), fullPage: true });

    await panel.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(panel.getByRole('heading', { name: 'What to cover' })).toBeVisible();
  });
}
