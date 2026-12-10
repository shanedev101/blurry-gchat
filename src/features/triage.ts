/**
 * Rules for handled marks, reminders and the list filter. Pure, so the page, the
 * panel and the background worker all agree.
 */

import type { ThreadMeta, ThreadStore } from '../types';

/**
 * Handled until the row shows new activity.
 * In: doneAt set, doneSeen 100, rowTime 100. Out: true. rowTime 200 (new message): false.
 */
export function isDone(meta: ThreadMeta | undefined, rowTime?: number): boolean {
  if (!meta?.doneAt) return false;
  if (rowTime === undefined || meta.doneSeen === undefined) return true;
  return meta.doneSeen === rowTime;
}

/** A reminder whose time has come. */
export function isDue(meta: ThreadMeta | undefined, now: number): boolean {
  return Boolean(meta?.remindAt) && (meta?.remindAt as number) <= now;
}

/** Reminders that are due now. This is the number on the toolbar icon. */
export function dueCount(store: ThreadStore, now: number): number {
  return Object.values(store).filter((meta) => isDue(meta, now)).length;
}

/**
 * Whether a row stays visible under the list filter. A row we know nothing about
 * is only hidden by the pinned, due and tag filters, never by "open".
 * In: focus 'pinned', meta.pinned false. Out: false.
 */
export function matchesFocus(
  focus: string,
  meta: ThreadMeta | undefined,
  rowTime: number | undefined,
  now: number
): boolean {
  if (!focus) return true;
  if (focus === 'pinned') return Boolean(meta?.pinned);
  if (focus === 'due') return isDue(meta, now);
  if (focus === 'open') return !isDone(meta, rowTime);
  if (focus.startsWith('tag:')) return Boolean(meta?.tags.includes(focus.slice(4)));
  return true;
}

/**
 * How many saved conversations each fixed filter can show.
 * In: one pinned, one done, none due. Out: { pinned: 1, due: 0, done: 1 }.
 */
export function focusCounts(
  store: ThreadStore,
  now: number
): { pinned: number; due: number; done: number } {
  const all = Object.values(store);
  return {
    pinned: all.filter((meta) => meta.pinned).length,
    due: all.filter((meta) => isDue(meta, now)).length,
    done: all.filter((meta) => meta.doneAt).length,
  };
}

/**
 * A filter that can no longer match anything, so it would only empty the list.
 * In: focus 'pinned', nothing pinned. Out: true. In: focus 'open'. Out: false.
 */
export function staleFocus(focus: string, store: ThreadStore, now: number): boolean {
  if (focus === 'pinned') return focusCounts(store, now).pinned === 0;
  if (focus === 'due') return focusCounts(store, now).due === 0;
  if (focus.startsWith('tag:')) return !tagsInUse(store).includes(focus.slice(4));
  return false;
}

export interface RemindOption {
  key: 'in1h' | 'in3h' | 'tomorrow' | 'monday';
  at: number;
}

/**
 * Times offered in the reminder menu, in local time.
 * In: Wednesday 14:30. Out: 15:30 today, 17:30 today, Thursday 09:00, next Monday 09:00.
 */
export function remindOptions(now: Date): RemindOption[] {
  const hour = 3600_000;
  const at9 = (daysAhead: number): number => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysAhead);
    d.setHours(9, 0, 0, 0);
    return d.getTime();
  };
  const untilMonday = (8 - now.getDay()) % 7 || 7;
  return [
    { key: 'in1h', at: now.getTime() + hour },
    { key: 'in3h', at: now.getTime() + 3 * hour },
    { key: 'tomorrow', at: at9(1) },
    { key: 'monday', at: at9(untilMonday) },
  ];
}

/** Tags in use, most used first. In: two threads tagged work, one tagged home. Out: ['work', 'home']. */
export function tagsInUse(store: ThreadStore): string[] {
  const counts = new Map<string, number>();
  for (const meta of Object.values(store)) {
    for (const tag of meta.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([tag]) => tag);
}
