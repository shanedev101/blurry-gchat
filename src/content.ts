/**
 * Content script entry. Runs at document_start, so the body may not exist yet;
 * styles.css keeps the page covered until the settings are applied.
 */

import {
  STORAGE_KEYS,
  getSettings,
  migrateSettings,
  onKeyChanged,
  setSettings,
} from './core/storage';
import { applySettings } from './content/apply';
import { startCoverageWatch } from './content/coverage';
import { effectiveSettings } from './content/effective';
import { applyHotkey, isSwitcherKey } from './content/hotkeys';
import { getThreadCache, initInject, onThreadsChange } from './content/inject';
import { updateRows } from './content/rows';
import { toggleSwitcher } from './content/switcher';
import { LANG_KEY, loadLang } from './i18n';
import { startTagger } from './content/tagger';
import type { GCPSettings } from './types';

let settings: GCPSettings = migrateSettings(undefined);
let sharing = false;
let away = false;
let started = false;

const shown = (): GCPSettings => effectiveSettings(settings, { sharing, away });

function refresh(): void {
  if (!started) return;
  applySettings(shown());
  updateRows(getThreadCache(), settings);
}

function whenBody(): Promise<void> {
  if (document.body) return Promise.resolve();
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      observer.disconnect();
      resolve();
    });
    observer.observe(document.documentElement, { childList: true });
  });
}

async function start(): Promise<void> {
  const [stored] = await Promise.all([getSettings(), whenBody(), loadLang()]);
  settings = stored;
  started = true;
  refresh();
  onThreadsChange(refresh);
  startTagger(() => updateRows(getThreadCache(), settings));
  void initInject();
  startCoverageWatch(shown);
}

onKeyChanged(STORAGE_KEYS.settings, (value) => {
  settings = migrateSettings(value);
  refresh();
});

onKeyChanged(LANG_KEY, () => void loadLang().then(refresh));

// A click into a frame inside the page also blurs the window, so ask the document.
function checkFocus(): void {
  setTimeout(() => {
    const next = !document.hasFocus();
    if (next === away) return;
    away = next;
    if (settings.coverOnLeave) refresh();
  }, 0);
}
window.addEventListener('blur', checkFocus);
window.addEventListener('focus', checkFocus);

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type !== 'GCP_SCREEN_SHARE') return;
  sharing = Boolean(msg.active);
  refresh();
});

document.addEventListener(
  'keydown',
  (event) => {
    if (!started) return;
    if (isSwitcherKey(event)) return toggleSwitcher();
    const next = applyHotkey(event, settings);
    if (!next) return;
    settings = next;
    refresh();
    void setSettings(next);
  },
  true
);

void start();
