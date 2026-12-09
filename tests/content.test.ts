import { describe, it, expect, vi } from 'vitest';
import { STORAGE_KEYS, getSettings, setSettings, DEFAULT_SETTINGS } from '../src/core/storage';

describe('content script', () => {
  it('covers while sharing and never saves the temporary values', async () => {
    const listeners: ((msg: unknown) => void)[] = [];
    chrome.runtime.onMessage.addListener = (fn) => void listeners.push(fn as never);
    await setSettings({ ...DEFAULT_SETTINGS, autoShareProtect: true });

    await import('../src/content');
    await vi.waitFor(() =>
      expect(document.documentElement.hasAttribute('data-gcp-ready')).toBe(true)
    );

    listeners.forEach((fn) => fn({ type: 'GCP_SCREEN_SHARE', active: true }));
    expect(document.body.classList.contains('gcp-chat-blur')).toBe(true);

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, shiftKey: true })
    );
    const stored = await getSettings();
    expect(stored.panic).toBe(true);
    expect(stored.chatMode).toBe('off');
    expect(STORAGE_KEYS.settings).toBe('gcp-settings');

    listeners.forEach((fn) => fn({ type: 'GCP_SCREEN_SHARE', active: false }));
    expect(document.body.classList.contains('gcp-chat-blur')).toBe(false);
  });
});
