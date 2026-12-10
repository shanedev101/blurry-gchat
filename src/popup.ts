/** Side panel entry: sets the language, then starts each part of the panel. */

import { loadLang, modKey, saveLang, translateDom, type Lang } from './i18n';
import { initBackup } from './panel/backup';
import { initFocus } from './panel/focus';
import { initHelp } from './panel/help';
import { initLayout } from './panel/layout';
import { initMeeting } from './panel/meeting';
import { initPower } from './panel/power';
import { initPrivacy } from './panel/privacy';
import { initUnflow } from './panel/unflow';

async function start(): Promise<void> {
  const lang = await loadLang();
  document.documentElement.lang = lang;
  translateDom();
  document.querySelectorAll('[data-mod]').forEach((el) => (el.textContent = modKey()));
  document
    .querySelectorAll('[data-mod-text]')
    .forEach((el) => (el.textContent = (el.textContent ?? '').replace('{mod}', modKey())));

  const version = document.getElementById('version');
  if (version) version.textContent = `v${chrome.runtime.getManifest().version}`;

  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    button.addEventListener('click', async () => {
      await saveLang(button.dataset.lang as Lang);
      location.reload();
    });
  });

  initPower();
  initMeeting();
  void initLayout();
  initPrivacy();
  void initUnflow();
  initFocus();
  initBackup();
  initHelp();
}

void start();
