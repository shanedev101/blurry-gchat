import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DEFAULT_SETTINGS, getSettings, setSettings, setThreads } from '../core/storage';
import { getThread } from '../features/threads';
import { initFocus } from './focus';
import { groupThreads, initUnflow } from './unflow';
import type { ThreadMeta } from '../types';

const meta = (partial: Partial<ThreadMeta> & { threadId: string }): ThreadMeta => ({
  pinned: false,
  following: false,
  tags: [],
  updatedAt: 0,
  ...partial,
});

beforeEach(() => {
  document.body.innerHTML = `
    <div id="focus-chips"></div><div id="focus-tags"></div><p id="focus-hint"></p>
    <div id="focus-active" hidden><span id="focus-active-text"></span><button id="focus-reset"></button></div><button id="clear-done" hidden></button>
    <input id="unflow-search" /><div id="unflow-lists"></div><div id="unflow-empty"></div>`;
});

describe('filter chips', () => {
  it('offer the fixed filters and every tag, and mark the current one', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, focus: 'tag:work' });
    await setThreads({ a: meta({ threadId: 'a', tags: ['work'] }) });

    initFocus();

    await vi.waitFor(() => expect(document.querySelectorAll('.chip')).toHaveLength(5));
    const pressed = document.querySelector('.chip[aria-pressed="true"]');
    expect(pressed?.querySelector('.chip-label')?.textContent).toBe('work');
    expect(pressed?.querySelector('.chip-count')?.textContent).toBe('1');
  });

  it('save the choice when clicked', async () => {
    await setThreads({ a: meta({ threadId: 'a', pinned: true }) });
    initFocus();
    await vi.waitFor(() => expect(document.querySelectorAll('.chip')).toHaveLength(4));

    (document.querySelectorAll('.chip')[1] as HTMLElement).click();

    await vi.waitFor(async () => expect((await getSettings()).focus).toBe('pinned'));
    await vi.waitFor(() =>
      expect(document.querySelectorAll('.chip')[1].getAttribute('aria-pressed')).toBe('true')
    );
  });

  it('show the clean-up button only when something is handled, and use it', async () => {
    initFocus();
    await vi.waitFor(() => expect(document.querySelectorAll('.chip')).toHaveLength(4));
    expect((document.getElementById('clear-done') as HTMLElement).hidden).toBe(true);

    await setThreads({
      a: meta({ threadId: 'a', doneAt: 1 }),
      b: meta({ threadId: 'b', doneAt: 2 }),
    });
    await vi.waitFor(() =>
      expect((document.getElementById('clear-done') as HTMLElement).hidden).toBe(false)
    );
    expect(document.getElementById('clear-done')?.textContent).toContain('(2)');

    document.getElementById('clear-done')?.click();
    await vi.waitFor(async () => expect(await getThread('a')).toBeNull());
  });
});

describe('filter chips with nothing to show', () => {
  const chips = () => [...document.querySelectorAll<HTMLElement>('.chip')];

  it('look off, count zero, and say why instead of emptying the list', async () => {
    initFocus();
    await vi.waitFor(() => expect(chips()).toHaveLength(4));

    const pinned = chips()[1];
    expect(pinned.textContent).toBe('Pinned0');
    expect(pinned.classList.contains('chip-off')).toBe(true);
    pinned.click();

    expect(document.getElementById('focus-hint')?.textContent).toContain('Nothing is pinned');
    expect((await getSettings()).focus).toBe('');
  });

  it('turn on once there is something, and show the count', async () => {
    await setThreads({
      a: meta({ threadId: 'a', pinned: true }),
      b: meta({ threadId: 'b', pinned: true }),
    });
    initFocus();

    await vi.waitFor(() => expect(chips()[1].textContent).toBe('Pinned2'));
    expect(chips()[1].classList.contains('chip-off')).toBe(false);
  });

  it('drop a saved filter that can no longer match anything', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, focus: 'pinned' });
    initFocus();

    await vi.waitFor(async () => expect((await getSettings()).focus).toBe(''));
  });
});

describe('due conversations in the panel', () => {
  it('come first and can be marked done without opening them', async () => {
    await setThreads({
      a: meta({ threadId: 'a', alias: 'Late', remindAt: 5 }),
      b: meta({ threadId: 'b', alias: 'Later', remindAt: Date.now() + 1e9 }),
    });

    await initUnflow(document);

    const labels = [...document.querySelectorAll('.unflow-glabel')].map((e) => e.textContent);
    expect(labels[0]).toBe('Come back now');
    expect(document.querySelectorAll('.unflow-done')).toHaveLength(1);

    (document.querySelector('.unflow-done') as HTMLElement).click();
    await vi.waitFor(async () => expect((await getThread('a'))?.doneAt).toBeDefined());
  });

  it('groups only due reminders', () => {
    const groups = groupThreads([
      meta({ threadId: 'a', remindAt: 5 }),
      meta({ threadId: 'b', remindAt: Date.now() + 1e9 }),
      meta({ threadId: 'c' }),
    ]);

    expect(groups.due.map((t) => t.threadId)).toEqual(['a']);
  });
});

describe('panel groups', () => {
  it('show a due conversation once and strike through a handled one', async () => {
    const due = {
      ...meta({ threadId: 'a', alias: 'Due', pinned: true, tags: ['x'] }),
      remindAt: 5,
    };
    const handled = meta({ threadId: 'b', alias: 'Handled', doneAt: 1 });

    const groups = groupThreads([due, handled]);
    expect(groups.due).toHaveLength(1);
    expect(groups.pinned).toHaveLength(0);
    expect(groups.tagged).toHaveLength(0);

    await setThreads({ b: handled });
    await initUnflow(document);
    expect(document.querySelector('.unflow-row-done')).not.toBeNull();
  });
});

describe('a chosen filter', () => {
  const names = () => [...document.querySelectorAll('.unflow-name')].map((e) => e.textContent);

  it('narrows the panel list too, and can be turned off from the banner', async () => {
    await setThreads({
      a: meta({ threadId: 'a', alias: 'Pinned one', pinned: true }),
      b: meta({ threadId: 'b', alias: 'Other' }),
    });
    initFocus();
    await initUnflow(document);
    expect(names()).toEqual(['Pinned one', 'Other']);

    await vi.waitFor(() => expect(document.querySelectorAll('.chip')).toHaveLength(4));
    (document.querySelector('[data-focus="pinned"]') as HTMLElement).click();

    await vi.waitFor(() => expect(names()).toEqual(['Pinned one']));
    expect((document.getElementById('focus-active') as HTMLElement).hidden).toBe(false);

    document.getElementById('focus-reset')?.click();
    await vi.waitFor(() => expect(names()).toHaveLength(2));
  });
});
