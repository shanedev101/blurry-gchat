import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { startResync } from './resync';

beforeEach(() => {
  document.body.innerHTML = '';
  vi.useFakeTimers();
  (globalThis as unknown as { chrome: { runtime: { id?: string } } }).chrome.runtime.id = 'abc';
});
afterEach(() => vi.useRealTimers());

describe('startResync', () => {
  it('syncs every second, on focus, and when the pointer moves', () => {
    const sync = vi.fn().mockResolvedValue(undefined);
    const stop = startResync(sync);

    vi.advanceTimersByTime(1000);
    expect(sync).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event('focus'));
    expect(sync).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(400);
    document.dispatchEvent(new Event('pointermove'));
    expect(sync).toHaveBeenCalledTimes(3);

    stop();
    vi.advanceTimersByTime(5000);
    expect(sync).toHaveBeenCalledTimes(3);
  });

  it('shows a reload notice and stops once the extension is gone', () => {
    const sync = vi.fn().mockResolvedValue(undefined);
    startResync(sync);
    (globalThis as unknown as { chrome: { runtime: { id?: string } } }).chrome.runtime.id =
      undefined;

    vi.advanceTimersByTime(1000);

    expect(sync).not.toHaveBeenCalled();
    expect(document.getElementById('gcp-warning')?.getAttribute('role')).toBe('alert');
    vi.advanceTimersByTime(5000);
    expect(document.querySelectorAll('#gcp-warning')).toHaveLength(1);
  });
});
