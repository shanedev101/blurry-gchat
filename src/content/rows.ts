/**
 * Shows each conversation row's state: handled, due, and whether the list filter
 * keeps it. Rows without an id we can read are never hidden.
 */

import { t } from '../i18n';
import { isDone, isDue, matchesFocus } from '../features/triage';
import { getSettings, setSettings } from '../core/storage';
import { reopen } from '../features/threads';
import { sweep, sweepable } from './sweep';
import type { GCPSettings, ThreadStore } from '../types';
import type { SweepItem } from './sweep';

const ID_ATTR = 'data-gcp-thread-id';
const PILL_ID = 'gcp-focus';
const SWEEP_ID = 'gcp-sweep';

/** What the sweep button marks; kept fresh on every update. */
let readyToSweep: SweepItem[] = [];

export const rowTime = (row: HTMLElement): number | undefined =>
  Number(row.getAttribute('data-display-timestamp')) || undefined;

const hasName = (row: HTMLElement): boolean =>
  Boolean(row.querySelector('[data-gcp-el="name"]')?.textContent?.trim());

/**
 * One row per conversation, the one that shows a name. Home lists a conversation twice
 * (an icon-only row and a full row) with different times, so the full row is the truth.
 * In: rows [rail(no name, t=5), full(name, t=9)] for one id. Out: the full row.
 */
export function canonicalRows(): Map<string, HTMLElement> {
  const map = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>(`[${ID_ATTR}]`).forEach((row) => {
    const id = row.getAttribute(ID_ATTR) as string;
    const kept = map.get(id);
    if (!kept || (!hasName(kept) && hasName(row))) map.set(id, row);
  });
  return map;
}

/** The activity time of the conversation a row belongs to, read from its full row. */
export function threadTime(row: HTMLElement): number | undefined {
  const id = row.getAttribute(ID_ATTR);
  const main = id ? canonicalRows().get(id) : undefined;
  return rowTime(main ?? row);
}

/** The label of a filter. In: 'tag:work'. Out: 'work'. In: 'pinned'. Out: the translated name. */
export function focusName(focus: string): string {
  if (focus.startsWith('tag:')) return focus.slice(4);
  return t(`focus.${focus}` as 'focus.all');
}

/**
 * Applies the state to every decorated row and the "showing" pill.
 * A handled row that shows new activity is reopened.
 */
export function updateRows(store: ThreadStore, settings: GCPSettings, now = Date.now()): void {
  const filtering = settings.enabled && settings.focus !== '';
  let shown = 0;
  let total = 0;
  const kept = new Set<string>();

  const main = canonicalRows();
  const reopened = new Set<string>();

  document.querySelectorAll<HTMLElement>(`[${ID_ATTR}]`).forEach((row) => {
    const id = row.getAttribute(ID_ATTR) as string;
    const meta = store[id];
    const time = rowTime(main.get(id) ?? row);

    if (meta?.doneAt && !isDone(meta, time) && !reopened.has(id)) {
      reopened.add(id);
      void reopen(id);
    }

    row.classList.toggle('gcp-done', settings.enabled && isDone(meta, time));
    row.classList.toggle('gcp-due', settings.enabled && isDue(meta, now));
    const keep = !filtering || matchesFocus(settings.focus, meta, time, now);
    row.toggleAttribute('data-gcp-hide', !keep);
    total++;
    if (keep) {
      shown++;
      kept.add(id);
    }
  });

  showPill(filtering ? settings.focus : '', shown, total);
  showSweep(filtering ? [...kept].map((id) => itemOf(id, main, store)) : []);
}

function itemOf(id: string, main: Map<string, HTMLElement>, store: ThreadStore): SweepItem {
  const row = main.get(id);
  const name = row?.querySelector('[data-gcp-el="name"]')?.textContent?.trim() ?? '';
  return { id, name, time: row ? rowTime(row) : undefined, meta: store[id] };
}

/** The button next to the pill that marks every shown, open conversation handled. */
function showSweep(items: SweepItem[]): void {
  const ready = sweepable(items);
  let button = document.getElementById(SWEEP_ID) as HTMLButtonElement | null;
  if (ready.length === 0) {
    button?.remove();
    return;
  }
  if (!button) {
    button = document.createElement('button');
    button.id = SWEEP_ID;
    button.type = 'button';
    document.body.appendChild(button);
  }
  readyToSweep = ready;
  button.onclick = () => void sweep(readyToSweep);
  const text = t('sweep.pill', { n: String(ready.length) });
  if (button.textContent !== text) button.textContent = text;
}

function showPill(focus: string, shown: number, total: number): void {
  let pill = document.getElementById(PILL_ID);
  if (!focus) {
    pill?.remove();
    return;
  }
  if (!pill) {
    const button = document.createElement('button');
    button.id = PILL_ID;
    button.type = 'button';
    pill = button;
    pill.addEventListener('click', () => {
      void getSettings().then((stored) => setSettings({ ...stored, focus: '' }));
    });
    document.body.appendChild(pill);
  }
  const text = t('focus.showing', {
    name: focusName(focus),
    shown: String(shown),
    total: String(total),
  });
  if (pill.textContent !== text) pill.textContent = text;
}
