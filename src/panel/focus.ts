/** List filter chips and the clean-up button in the Conversations section. */

import { STORAGE_KEYS, getSettings, getThreads, onKeyChanged, setSettings } from '../core/storage';
import { clearDone } from '../features/threads';
import { tagsInUse } from '../features/triage';
import { t } from '../i18n';

const FIXED = ['', 'pinned', 'due', 'open'] as const;

const labelOf = (focus: string): string =>
  focus === ''
    ? t('focus.all')
    : focus.startsWith('tag:')
      ? focus.slice(4)
      : t(`focus.${focus}` as 'focus.all');

export function initFocus(root: ParentNode = document): void {
  const box = root.querySelector<HTMLElement>('#focus-chips');
  const clear = root.querySelector<HTMLButtonElement>('#clear-done');
  if (!box) return;

  const render = async (): Promise<void> => {
    const [settings, threads] = await Promise.all([getSettings(), getThreads()]);
    const options = [...FIXED, ...tagsInUse(threads).map((tag) => `tag:${tag}`)];
    box.textContent = '';
    for (const focus of options) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = labelOf(focus);
      chip.setAttribute('aria-pressed', String(settings.focus === focus));
      chip.addEventListener('click', async () => {
        await setSettings({ ...(await getSettings()), focus });
      });
      box.appendChild(chip);
    }
    if (clear) {
      const done = Object.values(threads).filter((meta) => meta.doneAt).length;
      clear.hidden = done === 0;
      clear.textContent = t('focus.clearDone', { count: String(done) });
    }
  };

  clear?.addEventListener('click', () => void clearDone());
  void render();
  onKeyChanged(STORAGE_KEYS.settings, () => void render());
  onKeyChanged(STORAGE_KEYS.threads, () => void render());
}
