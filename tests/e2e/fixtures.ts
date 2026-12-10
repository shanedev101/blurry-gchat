/**
 * Loads the built extension in Chromium and serves a made-up page at
 * chat.google.com. No real account or message is used.
 */
import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../../dist', import.meta.url));

// Rows copy the structure seen on the real page: a group id, an activity time, 28px high.
const row = (id: string, name: string, text: string, time = 1000) =>
  `<span role="listitem" data-group-id="space/${id}" data-display-timestamp="${time}"
     style="display:block;position:relative;height:28px;width:260px"
     onclick="(window.clicked = window.clicked || []).push('${id}')"><div>
     <span class="Vb5pDe">${name}</span> <span class="rHUJK">${text}</span></div></span>`;

// The inline script records what is on screen as soon as the page is parsed.
const chatPage = (
  messageClass: string
) => `<!doctype html><html><head><title>Lan Nguyen - Chat</title></head><body>
  <nav>${row('a', 'Lan Nguyen', 'see you soon')}${row('b', 'Design team', 'draft is ready')}${row('c', 'Build crew', 'ship it')}</nav>
  <main><bdi id="chat-title" style="font-size:22px">Lan Nguyen</bdi></main>
  <div data-is-message="true"><span class="njhDLd">Lan Nguyen</span>
    <div class="${messageClass}">made up message</div></div>
  <script>window.firstPaint = getComputedStyle(document.querySelector('.Vb5pDe')).filter;</script>
</body></html>`;

export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
  openChat: (messageClass?: string, path?: string) => Promise<Page>;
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
  // Waiting for the extension id means the extension is loaded before any page opens.
  openChat: async ({ context, extensionId }, use) => {
    void extensionId;
    await use(async (messageClass = 'DTp27d', path = '/') => {
      await context.route('https://chat.google.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: chatPage(messageClass) })
      );
      const page = await context.newPage();
      await page.goto(`https://chat.google.com${path}`);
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
