/** Turns settings into body classes, CSS variables and the short status toast. */

import type { GCPSettings, PrivacyMode } from '../types';
import { t } from '../i18n';
import { setInjectionEnabled } from './inject';

const MODE_CLASSES: [keyof GCPSettings, string][] = [
  ['namesMode', 'gcp-names'],
  ['previewMode', 'gcp-preview'],
  ['avatarsMode', 'gcp-avatars'],
  ['chatNamesMode', 'gcp-chat-names'],
  ['chatMode', 'gcp-chat'],
  ['chatAvatarsMode', 'gcp-chat-avatars'],
];

let indicatorTimer: ReturnType<typeof setTimeout> | null = null;

export function applySettings(settings: GCPSettings): void {
  const body = document.body;
  const root = document.documentElement;
  const on = settings.enabled;

  body.classList.toggle('gcp-disabled', !on);
  setInjectionEnabled(on);
  root.style.setProperty('--gcp-blur', `${settings.blurIntensity}px`);
  root.style.setProperty('--gcp-opacity', String(settings.opacity / 100));

  for (const [key, prefix] of MODE_CLASSES) {
    const mode = settings[key] as PrivacyMode;
    body.classList.toggle(`${prefix}-blur`, on && mode === 'blur');
    body.classList.toggle(`${prefix}-hide`, on && mode === 'hide');
  }

  // Hover must not reveal anything during panic.
  body.classList.toggle('gcp-hover-reveal', on && settings.hoverReveal && !settings.panic);
  body.classList.toggle('gcp-panic', on && settings.panic);

  // Lifts the cover that styles.css puts on the page until settings are applied.
  root.setAttribute('data-gcp-ready', '');
  showIndicator(settings);
}

function indicatorText(settings: GCPSettings): string {
  if (!settings.enabled) return t('page.off');
  if (settings.panic) return t('page.panic');
  if (settings.meeting) return t('page.meeting');
  const covering = MODE_CLASSES.some(([key]) => settings[key] !== 'off');
  return t(covering ? 'page.covering' : 'page.nothing');
}

function showIndicator(settings: GCPSettings): void {
  let el = document.getElementById('gcp-indicator');
  if (!el) {
    el = document.createElement('div');
    el.id = 'gcp-indicator';
    document.body.appendChild(el);
  }
  el.textContent = indicatorText(settings);
  el.className = settings.enabled && settings.panic ? 'panic show' : 'show';
  if (indicatorTimer) clearTimeout(indicatorTimer);
  indicatorTimer = setTimeout(() => el?.classList.remove('show'), 2000);
}
