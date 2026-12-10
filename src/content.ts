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
import { updateHeader } from './content/header';
import { applyHotkey, isSwitcherKey } from './content/hotkeys';
import {
  getThreadCache,
  initInject,
  onThreadsChange,
  syncThreads,
  threadsLoaded,
} from './content/inject';
import { initRemindToast } from './content/remindToast';
import { startResync } from './content/resync';
import { staleFocus } from './features/triage';
import { updateRows } from './content/rows';
import { toggleSwitcher } from './content/switcher';
import { LANG_KEY, loadLang } from './i18n';
import { startTagger } from './content/tagger';
import type { GCPSettings } from './types';

let settings: GCPSettings = migrateSettings(undefined);
let away = false;
let started = false;

const shown = (): GCPSettings => effectiveSettings(settings, { away });

function refresh(): void {
  if (!started) return;
  // A filter that can match nothing would hide every row, so it is dropped.
  if (
    threadsLoaded() &&
    settings.focus &&
    staleFocus(settings.focus, getThreadCache(), Date.now())
  ) {
    settings = { ...settings, focus: '' };
    lastLocalChange = Date.now();
    void setSettings(settings);
  }
  applySettings(shown());
  updateRows(getThreadCache(), settings);
  updateHeader(shown(), getThreadCache());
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
  startTagger(() => {
    updateRows(getThreadCache(), settings);
    updateHeader(shown(), getThreadCache());
  });
  void initInject();
  initRemindToast();
  startCoverageWatch(shown);
  startResync(resync);
}

// Settings changed on this page a moment ago may not be in storage yet, so skip a re-read.
const LOCAL_GRACE_MS = 800;
let lastLocalChange = 0;

/** Re-reads settings and conversations, in case a change event never arrived. */
async function resync(): Promise<void> {
  await syncThreads();
  if (Date.now() - lastLocalChange < LOCAL_GRACE_MS) return;
  const next = await getSettings();
  if (JSON.stringify(next) === JSON.stringify(settings)) return;
  settings = next;
  refresh();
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

document.addEventListener(
  'keydown',
  (event) => {
    if (!started) return;
    if (isSwitcherKey(event)) return toggleSwitcher();
    const next = applyHotkey(event, settings);
    if (!next) return;
    settings = next;
    lastLocalChange = Date.now();
    refresh();
    void setSettings(next);
  },
  true
);

void start();
