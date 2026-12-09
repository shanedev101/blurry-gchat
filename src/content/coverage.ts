/** Warns on the page when something that should be covered can no longer be found. */

import { modKey, t, type Key } from '../i18n';
import type { GCPSettings, PrivacyMode } from '../types';

interface Check {
  label: Key;
  mode: (s: GCPSettings) => PrivacyMode;
  /** Present when there is something to cover. */
  when: string;
  /** At least one must match, or nothing is being covered. */
  covers: string;
}

const MESSAGE = '[data-is-message="true"]';

const CHECKS: Check[] = [
  {
    label: 'what.messages',
    mode: (s) => s.chatMode,
    when: MESSAGE,
    covers: '[jsname="bgckF"], .DTp27d',
  },
  { label: 'what.senders', mode: (s) => s.chatNamesMode, when: MESSAGE, covers: '.njhDLd' },
  { label: 'what.photos', mode: (s) => s.chatAvatarsMode, when: MESSAGE, covers: '.hy2WD' },
  {
    label: 'what.list',
    mode: (s) => s.namesMode,
    when: 'span[role="listitem"], nav [role="listitem"], [role="navigation"] [role="listitem"]',
    covers: '.Vb5pDe, [data-gcp-el="name"]',
  },
];

const INTERVAL_MS = 3000;
const WARNING_ID = 'gcp-warning';

/**
 * Labels of the things that are switched on but not covered.
 * In: chatMode 'blur', a page with a message but no known text element.
 * Out: ['what.messages'].
 */
export function findUncovered(settings: GCPSettings): Key[] {
  if (!settings.enabled || settings.panic) return [];
  return CHECKS.filter(
    (c) =>
      c.mode(settings) !== 'off' &&
      document.querySelector(c.when) !== null &&
      document.querySelector(c.covers) === null
  ).map((c) => c.label);
}

function showWarning(labels: Key[], onDismiss: () => void): void {
  let el = document.getElementById(WARNING_ID);
  if (labels.length === 0) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = WARNING_ID;
    el.setAttribute('role', 'alert');
    document.body.appendChild(el);
  }
  const text = t('page.warning', {
    list: labels.map((label) => t(label)).join(', '),
    keys: `${modKey()}+Shift+P`,
  });
  if (el.textContent !== text) el.textContent = text;
  el.onclick = onDismiss;
}

/**
 * Checks every few seconds. A miss must be seen twice in a row, so a page that is
 * still loading does not raise a warning.
 */
export function startCoverageWatch(current: () => GCPSettings): () => void {
  let previous: Key[] = [];
  const dismissed = new Set<Key>();

  const timer = setInterval(() => {
    // After an update the old script is orphaned: stop quietly until the page is reloaded.
    if (!chrome.runtime?.id) return clearInterval(timer);
    const found = findUncovered(current());
    const confirmed = found.filter((label) => previous.includes(label) && !dismissed.has(label));
    previous = found;
    showWarning(confirmed, () => {
      confirmed.forEach((label) => dismissed.add(label));
      showWarning([], () => {});
    });
  }, INTERVAL_MS);

  return () => clearInterval(timer);
}
