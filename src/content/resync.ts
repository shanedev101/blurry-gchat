/**
 * Keeps the page in step with the saved settings even when a change event is missed.
 * It re-reads storage when the page gets attention and every second, and tells the user to
 * reload when an update has cut this script off from the extension.
 */

import { t } from '../i18n';

const POLL_MS = 1000;
const MOVE_GAP_MS = 300;
const WARNING_ID = 'gcp-warning';

/** True while this script can still reach the extension. */
export const isConnected = (): boolean => Boolean(chrome.runtime?.id);

/** A clickable notice that the page must be reloaded after an extension update. */
function showReloadNotice(): void {
  if (!document.body || document.getElementById(WARNING_ID)) return;
  const el = document.createElement('div');
  el.id = WARNING_ID;
  el.setAttribute('role', 'alert');
  el.textContent = t('page.updated');
  el.onclick = () => location.reload();
  document.body.appendChild(el);
}

/**
 * Runs `sync` on focus, when the tab shows again, when the pointer moves over the page and
 * every second. In: a sync that reads storage. Out: a stop function.
 */
export function startResync(sync: () => Promise<void>): () => void {
  let lastRun = 0;
  const run = (): void => {
    if (!isConnected()) {
      stop();
      showReloadNotice();
      return;
    }
    lastRun = Date.now();
    void sync().catch(() => {});
  };
  const onMove = (): void => {
    if (Date.now() - lastRun > MOVE_GAP_MS) run();
  };
  const onVisible = (): void => {
    if (!document.hidden) run();
  };
  const timer = setInterval(() => !document.hidden && run(), POLL_MS);

  window.addEventListener('focus', run);
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('pointermove', onMove, { passive: true });

  function stop(): void {
    clearInterval(timer);
    window.removeEventListener('focus', run);
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('pointermove', onMove);
  }
  return stop;
}
