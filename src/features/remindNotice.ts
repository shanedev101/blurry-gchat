/** The reminder alarm: when to ring, and what to say without showing a covered name. */

import { t } from '../i18n';
import type { GCPSettings, ThreadMeta, ThreadStore } from '../types';
import { isDue } from './triage';

export const REPEAT_MS = 5 * 60_000;
export const SNOOZE_MS = 10 * 60_000;
export const MAX_RINGS = 6;
// The one-minute alarm can fire slightly early.
const EARLY_MS = 5000;

export type RemindAction = 'open' | 'snooze' | 'stop';

/** What is known about one due reminder: its time, the last ring, how often, and if turned off. */
export interface Ring {
  at: number;
  last: number;
  times: number;
  off?: boolean;
}
export type Rings = Record<string, Ring>;

/**
 * One step of the alarm. A due reminder rings at once, then every 5 minutes until it is
 * turned off, at most 6 times.
 * In: a due, rings {}. Out: ringing true, active [a]. One minute later: ringing false.
 */
export function ringStep(
  store: ThreadStore,
  rings: Rings,
  now: number
): { ringing: boolean; active: ThreadMeta[]; rings: Rings } {
  const due = Object.values(store).filter((meta) => isDue(meta, now));
  const next: Rings = {};
  for (const { threadId, remindAt } of due) {
    const old = rings[threadId];
    next[threadId] = old?.at === remindAt ? { ...old } : { at: remindAt!, last: 0, times: 0 };
  }
  const active = due.filter((meta) => !next[meta.threadId].off);
  const ringing = active.some(({ threadId }) => {
    const ring = next[threadId];
    return ring.times < MAX_RINGS && now - ring.last >= REPEAT_MS - EARLY_MS;
  });
  // Everything still active rings together, so there is only ever one notification.
  if (ringing) {
    for (const { threadId } of active) {
      next[threadId].last = now;
      next[threadId].times += 1;
    }
  }
  return { ringing, active, rings: next };
}

/** Turns the alarm off for every reminder ringing now. A new reminder time rings again. */
export function silence(rings: Rings): Rings {
  return Object.fromEntries(
    Object.entries(rings).map(([id, ring]) => [id, { ...ring, off: true }])
  );
}

/**
 * One line for the notification and the toast. A meeting hides every name; covered names
 * show only the user's own alias.
 */
export function noticeText(active: ThreadMeta[], settings: GCPSettings): string {
  if (active.length > 1) return t('notify.many', { n: String(active.length) });
  const [meta] = active;
  const sharing = settings.enabled && (settings.meeting || settings.panic);
  const covered = settings.enabled && settings.namesMode !== 'off';
  const name = sharing ? undefined : meta.alias || (covered ? undefined : meta.originalTitle);
  return name ? t('notify.one', { name }) : t('notify.oneHidden');
}
