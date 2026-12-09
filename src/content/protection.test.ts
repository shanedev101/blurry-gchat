import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/storage';
import { findUncovered, startCoverageWatch } from './coverage';
import { effectiveSettings } from './effective';
import { applyHotkey } from './hotkeys';
import { startTagger, tagItem } from './tagger';

const on = { ...DEFAULT_SETTINGS, chatMode: 'blur' as const };
const key = (init: KeyboardEventInit) =>
  new KeyboardEvent('keydown', { cancelable: true, ctrlKey: true, shiftKey: true, ...init });

beforeEach(() => {
  document.body.innerHTML = '';
});
afterEach(() => vi.useRealTimers());

describe('effectiveSettings', () => {
  const user = { ...DEFAULT_SETTINGS, namesMode: 'hide' as const };

  it('covers everything in meeting mode without weakening a hide', () => {
    const shown = effectiveSettings({ ...user, meeting: true });

    expect(shown.namesMode).toBe('hide');
    expect(shown.chatMode).toBe('blur');
    expect(shown.chatAvatarsMode).toBe('blur');
    expect(user.chatMode).toBe('off');
  });

  it('changes nothing when no cover is on', () => {
    expect(effectiveSettings(user)).toBe(user);
    expect(effectiveSettings(DEFAULT_SETTINGS, { away: true })).toBe(DEFAULT_SETTINGS);
  });
});

describe('applyHotkey', () => {
  it('toggles panic and blocks the browser shortcut', () => {
    const event = key({ key: 'P' });

    expect(applyHotkey(event, DEFAULT_SETTINGS)?.panic).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it('cycles the names mode', () => {
    expect(applyHotkey(key({ key: 'l' }), DEFAULT_SETTINGS)?.namesMode).toBe('hide');
  });

  it('ignores held keys and other combinations', () => {
    expect(applyHotkey(key({ key: 'p', repeat: true }), DEFAULT_SETTINGS)).toBeNull();
    expect(applyHotkey(key({ key: 'p', altKey: true }), DEFAULT_SETTINGS)).toBeNull();
    expect(applyHotkey(key({ key: 'k' }), DEFAULT_SETTINGS)).toBeNull();
    expect(applyHotkey(key({ key: 'p', shiftKey: false }), DEFAULT_SETTINGS)).toBeNull();
  });
});

describe('tagger', () => {
  it('finds a name nested nine levels deep, as on the real page', () => {
    document.body.innerHTML = `<span role="listitem" id="row"><div><div><div><div><div><div>
      <span><span><bdi>Lan Nguyen</bdi></span><span>see you soon</span></span></div></div></div></div></div></div></span>`;
    const row = document.getElementById('row') as HTMLElement;
    tagItem(row);

    expect(row.querySelector('bdi')?.getAttribute('data-gcp-el')).toBe('name');
    expect(row.querySelectorAll('[data-gcp-el="preview"]')).toHaveLength(1);
  });

  it('treats a short name inside bdi as a name', () => {
    document.body.innerHTML =
      '<span role="listitem" id="row"><div><bdi>An</bdi><span>ok then</span></div></span>';
    const row = document.getElementById('row') as HTMLElement;
    tagItem(row);

    expect(row.querySelector('bdi')?.getAttribute('data-gcp-el')).toBe('name');
  });

  it('tags a row that is filled after it first appears', () => {
    document.body.innerHTML = '<span role="listitem" id="row"></span>';
    const row = document.getElementById('row') as HTMLElement;
    tagItem(row);

    row.innerHTML = '<div><span>Lan Nguyen</span><span>see you soon</span></div>';
    tagItem(row);

    expect(row.querySelectorAll('[data-gcp-el="name"]')).toHaveLength(1);
    expect(row.querySelectorAll('[data-gcp-el="preview"]')).toHaveLength(1);
  });

  it('still runs while the page keeps changing', async () => {
    vi.useFakeTimers();
    const observer = startTagger();
    document.body.innerHTML = '<span role="listitem"><span>Lan Nguyen</span></span>';

    for (let i = 0; i < 6; i++) {
      document.body.appendChild(document.createElement('i'));
      await vi.advanceTimersByTimeAsync(40);
    }

    expect(document.querySelector('[data-gcp-el="name"]')).not.toBeNull();
    observer.disconnect();
  });
});

describe('coverage warning', () => {
  const brokenChat = '<div data-is-message="true"><p>renamed</p></div>';

  it('reports what is switched on but cannot be found', () => {
    document.body.innerHTML = brokenChat;

    expect(findUncovered(on)).toEqual(['what.messages']);
    expect(findUncovered({ ...on, chatMode: 'off' })).toEqual([]);
    expect(findUncovered({ ...on, panic: true })).toEqual([]);
    expect(findUncovered({ ...on, enabled: false })).toEqual([]);
  });

  it('warns after two misses and stays closed once dismissed', () => {
    vi.useFakeTimers();
    document.body.innerHTML = brokenChat;
    const stop = startCoverageWatch(() => on);

    vi.advanceTimersByTime(3000);
    expect(document.getElementById('gcp-warning')).toBeNull();
    vi.advanceTimersByTime(3000);
    expect(document.getElementById('gcp-warning')?.textContent).toContain('message text');

    document.getElementById('gcp-warning')?.click();
    vi.advanceTimersByTime(6000);
    expect(document.getElementById('gcp-warning')).toBeNull();
    stop();
  });
});

describe('after the extension is updated', () => {
  it('an orphaned page stops checking and shows no warning', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div data-is-message="true"><p>renamed</p></div>';
    const stop = startCoverageWatch(() => on);
    (chrome.runtime as { id: string | undefined }).id = undefined;

    vi.advanceTimersByTime(9000);

    expect(document.getElementById('gcp-warning')).toBeNull();
    stop();
  });
});
