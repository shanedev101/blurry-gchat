/**
 * Every mode change in the panel (show, blur, hide, in every direction) for every setting must
 * reach the page by itself, with no click on the page, whether the page is hidden behind
 * another tab or visible but not focused.
 */
import { test, expect } from './fixtures';
import type { BrowserContext, Page } from '@playwright/test';

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

const row = (id: string, name: string) =>
  `<span role="listitem" class="IL9EXe" data-group-id="space/${id}" data-display-timestamp="1000"
    style="display:block;position:relative;height:40px;width:300px"><div class="E2XEef">
    <div class="SwwApf qkl0pe"><img class="iiJ4W" src="${PIXEL}" width="16" height="16"></div></div>
    <span class="yue6if"><bdi>${name}</bdi></span><span class="cPjwNc">Preview ${name}</span></span>`;

const page = `<!doctype html><html><head><title>Name 1 - Chat</title></head><body>
  <div>${row('a', 'Name 1')}${row('b', 'Name 2')}</div>
  <div data-is-message="true"><img class="hy2WD" src="${PIXEL}" width="16" height="16">
    <span class="njhDLd">Sender</span><div class="DTp27d">message text</div></div>
  <header><div class="E2XEef"><img src="${PIXEL}" width="16" height="16"></div></header>
  <div role="heading"><div class="PAn4gd">Monday</div></div>
  <div jsname="Ne3sFf"><div class="PAn4gd">A was invited by B</div></div>
  <p class="umD8Td">A, welcome to your new space</p>
  <div jsname="vqSOlc"><button>Okay, thanks</button></div>
</body></html>`;

const TARGETS: Record<string, string> = {
  namesMode: '[data-group-id="space/b"] bdi',
  previewMode: '[data-group-id="space/b"] .cPjwNc',
  avatarsMode: '[data-group-id="space/b"] img.iiJ4W',
  chatNamesMode: '.njhDLd',
  chatMode: '.DTp27d',
  chatAvatarsMode: '.hy2WD',
};

// Show, blur, hide in all six directions: off>blur, blur>hide, hide>off, off>hide, hide>blur, blur>off.
const SEQUENCE = ['off', 'blur', 'hide', 'off', 'hide', 'blur', 'off'] as const;
const LIMIT_MS = 1500;

const look = (el: Element) => {
  const s = getComputedStyle(el);
  return { filter: s.filter, visibility: s.visibility, opacity: s.opacity, display: s.display };
};

async function wantMode(chat: Page, selector: string, mode: string, label: string): Promise<void> {
  let last = {};
  const ok = await expect
    .poll(
      async () => {
        const s = await chat.locator(selector).first().evaluate(look);
        last = s;
        if (mode === 'off')
          return s.filter === 'none' && s.visibility === 'visible' && s.opacity === '1';
        if (mode === 'blur')
          return (
            s.filter.startsWith('blur(') && s.filter !== 'blur(0px)' && s.visibility === 'visible'
          );
        return s.visibility === 'hidden' || s.opacity === '0' || s.display === 'none';
      },
      { timeout: LIMIT_MS, intervals: [25], message: label }
    )
    .toBe(true)
    .then(
      () => true,
      () => false
    );
  if (!ok)
    throw new Error(
      label +
        ' did not reach ' +
        mode +
        '; page shows ' +
        JSON.stringify(last) +
        ' body=' +
        (await chat.evaluate(
          () =>
            document.body.className +
            ' kids=' +
            [...document.body.children]
              .map(
                (e) =>
                  e.tagName +
                  '#' +
                  e.id +
                  ':' +
                  getComputedStyle(e).filter +
                  ':' +
                  (e.textContent || '').slice(0, 12)
              )
              .join(' | ')
        ))
    );
}

async function openPanel(
  context: BrowserContext,
  extensionId: string,
  chat: Page,
  separate: boolean
) {
  const url = `chrome-extension://${extensionId}/popup.html`;
  const panel = await context.newPage();
  await panel.goto(url);
  if (!separate) return panel;
  // Its own window: the chat tab stays visible while the panel has the focus.
  const cdp = await context.newCDPSession(chat);
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  const browserCdp = await context.newCDPSession(panel);
  const [popup] = await Promise.all([
    context.waitForEvent('page'),
    browserCdp.send('Target.createTarget', { url, newWindow: true, width: 420, height: 800 }),
  ]);
  await popup.waitForLoadState();
  await popup.bringToFront();
  return popup;
}

for (const separate of [false, true]) {
  test(`every mode change reaches the page by itself (${separate ? 'panel in its own window' : 'page behind another tab'})`, async ({
    context,
    extensionId,
    seed,
  }) => {
    await seed({
      'gcp-lang': 'en',
      'gcp-settings': {
        namesMode: 'off',
        previewMode: 'off',
        avatarsMode: 'off',
        chatNamesMode: 'off',
        chatMode: 'off',
        chatAvatarsMode: 'off',
      },
    });
    await context.route('https://chat.google.com/**', (r) =>
      r.fulfill({ contentType: 'text/html; charset=utf-8', body: page })
    );
    const chat = await context.newPage();
    await chat.goto('https://chat.google.com/app/home');
    await chat.waitForSelector('html[data-gcp-ready]');
    const panel = await openPanel(context, extensionId, chat, separate);
    await panel.bringToFront();

    for (const [group, selector] of Object.entries(TARGETS)) {
      await wantMode(chat, selector, 'off', group + ' start');
      for (const mode of SEQUENCE.slice(1)) {
        const t0 = Date.now();
        await panel.locator(`#${group} .seg[data-val="${mode}"]`).click();
        await wantMode(chat, selector, mode, group + ' -> ' + mode);
        const ms = Date.now() - t0;
        console.log(`${group} -> ${mode}: ${ms}ms`);
        expect(ms, `${group} -> ${mode}`).toBeLessThan(LIMIT_MS);
      }
    }
  });
}

test('system lines, suggested replies and the header picture follow their setting', async ({
  context,
  extensionId,
  seed,
}) => {
  await seed({
    'gcp-lang': 'en',
    'gcp-settings': { chatNamesMode: 'off', chatMode: 'off', chatAvatarsMode: 'off' },
  });
  await context.route('https://chat.google.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: page })
  );
  const chat = await context.newPage();
  await chat.goto('https://chat.google.com/app/home');
  await chat.waitForSelector('html[data-gcp-ready]');
  const panel = await openPanel(context, extensionId, chat, false);

  const cases: [string, string[]][] = [
    ['chatNamesMode', ['[jsname="Ne3sFf"] .PAn4gd', '.umD8Td']],
    ['chatMode', ['[jsname="Ne3sFf"] .PAn4gd', '.umD8Td', '[jsname="vqSOlc"]']],
    ['chatAvatarsMode', ['header .E2XEef']],
  ];
  for (const [group, selectors] of cases) {
    for (const mode of ['blur', 'hide', 'off']) {
      await panel.locator(`#${group} .seg[data-val="${mode}"]`).click();
      for (const selector of selectors)
        await wantMode(chat, selector, mode, group + ' ' + selector);
    }
  }
  // Date headings stay readable.
  await panel.locator('#chatMode .seg[data-val="hide"]').click();
  await wantMode(chat, '.DTp27d', 'hide', 'message');
  await wantMode(chat, '[role="heading"] .PAn4gd', 'off', 'date');
});

for (const separate of [false, true]) {
  test(`meeting, whole-page blur, master switch and blur strength apply by themselves (${separate ? 'own window' : 'behind a tab'})`, async ({
    context,
    extensionId,
    seed,
  }) => {
    await seed({
      'gcp-lang': 'en',
      'gcp-settings': {
        namesMode: 'off',
        previewMode: 'off',
        avatarsMode: 'off',
        chatNamesMode: 'off',
        chatMode: 'off',
        chatAvatarsMode: 'off',
      },
    });
    await context.route('https://chat.google.com/**', (r) =>
      r.fulfill({ contentType: 'text/html; charset=utf-8', body: page })
    );
    const chat = await context.newPage();
    await chat.goto('https://chat.google.com/app/home');
    await chat.waitForSelector('html[data-gcp-ready]');
    const panel = await openPanel(context, extensionId, chat, separate);
    await panel.bringToFront();
    const msg = '.DTp27d';
    const timed = async (label: string, act: () => Promise<void>, mode: string, sel = msg) => {
      const t0 = Date.now();
      await act();
      await wantMode(chat, sel, mode, label);
      console.log(`${label}: ${Date.now() - t0}ms`);
    };

    await timed('meeting on', () => panel.locator('#meeting-toggle').click(), 'blur');
    await timed('meeting off', () => panel.locator('#meeting-toggle').click(), 'off');

    await timed(
      'whole page blur on',
      () => panel.locator('#row-panic').click(),
      'blur',
      'body > div:not(#gcp-indicator)'
    );
    await timed(
      'whole page blur off',
      () => panel.locator('#row-panic').click(),
      'off',
      'body > div:not(#gcp-indicator)'
    );

    await panel.locator('#chatMode .seg[data-val="blur"]').click();
    await wantMode(chat, msg, 'blur', 'chat blur set');
    await panel.locator('#blurIntensity').fill('9');
    await expect
      .poll(() => chat.locator(msg).evaluate((el) => getComputedStyle(el).filter), {
        timeout: LIMIT_MS,
        message: 'blur strength',
      })
      .toBe('blur(9px)');

    await panel.locator('.master').click();
    await panel.locator('#confirm-ok').click();
    await wantMode(chat, msg, 'off', 'master off');
    await panel.locator('.master').click();
    await wantMode(chat, msg, 'blur', 'master on');
  });
}
