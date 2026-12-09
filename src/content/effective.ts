import type { GCPSettings, PrivacyMode } from '../types';

export interface PageState {
  /** Chrome reports that this tab is being captured. */
  sharing?: boolean;
  /** The Chat window is not focused. */
  away?: boolean;
}

const atLeastBlur = (mode: PrivacyMode): PrivacyMode => (mode === 'off' ? 'blur' : mode);

/**
 * Settings to show on the page. Meeting mode, capture and leaving the window
 * cover everything; the stored settings are never changed.
 * In: namesMode 'off', meeting true. Out: namesMode 'blur', hoverReveal false.
 */
export function effectiveSettings(settings: GCPSettings, state: PageState = {}): GCPSettings {
  const coverAll =
    settings.meeting ||
    (Boolean(state.sharing) && settings.autoShareProtect) ||
    (Boolean(state.away) && settings.coverOnLeave);
  if (!coverAll) return settings;
  return {
    ...settings,
    namesMode: atLeastBlur(settings.namesMode),
    previewMode: atLeastBlur(settings.previewMode),
    avatarsMode: atLeastBlur(settings.avatarsMode),
    chatNamesMode: atLeastBlur(settings.chatNamesMode),
    chatMode: atLeastBlur(settings.chatMode),
    chatAvatarsMode: atLeastBlur(settings.chatAvatarsMode),
    hoverReveal: false,
  };
}
