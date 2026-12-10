import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DEFAULT_SETTINGS, getSettings, setSettings, setThreads } from '../core/storage';
import { getThread, setRemind, toggleDone } from '../features/threads';
import { decorateItem, getThreadCache, initInject, onThreadsChange } from './inject';
import { updateRows } from './rows';
import { rank, toggleSwitcher } from './switcher';
import type { ThreadMeta } from '../types';

const meta = (partial: Partial<ThreadMeta> & { threadId: string }): ThreadMeta => ({
  pinned: false,
  following: false,
  tags: [],
  updatedAt: 0,
  ...partial,
});

/** A row like Google's: a group id and the activity time Google writes on it. */
function mountRow(id: string, name: string, time = 100): HTMLElement {
  const row = document.createElement('span');
  row.setAttribute('role', 'listitem');
  row.setAttribute('data-group-id', `space/${id}`);
  row.setAttribute('data-display-timestamp', String(time));
  row.innerHTML = `<span data-gcp-el="name">${name}</span>`;
  document.body.appendChild(row);
  decorateItem(row);
  return row;
}

const press = (init: KeyboardEventInit, target: Element | Document = document) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));

beforeEach(() => {
  document.body.innerHTML = '';
  document.body.className = '';
});

describe('row states', () => {
  it('dims a handled row and reopens it when Google shows new activity', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', doneAt: 1, doneSeen: 100 }) });
    await initInject();
    const row = mountRow('a', 'Alpha', 100);

    updateRows(getThreadCache(), DEFAULT_SETTINGS);
    expect(row.classList.contains('gcp-done')).toBe(true);

    row.setAttribute('data-display-timestamp', '250');
    updateRows(getThreadCache(), DEFAULT_SETTINGS);
    expect(row.classList.contains('gcp-done')).toBe(false);
    await vi.waitFor(async () => expect(await getThread('space/a')).toBeNull());
  });

  it('marks a due reminder and shows the badge', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', remindAt: 5 }) });
    await initInject();
    const row = mountRow('a', 'Alpha');

    updateRows(getThreadCache(), DEFAULT_SETTINGS, 10);

    expect(row.classList.contains('gcp-due')).toBe(true);
    expect(row.querySelector('.gcp-badge-due')).not.toBeNull();
  });

  it('shows the time of a reminder that is not due yet', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', remindAt: Date.now() + 3600_000 }) });
    await initInject();
    const row = mountRow('a', 'Alpha');

    expect(row.querySelector('.gcp-badge')?.textContent).toMatch(/^Remind \d\d:\d\d/);
  });

  it('does nothing while the extension is off', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', doneAt: 1, doneSeen: 100 }) });
    await initInject();
    const row = mountRow('a', 'Alpha', 100);

    updateRows(getThreadCache(), { ...DEFAULT_SETTINGS, enabled: false, focus: 'pinned' });

    expect(row.classList.contains('gcp-done')).toBe(false);
    expect(row.hasAttribute('data-gcp-hide')).toBe(false);
    expect(document.getElementById('gcp-focus')).toBeNull();
  });
});

describe('list filter', () => {
  it('hides rows that do not match and says how many are shown', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', pinned: true }) });
    await initInject();
    const kept = mountRow('a', 'Alpha');
    const hidden = mountRow('b', 'Beta');

    updateRows(getThreadCache(), { ...DEFAULT_SETTINGS, focus: 'pinned' });

    expect(kept.hasAttribute('data-gcp-hide')).toBe(false);
    expect(hidden.hasAttribute('data-gcp-hide')).toBe(true);
    expect(document.getElementById('gcp-focus')?.textContent).toContain('1 of 2');
  });

  it('never hides a row it cannot identify', async () => {
    await initInject();
    const unknown = document.createElement('span');
    unknown.setAttribute('role', 'listitem');
    document.body.appendChild(unknown);

    updateRows(getThreadCache(), { ...DEFAULT_SETTINGS, focus: 'pinned' });

    expect(unknown.hasAttribute('data-gcp-hide')).toBe(false);
  });

  it('shows everything again when the pill is clicked', async () => {
    await initInject();
    mountRow('a', 'Alpha');
    await setSettings({ ...DEFAULT_SETTINGS, focus: 'pinned' });
    updateRows(getThreadCache(), { ...DEFAULT_SETTINGS, focus: 'pinned' });

    (document.getElementById('gcp-focus') as HTMLElement).click();

    await vi.waitFor(async () => expect((await getSettings()).focus).toBe(''));
    updateRows(getThreadCache(), DEFAULT_SETTINGS);
    expect(document.getElementById('gcp-focus')).toBeNull();
  });

  it('refreshes when the saved conversations change', async () => {
    await initInject();
    const hook = vi.fn();
    onThreadsChange(hook);

    await setRemind('space/a', 5);

    await vi.waitFor(() => expect(hook).toHaveBeenCalled());
  });
});

describe('toolbar', () => {
  it('marks done and opens the reminder menu from the row buttons', async () => {
    await initInject();
    const row = mountRow('a', 'Alpha', 100);

    (row.querySelector('.gcp-tb-done') as HTMLElement).click();
    await vi.waitFor(async () =>
      expect(await getThread('space/a')).toMatchObject({ doneSeen: 100 })
    );

    (row.querySelector('.gcp-tb-remind') as HTMLElement).click();
    const options = row.querySelectorAll('.gcp-remind button');
    expect(options).toHaveLength(5);

    (options[0] as HTMLElement).click();
    await vi.waitFor(async () =>
      expect((await getThread('space/a'))?.remindAt).toBeGreaterThan(Date.now())
    );
    expect(row.querySelector('.gcp-remind')).toBeNull();
  });

  it('closes the reminder menu on an outside click', async () => {
    await initInject();
    const row = mountRow('a', 'Alpha');
    (row.querySelector('.gcp-tb-remind') as HTMLElement).click();
    await new Promise((resolve) => setTimeout(resolve, 5));

    document.body.click();

    expect(row.querySelector('.gcp-remind')).toBeNull();
  });
});

describe('quick switcher', () => {
  const entry = (id: string, name: string, m?: ThreadMeta) => ({ id, name, meta: m });

  it('ranks due first, then pinned, handled last, and keeps list order otherwise', () => {
    const entries = [
      entry('1', 'one'),
      entry('2', 'two', meta({ threadId: '2', doneAt: 1 })),
      entry('3', 'three', meta({ threadId: '3', pinned: true })),
      entry('4', 'four', meta({ threadId: '4', remindAt: 5 })),
    ];

    expect(rank(entries, '', 10).map((e) => e.id)).toEqual(['4', '3', '1', '2']);
  });

  it('finds by name, alias, tag and #tag, ignoring case', () => {
    const entries = [
      entry('1', 'Project Phoenix', meta({ threadId: '1', alias: 'Boss', tags: ['Work'] })),
      entry('2', 'Family'),
    ];

    expect(rank(entries, 'phoe').map((e) => e.id)).toEqual(['1']);
    expect(rank(entries, 'boss').map((e) => e.id)).toEqual(['1']);
    expect(rank(entries, '#wor').map((e) => e.id)).toEqual(['1']);
    expect(rank(entries, '#fam')).toEqual([]);
    expect(rank(entries, 'zzz')).toEqual([]);
  });

  it('opens, filters, moves the selection and closes with Escape', async () => {
    await initInject();
    mountRow('a', 'Alpha');
    mountRow('b', 'Beta');

    toggleSwitcher();
    const input = document.querySelector('#gcp-switcher input') as HTMLInputElement;
    expect(document.querySelectorAll('.gcp-sw-row')).toHaveLength(2);

    input.value = 'bet';
    input.dispatchEvent(new Event('input'));
    expect(document.querySelectorAll('.gcp-sw-row')).toHaveLength(1);

    input.value = 'nothing';
    input.dispatchEvent(new Event('input'));
    expect(document.querySelector('.gcp-sw-empty')).not.toBeNull();

    press({ key: 'Escape' }, input);
    expect(document.getElementById('gcp-switcher')).toBeNull();
  });

  it('shows the alias instead of the real name', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', alias: 'Client A' }) });
    await initInject();
    mountRow('a', 'Real Person');

    toggleSwitcher();

    const name = document.querySelector('.gcp-sw-name') as HTMLElement;
    expect(name.textContent).toBe('Client A');
    expect(name.classList.contains('gcp-sw-alias')).toBe(true);
  });

  it('opens the highlighted conversation on Enter', async () => {
    await initInject();
    const row = mountRow('a', 'Alpha');
    row.scrollIntoView = vi.fn();
    const click = vi.fn();
    row.addEventListener('click', click);

    toggleSwitcher();
    press({ key: 'Enter' }, document.querySelector('#gcp-switcher input') as HTMLElement);

    expect(click).toHaveBeenCalled();
    expect(document.getElementById('gcp-switcher')).toBeNull();
  });

  it('marks done with Shift+Enter and keeps the switcher open', async () => {
    await initInject();
    mountRow('a', 'Alpha', 100);

    toggleSwitcher();
    press(
      { key: 'Enter', shiftKey: true },
      document.querySelector('#gcp-switcher input') as HTMLElement
    );

    await vi.waitFor(async () => expect((await getThread('space/a'))?.doneSeen).toBe(100));
    expect(document.getElementById('gcp-switcher')).not.toBeNull();
    await vi.waitFor(() =>
      expect(document.querySelector('.gcp-sw-row')?.classList.contains('gcp-sw-done')).toBe(true)
    );
  });

  it('toggles closed when called again', () => {
    toggleSwitcher();
    toggleSwitcher();

    expect(document.getElementById('gcp-switcher')).toBeNull();
  });
});

describe('done survives a reload of the saved list', () => {
  it('keeps a handled row handled after its toolbar state is rebuilt', async () => {
    await initInject();
    const row = mountRow('a', 'Alpha', 100);
    await toggleDone('space/a', 100);
    await vi.waitFor(() => expect(getThreadCache()['space/a']?.doneAt).toBeDefined());

    decorateItem(row);

    expect(row.querySelector('.gcp-badge-done')).not.toBeNull();
    expect(row.querySelector('.gcp-tb-done')?.classList.contains('gcp-active')).toBe(true);
  });
});

/** Home lists a conversation twice: an icon-only row (no name) and a full row, with different times. */
function mountRail(id: string, time: number): HTMLElement {
  const row = document.createElement('span');
  row.setAttribute('role', 'listitem');
  row.setAttribute('data-group-id', `space/${id}`);
  row.setAttribute('data-display-timestamp', String(time));
  document.body.appendChild(row);
  decorateItem(row);
  return row;
}

describe('a conversation listed twice', () => {
  it('stays handled when only the icon-only row has another time', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', doneAt: 1, doneSeen: 100 }) });
    await initInject();
    mountRail('a', 55);
    const full = mountRow('a', 'Alpha', 100);

    updateRows(getThreadCache(), DEFAULT_SETTINGS);

    expect(full.classList.contains('gcp-done')).toBe(true);
    expect((await getThread('space/a'))?.doneAt).toBe(1);
  });

  it('reopens once, and never marks it handled again, when the full row changes', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', doneAt: 1, doneSeen: 100 }) });
    await initInject();
    mountRail('a', 100);
    mountRow('a', 'Alpha', 250);

    updateRows(getThreadCache(), DEFAULT_SETTINGS);
    updateRows(getThreadCache(), DEFAULT_SETTINGS);
    await vi.waitFor(async () => expect(await getThread('space/a')).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(await getThread('space/a')).toBeNull();
  });
});

describe('clearing many at once', () => {
  it('marks every matching open conversation with Ctrl+Shift+Enter, but not pinned ones', async () => {
    await setThreads({
      'space/c': meta({ threadId: 'space/c', pinned: true }),
      'space/d': meta({ threadId: 'space/d', doneAt: 1, doneSeen: 100 }),
    });
    await initInject();
    ['a', 'b', 'c', 'd'].forEach((id) => mountRow(id, `Team ${id}`, 100));

    toggleSwitcher();
    const input = document.querySelector('#gcp-switcher input') as HTMLInputElement;
    input.value = 'team';
    input.dispatchEvent(new Event('input'));
    const button = document.querySelector('.gcp-sw-sweep') as HTMLElement;
    expect(button.textContent).toBe('Mark 2 matching as done');

    press({ key: 'Enter', ctrlKey: true, shiftKey: true }, input);

    await vi.waitFor(async () => expect((await getThread('space/a'))?.doneAt).toBeDefined());
    expect((await getThread('space/b'))?.doneAt).toBeDefined();
    expect((await getThread('space/c'))?.doneAt).toBeUndefined();
    expect(document.getElementById('gcp-switcher')).toBeNull();
    expect(document.getElementById('gcp-toast')?.textContent).toContain('Marked 2 as done');
  });

  it('undoes the whole sweep from the message', async () => {
    await initInject();
    mountRow('a', 'Alpha', 100);
    mountRow('b', 'Beta', 100);
    toggleSwitcher();
    (document.querySelector('.gcp-sw-sweep') as HTMLElement).click();
    await vi.waitFor(async () => expect((await getThread('space/a'))?.doneAt).toBeDefined());

    (document.querySelector('#gcp-toast button') as HTMLElement).click();

    await vi.waitFor(async () => expect(await getThread('space/a')).toBeNull());
    expect(await getThread('space/b')).toBeNull();
    expect(document.getElementById('gcp-toast')).toBeNull();
  });

  it('hides the button when nothing can be marked', async () => {
    await initInject();
    toggleSwitcher();

    expect((document.querySelector('.gcp-sw-sweep') as HTMLElement).hidden).toBe(true);
  });

  it('offers the same from the filter pill and marks only what the filter shows', async () => {
    await setThreads({ 'space/a': meta({ threadId: 'space/a', tags: ['work'] }) });
    await initInject();
    mountRow('a', 'Alpha', 100);
    mountRow('b', 'Beta', 100);

    updateRows(getThreadCache(), { ...DEFAULT_SETTINGS, focus: 'tag:work' });
    const button = document.getElementById('gcp-sweep') as HTMLElement;
    expect(button.textContent).toBe('Mark these 1 as done');

    button.click();
    await vi.waitFor(async () => expect((await getThread('space/a'))?.doneAt).toBeDefined());
    expect(await getThread('space/b')).toBeNull();
  });

  it('shows no sweep button without a filter', async () => {
    await initInject();
    mountRow('a', 'Alpha');

    updateRows(getThreadCache(), DEFAULT_SETTINGS);

    expect(document.getElementById('gcp-sweep')).toBeNull();
  });
});
