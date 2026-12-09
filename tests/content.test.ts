import { describe, it, expect, vi } from 'vitest';
import { STORAGE_KEYS, getSettings, setSettings, DEFAULT_SETTINGS } from '../src/core/storage';

describe('content script', () => {
  it('covers in meeting mode and never saves the temporary values', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, meeting: true });

    await import('../src/content');
    await vi.waitFor(() =>
      expect(document.documentElement.hasAttribute('data-gcp-ready')).toBe(true)
    );
    expect(document.body.classList.contains('gcp-chat-blur')).toBe(true);

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, shiftKey: true })
    );
    const stored = await getSettings();
    expect(stored.panic).toBe(true);
    expect(stored.chatMode).toBe('off');
    expect(STORAGE_KEYS.settings).toBe('gcp-settings');

    await setSettings({ ...stored, meeting: false, panic: false });
    await vi.waitFor(() => expect(document.body.classList.contains('gcp-chat-blur')).toBe(false));
  });
});
