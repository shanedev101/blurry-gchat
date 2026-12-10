/**
 * Clearing many conversations at once: pick the ones that are open, mark them handled in one
 * step, and offer an undo for a few seconds.
 */

import { markDoneMany, reopenMany } from '../features/threads';
import { isDone, isDue } from '../features/triage';
import { t } from '../i18n';
import type { ThreadMeta } from '../types';

const TOAST_ID = 'gcp-toast';
const TOAST_MS = 10_000;

export interface SweepItem {
  id: string;
  name: string;
  time?: number;
  meta?: ThreadMeta;
}

/**
 * The conversations a sweep may mark: open, not pinned and not waiting on a reminder.
 * In: items a (open), b (pinned), c (handled), d (reminder due). Out: [a].
 */
export function sweepable<T extends SweepItem>(items: T[], now = Date.now()): T[] {
  return items.filter(
    ({ meta, time }) => !isDone(meta, time) && !meta?.pinned && !isDue(meta, now)
  );
}

/** A short message with one button, replacing any message already shown. */
export function showToast(text: string, action: string, onAction: () => void): void {
  document.getElementById(TOAST_ID)?.remove();
  const toast = document.createElement('div');
  toast.id = TOAST_ID;
  toast.setAttribute('role', 'status');
  const label = document.createElement('span');
  label.textContent = text;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = action;
  button.addEventListener('click', () => {
    onAction();
    toast.remove();
  });
  toast.append(label, button);
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), TOAST_MS);
}

/** Marks the items handled, then shows how many with an undo. Returns how many changed. */
export async function sweep(items: SweepItem[]): Promise<number> {
  const entries = items.map(({ id, time, name }) => ({ id, time, title: name }));
  const done = await markDoneMany(entries);
  if (done === 0) return 0;
  const ids = items.map((item) => item.id);
  showToast(t('sweep.toast', { n: String(done) }), t('sweep.undo'), () => void reopenMany(ids));
  return done;
}
