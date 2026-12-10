import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/storage';
import type { ThreadMeta } from '../types';
import { MAX_RINGS, REPEAT_MS, noticeText, ringStep, silence } from './remindNotice';

const meta = (partial: Partial<ThreadMeta> & { threadId: string }): ThreadMeta => ({
  pinned: false,
  following: false,
  tags: [],
  updatedAt: 0,
  ...partial,
});
const shown = { ...DEFAULT_SETTINGS, namesMode: 'off' as const };
const START = 1_000_000;
const store = { a: meta({ threadId: 'a', remindAt: 5 }), b: meta({ threadId: 'b' }) };

describe('ringStep', () => {
  it('rings at once, stays quiet, then rings again after five minutes', () => {
    const first = ringStep(store, {}, START);
    expect(first.ringing).toBe(true);
    expect(first.active.map((m) => m.threadId)).toEqual(['a']);

    const soon = ringStep(store, first.rings, START + 60_000);
    expect(soon.ringing).toBe(false);
    expect(soon.active).toHaveLength(1);

    expect(ringStep(store, soon.rings, START + REPEAT_MS).ringing).toBe(true);
  });

  it('gives up after the last ring', () => {
    let rings = {};
    let count = 0;
    for (let i = 0; i < MAX_RINGS + 3; i++) {
      const step = ringStep(store, rings, START + i * REPEAT_MS);
      rings = step.rings;
      if (step.ringing) count++;
    }
    expect(count).toBe(MAX_RINGS);
  });

  it('stays off once turned off, until the reminder gets a new time', () => {
    const rings = silence(ringStep(store, {}, START).rings);
    const later = ringStep(store, rings, START + REPEAT_MS);
    expect(later.ringing).toBe(false);
    expect(later.active).toEqual([]);

    const moved = { a: meta({ threadId: 'a', remindAt: 8 }) };
    expect(ringStep(moved, later.rings, START + REPEAT_MS).ringing).toBe(true);
  });

  it('forgets reminders that are no longer due', () => {
    expect(ringStep({}, ringStep(store, {}, START).rings, START).rings).toEqual({});
  });
});

describe('noticeText', () => {
  const named = meta({ threadId: 'a', originalTitle: 'Lan Nguyen' });

  it('names the conversation only when names are not covered', () => {
    expect(noticeText([named], shown)).toContain('Lan Nguyen');
    expect(noticeText([named], DEFAULT_SETTINGS)).not.toContain('Lan Nguyen');
  });

  it('shows the alias while covered, but nothing at all in a meeting', () => {
    const aliased = { ...named, alias: 'Client A' };
    expect(noticeText([aliased], DEFAULT_SETTINGS)).toContain('Client A');
    expect(noticeText([aliased], { ...DEFAULT_SETTINGS, meeting: true })).not.toContain('Client A');
  });

  it('counts when several come due together', () => {
    expect(noticeText([named, meta({ threadId: 'b' })], shown)).toContain('2');
  });
});
