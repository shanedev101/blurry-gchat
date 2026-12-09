/**
 * Service worker. Opens the side panel from the toolbar icon, shows how many
 * reminders are due on that icon, and tells the page when Chrome reports that an
 * extension is capturing the tab.
 *
 * tabCapture only fires for capture started through Chrome's extension API. It does
 * not see Meet or Zoom sharing, which is why the panel has a meeting mode.
 */

import { dueCount } from './features/triage';
import { migrateThreads, STORAGE_KEYS } from './core/storage';

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

chrome.tabCapture.onStatusChanged.addListener((info) => {
  if (!info.tabId) return;
  chrome.tabs
    .sendMessage(info.tabId, { type: 'GCP_SCREEN_SHARE', active: info.status === 'active' })
    .catch(() => {
      // The tab may not have the content script yet.
    });
});

// --- REMINDERS ---

function refreshBadge(): void {
  chrome.storage.local.get(STORAGE_KEYS.threads, (result) => {
    const count = dueCount(migrateThreads(result[STORAGE_KEYS.threads]), Date.now());
    chrome.action.setBadgeBackgroundColor({ color: '#2e4256' });
    chrome.action.setBadgeTextColor?.({ color: '#f1f3f5' });
    void chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
  });
}

chrome.alarms.create('gcp-reminders', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(refreshBadge);
chrome.runtime.onStartup.addListener(refreshBadge);
chrome.runtime.onInstalled.addListener(refreshBadge);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && STORAGE_KEYS.threads in changes) refreshBadge();
});
refreshBadge();
