/**
 * Loads the built extension in Chromium and serves a made-up page at
 * chat.google.com. No real account or message is used.
 */
import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../../dist', import.meta.url));

const row = (name: string, text: string) =>
  `<span role="listitem" style="display:block;padding:12px"><div>
     <span class="Vb5pDe">${name}</span> <span class="rHUJK">${text}</span></div></span>`;

// The inline script records what is on screen as soon as the page is parsed.
const chatPage = (messageClass: string) => `<!doctype html><html><body>
  <nav>${row('Lan Nguyen', 'see you soon')}${row('Design team', 'draft is ready')}</nav>
  <div data-is-message="true"><span class="njhDLd">Lan Nguyen</span>
    <div class="${messageClass}">made up message</div></div>
  <script>window.firstPaint = getComputedStyle(document.querySelector('.Vb5pDe')).filter;</script>
</body></html>`;

export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
  openChat: (messageClass?: string) => Promise<Page>;
  seed: (items: Record<string, unknown>) => Promise<void>;
}>({
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      locale: 'vi-VN',
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).host);
  },
  openChat: async ({ context }, use) => {
    await use(async (messageClass = 'DTp27d') => {
      await context.route('https://chat.google.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: chatPage(messageClass) })
      );
      const page = await context.newPage();
      await page.goto('https://chat.google.com/');
      await page.waitForSelector('html[data-gcp-ready]');
      return page;
    });
  },
  seed: async ({ context, extensionId }, use) => {
    await use(async (items) => {
      const page = await context.newPage();
      await page.goto(`chrome-extension://${extensionId}/popup.html`);
      await page.evaluate((data) => chrome.storage.local.set(data), items);
      await page.close();
    });
  },
});

export const filterOf = (page: Page, selector: string): Promise<string> =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).filter);

export { expect } from '@playwright/test';
