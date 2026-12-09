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
    <div id="focus-chips"></div><button id="clear-done" hidden></button>
    <input id="unflow-search" /><div id="unflow-lists"></div><div id="unflow-empty"></div>`;
});

describe('filter chips', () => {
  it('offer the fixed filters and every tag, and mark the current one', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, focus: 'tag:work' });
    await setThreads({ a: meta({ threadId: 'a', tags: ['work'] }) });

    initFocus();

    await vi.waitFor(() => expect(document.querySelectorAll('.chip')).toHaveLength(5));
    const pressed = document.querySelector('.chip[aria-pressed="true"]');
    expect(pressed?.textContent).toBe('work');
  });

  it('save the choice when clicked', async () => {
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
