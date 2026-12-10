/**
 * The in-page side of the reminder alarm. It stays on screen until the user opens the
 * conversation, snoozes it or turns it off.
 */

import { getSettings, setSettings } from '../core/storage';
import type { RemindAction } from '../features/remindNotice';
import { t } from '../i18n';
import { focusThread } from './inject';

const ALARM_ID = 'gcp-alarm';

function open(threadId: string | null): void {
  // One conversation opens it; several turn on the Come back filter.
  if (threadId) focusThread(threadId);
  else void getSettings().then((s) => setSettings({ ...s, focus: 'due' }));
}

function showAlarm(text: string, threadId: string | null): void {
  document.getElementById(ALARM_ID)?.remove();
  const box = document.createElement('div');
  box.id = ALARM_ID;
  box.setAttribute('role', 'alert');
  const label = document.createElement('span');
  label.textContent = text;
  box.appendChild(label);

  const add = (action: RemindAction, caption: string): void => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = action;
    button.textContent = caption;
    button.addEventListener('click', () => {
      box.remove();
      if (action === 'open') open(threadId);
      void chrome.runtime.sendMessage({ type: 'GCP_REMIND_ACTION', action });
    });
    box.appendChild(button);
  };
  add('open', t(threadId ? 'notify.open' : 'notify.show'));
  add('snooze', t('notify.snooze'));
  add('stop', t('notify.stop'));
  document.body.appendChild(box);
}

export function initRemindToast(): void {
  chrome.runtime?.onMessage?.addListener((message: unknown) => {
    const msg = message as { type?: string; text?: string; threadId?: string | null };
    if (msg?.type === 'GCP_REMIND_DUE' && msg.text) showAlarm(msg.text, msg.threadId ?? null);
    if (msg?.type === 'GCP_REMIND_CLEAR') document.getElementById(ALARM_ID)?.remove();
  });
}
