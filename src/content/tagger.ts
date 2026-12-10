/**
 * Marks sidebar rows with [data-gcp-el] so CSS can still cover them when Google
 * renames its classes.
 */

import { decorateItem } from './inject';

const ITEM_SELECTORS = [
  'nav [role="listitem"]',
  '[role="navigation"] [role="listitem"]',
  'span[role="listitem"]',
  '[role="treeitem"]',
  '[data-thread-id]',
  '[data-member-id]',
  '[data-room-id]',
].join(', ');

// Sender names and app tiles inside a chat are covered like names, but are not conversations.
const NOT_A_ROW =
  '[data-member-id]:not([role="listitem"]):not([role="treeitem"]):not([data-group-id])';

// Icon fonts render a word as a glyph, so their text is not a name.
const ICON_CLASS_RE = /\b(google-symbols|google-material-icons|material-icons)\b/;
const SCAN_DELAY_MS = 100;
// The real row nests its name nine levels deep, so leave room.
const MAX_DEPTH = 14;

/** True for icon glyphs, decorative nodes and our own injected elements. */
function isNonContent(el: HTMLElement): boolean {
  if (el.getAttribute('aria-hidden') === 'true') return true;
  const cls = el.getAttribute('class') || '';
  return ICON_CLASS_RE.test(cls) || /\bgcp-/.test(cls);
}

function textLeaves(el: HTMLElement, depth = 0, out: HTMLElement[] = []): HTMLElement[] {
  if (depth > MAX_DEPTH) return out;
  for (const child of Array.from(el.children) as HTMLElement[]) {
    if (child.tagName === 'IMG' || isNonContent(child)) continue;
    if (child.children.length > 0) textLeaves(child, depth + 1, out);
    else {
      const text = child.textContent?.trim() || '';
      // A short name such as An or Vy is still a name when Google wraps it in bdi.
      const isName = text.length > 2 || (child.tagName === 'BDI' && text.length > 0);
      if (isName && !/^\d+$/.test(text)) out.push(child);
    }
  }
  return out;
}

/** Safe to run again: rows are often filled or redrawn after they first appear. */
export function tagItem(item: HTMLElement): void {
  item.querySelectorAll<HTMLElement>('img[src]').forEach((img) => (img.dataset.gcpEl = 'avatar'));
  const [name, ...previews] = textLeaves(item);
  if (!name) return;
  name.dataset.gcpEl = 'name';
  previews.forEach((el) => (el.dataset.gcpEl = 'preview'));
  // Decorating writes to the DOM, so only do it for rows that lack the toolbar.
  if (!item.matches(NOT_A_ROW) && !item.querySelector(':scope > .gcp-tb')) decorateItem(item);
}

export function tagAll(): void {
  document.querySelectorAll<HTMLElement>(ITEM_SELECTORS).forEach(tagItem);
}

/**
 * Tags now and after page changes. A scan is never pushed back by later changes,
 * so a page that keeps mutating is still covered.
 */
export function startTagger(afterScan: () => void = () => {}): MutationObserver {
  let pending = false;
  const scan = (): void => {
    tagAll();
    afterScan();
  };
  scan();
  const observer = new MutationObserver(() => {
    if (!chrome.runtime?.id) return observer.disconnect();
    if (pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      scan();
    }, SCAN_DELAY_MS);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return observer;
}
