import { describe, it, expect } from 'vitest';
import {
  clearDone,
  getThread,
  markDoneMany,
  reopen,
  reopenMany,
  setRemind,
  toggleDone,
  togglePin,
} from './threads';
import {
  dueCount,
  focusCounts,
  isDone,
  isDue,
  matchesFocus,
  remindOptions,
  staleFocus,
  tagsInUse,
} from './triage';
import { importFromText, serializeBackup, exportAll } from './backup';
import type { ThreadMeta } from '../types';

const meta = (partial: Partial<ThreadMeta> = {}): ThreadMeta => ({
  threadId: 'a',
  pinned: false,
  following: false,
  tags: [],
  updatedAt: 0,
  ...partial,
});

describe('handled marks', () => {
  it('stay handled while the row is unchanged and reopen on new activity', () => {
    const handled = meta({ doneAt: 1, doneSeen: 100 });

    expect(isDone(handled, 100)).toBe(true);
    expect(isDone(handled, 250)).toBe(false);
  });

  it('stay handled when the row time is not known', () => {
    expect(isDone(meta({ doneAt: 1 }), 250)).toBe(true);
    expect(isDone(meta({ doneAt: 1, doneSeen: 100 }), undefined)).toBe(true);
    expect(isDone(undefined, 100)).toBe(false);
    expect(isDone(meta(), 100)).toBe(false);
  });

  it('are saved, reopened and cleared from the store', async () => {
    await toggleDone('a', 100, 'Real');
    expect(await getThread('a')).toMatchObject({ doneSeen: 100, originalTitle: 'Real' });

    await toggleDone('a', 100);
    expect(await getThread('a')).toBeNull();

    await toggleDone('x', 1);
    await toggleDone('y', 2);
    await togglePin('y');
    expect(await clearDone()).toBe(2);
    expect(await getThread('x')).toBeNull();
    expect(await getThread('y')).toMatchObject({ pinned: true, doneAt: undefined });
    expect(await clearDone()).toBe(0);
  });
});

describe('reminders', () => {
  it('are due at or after their time, not before', () => {
    expect(isDue(meta({ remindAt: 1000 }), 999)).toBe(false);
    expect(isDue(meta({ remindAt: 1000 }), 1000)).toBe(true);
    expect(isDue(meta(), 1000)).toBe(false);
  });

  it('count only what is due', () => {
    const store = { a: meta({ remindAt: 5 }), b: meta({ threadId: 'b', remindAt: 50 }) };

    expect(dueCount(store, 10)).toBe(1);
    expect(dueCount({}, 10)).toBe(0);
  });

  it('cancel handled marks and the other way round', async () => {
    await toggleDone('a', 100);
    await setRemind('a', 5000);
    expect(await getThread('a')).toMatchObject({ remindAt: 5000, doneAt: undefined });

    await toggleDone('a', 100);
    expect(await getThread('a')).toMatchObject({ doneAt: expect.any(Number), remindAt: undefined });

    await setRemind('a', null);
    await toggleDone('a');
    expect(await getThread('a')).toBeNull();
  });

  it('offer local times: tomorrow morning and the next Monday', () => {
    const wednesday = new Date(2026, 11, 9, 14, 30);
    const [in1h, in3h, tomorrow, monday] = remindOptions(wednesday);

    expect(in1h.at - wednesday.getTime()).toBe(3600_000);
    expect(in3h.at - wednesday.getTime()).toBe(3 * 3600_000);
    expect(new Date(tomorrow.at)).toEqual(new Date(2026, 11, 10, 9, 0));
    expect(new Date(monday.at)).toEqual(new Date(2026, 11, 14, 9, 0));
  });

  it('put the next Monday a week away when today is Monday or Sunday', () => {
    const monday = remindOptions(new Date(2026, 11, 14, 8, 0))[3];
    const sunday = remindOptions(new Date(2026, 11, 13, 22, 0))[3];

    expect(new Date(monday.at)).toEqual(new Date(2026, 11, 21, 9, 0));
    expect(new Date(sunday.at)).toEqual(new Date(2026, 11, 14, 9, 0));
  });

  it('survive a backup and restore', async () => {
    await setRemind('a', 12345, 'Real');
    await toggleDone('b', 7);

    const text = serializeBackup(await exportAll());
    await clearDone();
    await importFromText(text);

    expect(await getThread('a')).toMatchObject({ remindAt: 12345 });
    expect(await getThread('b')).toMatchObject({ doneSeen: 7 });
  });
});

describe('list filter', () => {
  const now = 1000;

  it('keeps everything with no filter', () => {
    expect(matchesFocus('', undefined, undefined, now)).toBe(true);
  });

  it('pinned, due and tag filters hide what they cannot confirm', () => {
    expect(matchesFocus('pinned', undefined, undefined, now)).toBe(false);
    expect(matchesFocus('pinned', meta({ pinned: true }), undefined, now)).toBe(true);
    expect(matchesFocus('due', meta({ remindAt: 5 }), undefined, now)).toBe(true);
    expect(matchesFocus('due', meta({ remindAt: 5000 }), undefined, now)).toBe(false);
    expect(matchesFocus('tag:work', meta({ tags: ['work'] }), undefined, now)).toBe(true);
    expect(matchesFocus('tag:work', meta({ tags: ['home'] }), undefined, now)).toBe(false);
  });

  it('not done keeps unknown rows and hides only handled ones', () => {
    expect(matchesFocus('open', undefined, 5, now)).toBe(true);
    expect(matchesFocus('open', meta({ doneAt: 1, doneSeen: 5 }), 5, now)).toBe(false);
    expect(matchesFocus('open', meta({ doneAt: 1, doneSeen: 5 }), 9, now)).toBe(true);
  });

  it('ignores a filter it does not know', () => {
    expect(matchesFocus('nonsense', undefined, undefined, now)).toBe(true);
  });

  it('lists tags, most used first', () => {
    const store = {
      a: meta({ tags: ['work', 'home'] }),
      b: meta({ threadId: 'b', tags: ['work'] }),
    };

    expect(tagsInUse(store)).toEqual(['work', 'home']);
    expect(tagsInUse({})).toEqual([]);
  });
});

describe('reopen', () => {
  it('takes the mark off and does nothing when called again', async () => {
    await toggleDone('r', 5);
    await reopen('r');
    await reopen('r');

    expect(await getThread('r')).toBeNull();
  });

  it('keeps other data on the thread', async () => {
    await togglePin('r');
    await toggleDone('r', 5);
    await reopen('r');

    expect((await getThread('r'))?.pinned).toBe(true);
    expect((await getThread('r'))?.doneAt).toBeUndefined();
  });
});

describe('markDoneMany and reopenMany', () => {
  it('marks many in one go and skips the ones already handled', async () => {
    await toggleDone('x', 1);

    const changed = await markDoneMany([
      { id: 'x', time: 1 },
      { id: 'y', time: 2, title: 'Why' },
      { id: 'z' },
    ]);

    expect(changed).toBe(2);
    expect((await getThread('y'))?.doneSeen).toBe(2);
    expect((await getThread('y'))?.originalTitle).toBe('Why');
  });

  it('reopens many, keeps other data and removes the empty ones', async () => {
    await togglePin('p');
    await markDoneMany([
      { id: 'p', time: 1 },
      { id: 'q', time: 1 },
    ]);

    await reopenMany(['p', 'q', 'missing']);

    expect((await getThread('p'))?.pinned).toBe(true);
    expect((await getThread('p'))?.doneAt).toBeUndefined();
    expect(await getThread('q')).toBeNull();
  });

  it('does nothing for an empty list', async () => {
    expect(await markDoneMany([])).toBe(0);
  });
});

describe('focusCounts and staleFocus', () => {
  const m = (partial: Partial<ThreadMeta> & { threadId: string }): ThreadMeta => ({
    pinned: false,
    following: false,
    tags: [],
    updatedAt: 0,
    ...partial,
  });
  const store = {
    a: m({ threadId: 'a', pinned: true, tags: ['work'] }),
    b: m({ threadId: 'b', doneAt: 1 }),
  };

  it('counts what each filter can show', () => {
    expect(focusCounts(store, 100)).toEqual({ pinned: 1, due: 0, done: 1 });
  });

  it('calls a filter stale only when it can match nothing', () => {
    expect(staleFocus('pinned', store, 100)).toBe(false);
    expect(staleFocus('pinned', {}, 100)).toBe(true);
    expect(staleFocus('due', store, 100)).toBe(true);
    expect(staleFocus('tag:work', store, 100)).toBe(false);
    expect(staleFocus('tag:gone', store, 100)).toBe(true);
    expect(staleFocus('open', {}, 100)).toBe(false);
    expect(staleFocus('', {}, 100)).toBe(false);
  });
});
