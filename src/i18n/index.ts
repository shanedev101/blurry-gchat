/** Vietnamese and English text for the side panel and the page. */

import { en, type Key } from './en';
import { vi } from './vi';

export type { Key };
export type Lang = 'vi' | 'en';
export const LANG_KEY = 'gcp-lang';

let current: Lang = 'en';

/** The saved choice, or the browser language. In: undefined on a vi-VN browser. Out: 'vi'. */
export function resolveLang(saved: unknown, browser = navigator.language): Lang {
  if (saved === 'vi' || saved === 'en') return saved;
  return browser.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

export function loadLang(): Promise<Lang> {
  return new Promise((resolve) => {
    chrome.storage.local.get(LANG_KEY, (result) => {
      current = resolveLang(result[LANG_KEY]);
      resolve(current);
    });
  });
}

export function saveLang(lang: Lang): Promise<void> {
  current = lang;
  return new Promise((resolve) => chrome.storage.local.set({ [LANG_KEY]: lang }, () => resolve()));
}

/** In: t('threads.removeTag', { tag: 'work' }). Out: 'Remove tag work'. */
export function t(key: Key, values: Record<string, string> = {}): string {
  const text = (current === 'vi' ? vi : en)[key];
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
}

const TARGETS: [string, (el: HTMLElement, text: string) => void][] = [
  ['data-i18n', (el, text) => (el.textContent = text)],
  ['data-i18n-title', (el, text) => (el.title = text)],
  ['data-i18n-aria', (el, text) => el.setAttribute('aria-label', text)],
  ['data-i18n-placeholder', (el, text) => el.setAttribute('placeholder', text)],
];

/** Fills every element that names a key in a data-i18n attribute. */
export function translateDom(root: ParentNode = document): void {
  for (const [attribute, apply] of TARGETS) {
    root.querySelectorAll<HTMLElement>(`[${attribute}]`).forEach((el) => {
      apply(el, t(el.getAttribute(attribute) as Key));
    });
  }
}

export const modKey = (platform = navigator.platform): string =>
  /mac/i.test(platform) ? 'Cmd' : 'Ctrl';
