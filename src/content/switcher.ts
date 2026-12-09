/**
 * Quick switcher: type a few letters of a name, alias or #tag and jump to that
 * conversation. Names follow the page's cover, so nothing is shown that the page hides.
 */

import { toggleDone } from '../features/threads';
import { isDone, isDue } from '../features/triage';
import { t } from '../i18n';
import type { ThreadMeta, ThreadStore } from '../types';
import { focusThread, getThreadCache } from './inject';
import { sweep, sweepable } from './sweep';
import { canonicalRows, rowTime } from './rows';

const ID = 'gcp-switcher';

export interface Entry {
  id: string;
  name: string;
  meta?: ThreadMeta;
  time?: number;
  /** The state shown now, which may be ahead of what is saved. */
  done?: boolean;
}

/** Conversations in the list now. */
function currentEntries(store: ThreadStore): Entry[] {
  const out: Entry[] = [];
  canonicalRows().forEach((row, id) => {
    const name = row.querySelector('[data-gcp-el="name"]')?.textContent?.trim() ?? '';
    out.push({ id, name, meta: store[id], time: rowTime(row) });
  });
  return out;
}

/**
 * Entries that match, due first, then pinned, then the list order.
 * In: 'work' or '#work'. Out: entries whose name, alias or tag contains it.
 */
export function rank(entries: Entry[], query: string, now = Date.now()): Entry[] {
  const q = query.trim().toLowerCase();
  const tagOnly = q.startsWith('#') ? q.slice(1) : null;
  const matches = entries.filter(({ name, meta }) => {
    if (!q) return true;
    const tags = (meta?.tags ?? []).map((tag) => tag.toLowerCase());
    if (tagOnly !== null) return tags.some((tag) => tag.includes(tagOnly));
    return [name, meta?.alias ?? '', ...tags].some((text) => text.toLowerCase().includes(q));
  });
  const score = (e: Entry): number =>
    (isDue(e.meta, now) ? 2 : 0) +
    (e.meta?.pinned ? 1 : 0) -
    ((e.done ?? isDone(e.meta, e.time)) ? 3 : 0);
  return matches
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => score(b.entry) - score(a.entry) || a.index - b.index)
    .map(({ entry }) => entry);
}

export function closeSwitcher(): void {
  document.getElementById(ID)?.remove();
}

export function toggleSwitcher(): void {
  if (document.getElementById(ID)) closeSwitcher();
  else openSwitcher();
}

function openSwitcher(): void {
  const overlay = document.createElement('div');
  overlay.id = ID;
  const box = document.createElement('div');
  box.className = 'gcp-sw-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = t('switch.placeholder');
  input.setAttribute('aria-label', t('switch.placeholder'));
  const list = document.createElement('div');
  list.className = 'gcp-sw-list';
  list.setAttribute('role', 'listbox');
  const sweepButton = document.createElement('button');
  sweepButton.type = 'button';
  sweepButton.className = 'gcp-sw-sweep';
  const hint = document.createElement('p');
  hint.className = 'gcp-sw-hint';
  hint.textContent = t('switch.hint');
  box.append(input, list, sweepButton, hint);
  overlay.appendChild(box);
  document.body.appendChild(overlay);

  let active = 0;
  let shown: Entry[] = [];
  let matching: Entry[] = [];
  // Done states chosen here and not saved yet, so quick key presses cannot undo each other.
  const pending = new Map<string, boolean>();

  const render = (): void => {
    const entries = currentEntries(getThreadCache()).map((entry) => ({
      ...entry,
      done: pending.get(entry.id) ?? isDone(entry.meta, entry.time),
    }));
    const ranked = rank(entries, input.value);
    shown = ranked.slice(0, 8);
    matching = sweepable(ranked.filter((entry) => !entry.done));
    sweepButton.hidden = matching.length === 0;
    sweepButton.textContent = t('sweep.button', { n: String(matching.length) });
    active = Math.min(active, Math.max(shown.length - 1, 0));
    list.textContent = '';
    if (shown.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'gcp-sw-empty';
      empty.textContent = t('switch.empty');
      list.appendChild(empty);
      return;
    }
    shown.forEach((entry, index) => list.appendChild(makeRow(entry, index === active)));
  };

  const makeRow = (entry: Entry, isActive: boolean): HTMLElement => {
    const row = document.createElement('button');
    row.type = 'button';
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', String(isActive));
    row.className = 'gcp-sw-row' + (entry.done ? ' gcp-sw-done' : '');
    const alias = entry.meta?.alias;
    const name = document.createElement('span');
    name.className = 'gcp-sw-name' + (alias ? ' gcp-sw-alias' : '');
    // With an alias the real name is not shown, so there is nothing to cover.
    name.textContent = alias || entry.name;
    row.appendChild(name);
    const flags = [
      entry.meta?.pinned ? t('tool.pin') : '',
      isDue(entry.meta, Date.now()) ? t('badge.due') : '',
    ]
      .concat(entry.meta?.tags ?? [])
      .filter(Boolean);
    if (flags.length) {
      const small = document.createElement('span');
      small.className = 'gcp-sw-flags';
      small.textContent = flags.join(' · ');
      row.appendChild(small);
    }
    row.addEventListener('click', () => open(entry));
    return row;
  };

  const sweepAll = (): void => {
    const items = matching;
    closeSwitcher();
    void sweep(items);
  };
  sweepButton.addEventListener('click', sweepAll);

  const open = (entry: Entry): void => {
    closeSwitcher();
    focusThread(entry.id);
  };

  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') closeSwitcher();
    else if (event.key === 'ArrowDown') active = Math.min(active + 1, shown.length - 1);
    else if (event.key === 'ArrowUp') active = Math.max(active - 1, 0);
    else if (event.key === 'Enter' && event.ctrlKey && event.shiftKey) {
      event.preventDefault();
      if (matching.length) sweepAll();
      return;
    } else if (event.key === 'Enter' && shown[active]) {
      event.preventDefault();
      const entry = shown[active];
      if (!event.shiftKey) return open(entry);
      pending.set(entry.id, !entry.done);
      void toggleDone(entry.id, entry.time, entry.name);
      render();
      return;
    } else return;
    event.preventDefault();
    render();
  });
  overlay.addEventListener('click', (event) => event.target === overlay && closeSwitcher());

  render();
  input.focus();
}
