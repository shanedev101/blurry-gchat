import { setRemind } from '../features/threads';
import { remindOptions } from '../features/triage';
import { t } from '../i18n';
import { stopPress } from './press';

const MENU_CLASS = 'gcp-remind';

/** Closes the menu that is open, if any. */
export function closeRemindMenu(): void {
  document.querySelector(`.${MENU_CLASS}`)?.remove();
}

/** Opens the reminder choices under a row. Choosing one saves it and closes the menu. */
export function openRemindMenu(item: HTMLElement, threadId: string, title?: string): void {
  closeRemindMenu();
  const menu = document.createElement('div');
  menu.className = MENU_CLASS;
  menu.setAttribute('role', 'menu');

  const add = (label: string, at: number | null): void => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'menuitem');
    button.textContent = label;
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeRemindMenu();
      void setRemind(threadId, at, title);
    });
    menu.appendChild(button);
  };
  for (const option of remindOptions(new Date())) {
    add(t(`remind.${option.key}` as 'remind.in1h'), option.at);
  }
  add(t('remind.clear'), null);

  menu.addEventListener('click', (event) => event.stopPropagation());
  stopPress(menu);
  item.appendChild(menu);
  // The next click anywhere else closes it.
  setTimeout(() => document.addEventListener('click', closeRemindMenu, { once: true }), 0);
}
