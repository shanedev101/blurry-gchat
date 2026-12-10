/**
 * The open conversation's name: the title above the messages and the browser tab title.
 * With an alias both show the alias; with a cover on, the tab shows only Chat.
 */

import type { GCPSettings, ThreadStore } from '../types';

const SUFFIX = ' - Chat';
const HEADING = 'bdi, h1, h2, [role="heading"]';
const SKIP = '[role="listitem"], [data-is-message], nav';

interface ParsedTitle {
  prefix: string;
  name: string;
  suffix: string;
}

/** In: '(2) Test 2 - Chat'. Out: { prefix: '(2) ', name: 'Test 2', suffix: ' - Chat' }. */
export function parseTitle(title: string): ParsedTitle | null {
  if (!title.endsWith(SUFFIX)) return null;
  const body = title.slice(0, -SUFFIX.length);
  const prefix = /^\(\d+\+?\)\s/.exec(body)?.[0] ?? '';
  const name = body.slice(prefix.length).trim();
  return name ? { prefix, name, suffix: SUFFIX } : null;
}

/**
 * The tab title to show. In: '(2) Test 2 - Chat', alias 'Client A'. Out: '(2) Client A - Chat'.
 * In: same title, no alias, cover true. Out: '(2) Chat'. A title with no name is unchanged.
 */
export function coverTitle(title: string, alias: string | undefined, cover: boolean): string {
  const parsed = parseTitle(title);
  if (!parsed) return title;
  if (alias) return `${parsed.prefix}${alias}${parsed.suffix}`;
  return cover ? `${parsed.prefix}Chat` : title;
}

/** The id Hushpane stores for the conversation in the address. In: /app/chat/AAQA1 Out: 'space/AAQA1'. */
export function currentThreadId(doc: Document = document, path = location.pathname): string | null {
  const id = /\/app\/chat\/([^/?#]+)/.exec(path)?.[1];
  if (!id) return null;
  for (const el of doc.querySelectorAll<HTMLElement>('[data-group-id]')) {
    if (el.dataset.groupId?.endsWith(`/${id}`)) return el.dataset.groupId;
  }
  return `space/${id}`;
}

/** The element that shows the name above the messages, found by its text. */
function findHeading(name: string, doc: Document): HTMLElement | null {
  for (const el of doc.body.querySelectorAll<HTMLElement>(HEADING)) {
    if (el.children.length === 0 && el.textContent?.trim() === name && !el.closest(SKIP)) return el;
  }
  return null;
}

const SPLIT_HEADER = 'header[aria-label]:not([role="banner"])';

/**
 * The open conversation in Home split view, where the address and tab title carry no name.
 * In: a pane header labelled 'Test 2'. Out: { name: 'Test 2', heading: that title span, id }.
 * The id is null when two different rows share the name, so no alias is guessed.
 */
function splitPane(
  doc: Document
): { name: string; heading: HTMLElement | null; id: string | null } | null {
  const header = doc.querySelector<HTMLElement>(SPLIT_HEADER);
  const name = header?.getAttribute('aria-label')?.trim();
  if (!header || !name) return null;
  let heading: HTMLElement | null = null;
  for (const el of header.querySelectorAll<HTMLElement>('span, bdi, h1, h2')) {
    if (el.children.length === 0 && el.textContent?.trim() === name) heading = el;
  }
  const ids = new Set<string>();
  doc.querySelectorAll<HTMLElement>('[data-gcp-el="name"]').forEach((el) => {
    const id = el.closest<HTMLElement>('[data-group-id]')?.dataset.groupId;
    if (id && el.textContent?.trim() === name) ids.add(id);
  });
  return { name, heading, id: ids.size === 1 ? [...ids][0] : null };
}

// --- state kept between calls ---

let realTitle = '';
let written = '';
let wanted: { alias?: string; cover: boolean } = { cover: false };
let tagged: HTMLElement | null = null;
let watched: Element | null = null;

function syncTitle(): void {
  if (document.title !== written) realTitle = document.title;
  const next = coverTitle(realTitle, wanted.alias, wanted.cover);
  written = next;
  if (document.title !== next) document.title = next;
}

function watchTitle(): void {
  const el = document.querySelector('title');
  if (!el || el === watched) return;
  watched = el;
  new MutationObserver(() => {
    if (chrome.runtime?.id) syncTitle();
  }).observe(el, { childList: true, characterData: true, subtree: true });
}

function untag(el: HTMLElement): void {
  el.removeAttribute('data-gcp-alias');
  el.style.removeProperty('--gcp-fs');
  el.style.removeProperty('--gcp-color');
  if (el.dataset.gcpEl === 'chat-title') delete el.dataset.gcpEl;
}

/**
 * Applies alias and cover to the heading and the tab title. Safe to call often.
 * In: settings with chatNamesMode 'blur', no alias. Out: heading blurred, tab title 'Chat'.
 */
export function updateHeader(settings: GCPSettings, threads: ThreadStore): void {
  watchTitle();
  syncTitle();
  const titleName = parseTitle(realTitle)?.name;
  const split = titleName ? null : splitPane(document);
  const id = split ? split.id : currentThreadId();
  const alias = settings.enabled && id ? threads[id]?.alias : undefined;
  wanted = { alias, cover: settings.enabled && settings.chatNamesMode !== 'off' };
  syncTitle();

  const name = titleName ?? split?.name;
  const heading = split ? split.heading : name ? findHeading(name, document) : null;
  if (tagged && tagged !== heading) untag(tagged);
  tagged = heading;
  if (!heading) return;

  if (alias) {
    // The size is read once, before the real text is hidden by the alias rule.
    if (!heading.hasAttribute('data-gcp-alias')) {
      const style = getComputedStyle(heading);
      heading.style.setProperty('--gcp-fs', style.fontSize);
      heading.style.setProperty('--gcp-color', style.color);
    }
    heading.setAttribute('data-gcp-alias', alias);
    if (heading.dataset.gcpEl === 'chat-title') delete heading.dataset.gcpEl;
  } else {
    heading.removeAttribute('data-gcp-alias');
    heading.dataset.gcpEl = 'chat-title';
  }
}
