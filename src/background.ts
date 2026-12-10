/**
 * Service worker. Opens the side panel from the toolbar icon, shows how many reminders are
 * due on that icon, and rings each one like an alarm: a system notification and a box in
 * Chat that come back until the user opens, snoozes or turns it off. Also covers Chat while
 * the user presents in Google Meet.
 */

import {
  SNOOZE_MS,
  noticeText,
  ringStep,
  silence,
  type RemindAction,
  type Rings,
} from './features/remindNotice';
import { resetSharing, setSharing } from './features/autoCover';
import { setRemind } from './features/threads';
import { dueCount } from './features/triage';
import { getSettings, getThreads, STORAGE_KEYS } from './core/storage';
import { loadLang, t } from './i18n';

const RINGS_KEY = 'gcp-rings';
const NOTICE_ID = 'gcp-remind';
const CHAT_URL = 'https://chat.google.com/*';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

// --- REMINDERS ---

async function getRings(): Promise<Rings> {
  const stored = await chrome.storage.local.get(RINGS_KEY);
  return (stored[RINGS_KEY] ?? {}) as Rings;
}

async function tellChatTabs(message: object): Promise<void> {
  for (const tab of await chrome.tabs.query({ url: CHAT_URL })) {
    if (tab.id != null) chrome.tabs.sendMessage(tab.id, message).catch(() => {});
  }
}

async function clearAlarm(): Promise<void> {
  await chrome.notifications.clear(NOTICE_ID);
  await tellChatTabs({ type: 'GCP_REMIND_CLEAR' });
}

async function checkReminders(): Promise<void> {
  const threads = await getThreads();
  const count = dueCount(threads, Date.now());
  chrome.action.setBadgeBackgroundColor({ color: '#2e4256' });
  chrome.action.setBadgeTextColor?.({ color: '#f1f3f5' });
  void chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });

  const before = await getRings();
  const { ringing, active, rings } = ringStep(threads, before, Date.now());
  await chrome.storage.local.set({ [RINGS_KEY]: rings });
  if (active.length === 0) {
    // The reminder was handled elsewhere (marked done, removed), so stop showing it.
    if (Object.values(before).some((ring) => !ring.off)) await clearAlarm();
    return;
  }
  if (!ringing) return;

  await loadLang();
  const text = noticeText(active, await getSettings());
  // Cleared first, so a repeat pops up again instead of updating silently.
  await chrome.notifications.clear(NOTICE_ID);
  chrome.notifications.create(NOTICE_ID, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: 'Hushpane',
    message: text,
    priority: 2,
    requireInteraction: true,
    buttons: [{ title: t('notify.snooze') }, { title: t('notify.stop') }],
  });
  const threadId = active.length === 1 ? active[0].threadId : null;
  await tellChatTabs({ type: 'GCP_REMIND_DUE', text, threadId });
}

// One job at a time, so the alarm, a storage change and a button cannot overlap.
let queue = Promise.resolve();
function enqueue(job: () => Promise<void>): void {
  queue = queue.then(job).catch(() => {});
}
const scheduleCheck = (): void => enqueue(checkReminders);

/** Snooze moves every ringing reminder 10 minutes on; open and stop just turn it off. */
async function answer(action: RemindAction): Promise<void> {
  const rings = await getRings();
  if (action === 'snooze') {
    const at = Date.now() + SNOOZE_MS;
    for (const [id, ring] of Object.entries(rings)) {
      if (!ring.off) await setRemind(id, at);
    }
  }
  await chrome.storage.local.set({ [RINGS_KEY]: silence(rings) });
  await clearAlarm();
}

/** Brings a Chat tab forward (or opens one) and asks it to show the conversation. */
async function openChat(): Promise<void> {
  const active = Object.entries(await getRings()).filter(([, ring]) => !ring.off);
  const [tab] = await chrome.tabs.query({ url: CHAT_URL });
  if (tab?.id == null) {
    await chrome.tabs.create({ url: 'https://chat.google.com/' });
    return;
  }
  await chrome.tabs.update(tab.id, { active: true });
  await chrome.windows.update(tab.windowId, { focused: true });
  if (active.length === 1) {
    const message = { type: 'GCP_FOCUS_THREAD', threadId: active[0][0] };
    chrome.tabs.sendMessage(tab.id, message).catch(() => {});
  }
}

chrome.notifications.onClicked.addListener((id) => {
  if (id !== NOTICE_ID) return;
  enqueue(async () => {
    await openChat();
    await answer('open');
  });
});
chrome.notifications.onButtonClicked.addListener((id, button) => {
  if (id === NOTICE_ID) enqueue(() => answer(button === 0 ? 'snooze' : 'stop'));
});
chrome.notifications.onClosed.addListener((id, byUser) => {
  if (id === NOTICE_ID && byUser) enqueue(() => answer('stop'));
});
interface Incoming {
  type?: string;
  action?: RemindAction;
  sharing?: boolean;
}
chrome.runtime.onMessage.addListener((message: Incoming, sender) => {
  const { type, action, sharing } = message ?? {};
  if (type === 'GCP_REMIND_ACTION' && action) enqueue(() => answer(action));
  const tabId = sender.tab?.id;
  if (type === 'GCP_SHARING' && tabId != null) enqueue(() => setSharing(tabId, Boolean(sharing)));
});

// --- COVERING WHILE PRESENTING ---

chrome.tabs.onRemoved.addListener((tabId) => enqueue(() => setSharing(tabId, false)));
chrome.runtime.onStartup.addListener(() => enqueue(resetSharing));

chrome.alarms.create('gcp-reminders', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(scheduleCheck);
chrome.runtime.onStartup.addListener(scheduleCheck);
chrome.runtime.onInstalled.addListener(scheduleCheck);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && STORAGE_KEYS.threads in changes) scheduleCheck();
});
scheduleCheck();
