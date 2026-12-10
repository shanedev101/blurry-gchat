import type { GCPSettings, PrivacyMode } from '../types';

const NEXT_MODE: Record<PrivacyMode, PrivacyMode> = { off: 'blur', blur: 'hide', hide: 'off' };

/** True for the shortcut that opens the quick switcher (Ctrl or Cmd, Shift, K). */
export function isSwitcherKey(event: KeyboardEvent): boolean {
  const mod = event.metaKey || event.ctrlKey;
  if (!mod || !event.shiftKey || event.altKey || event.key.toLowerCase() !== 'k') return false;
  event.preventDefault();
  event.stopPropagation();
  return !event.repeat;
}

/**
 * Settings after a shortcut, or null when the key is not ours.
 * In: Ctrl+Shift+P (or Cmd). Out: panic flipped. Ctrl+Shift+L cycles the names mode.
 */

export function applyHotkey(event: KeyboardEvent, settings: GCPSettings): GCPSettings | null {
  if ((!event.metaKey && !event.ctrlKey) || !event.shiftKey || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key !== 'p' && key !== 'l') return null;

  // Stops the browser or Google Chat from also acting on the shortcut.
  event.preventDefault();
  event.stopPropagation();
  if (event.repeat) return null;

  if (key === 'p') return { ...settings, panic: !settings.panic };
  return { ...settings, namesMode: NEXT_MODE[settings.namesMode] ?? 'blur' };
}
