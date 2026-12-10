import { describe, it, expect, beforeEach } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/storage';
import { coverTitle, currentThreadId, parseTitle, updateHeader } from './header';
import type { ThreadMeta } from '../types';

const meta = (alias?: string): ThreadMeta => ({
  threadId: 'space/AAQA1',
  alias,
  pinned: false,
  following: false,
  tags: [],
  updatedAt: 0,
});

describe('parseTitle', () => {
  it('reads the name and the unread count', () => {
    expect(parseTitle('(2) Test 2 - Chat')).toEqual({
      prefix: '(2) ',
      name: 'Test 2',
      suffix: ' - Chat',
    });
  });

  it('keeps a dash inside the name', () => {
    expect(parseTitle('Q1 - plan - Chat')?.name).toBe('Q1 - plan');
  });

  it('returns null for Home and for a title with no name', () => {
    expect(parseTitle('Chat')).toBeNull();
    expect(parseTitle(' - Chat')).toBeNull();
    expect(parseTitle('Gmail')).toBeNull();
  });
});

describe('coverTitle', () => {
  it('shows the alias and keeps the unread count', () => {
    expect(coverTitle('(2) Test 2 - Chat', 'Client A', false)).toBe('(2) Client A - Chat');
  });

  it('shows only Chat when a cover is on and there is no alias', () => {
    expect(coverTitle('(2) Test 2 - Chat', undefined, true)).toBe('(2) Chat');
    expect(coverTitle('Test 2 - Chat', undefined, true)).toBe('Chat');
  });

  it('changes nothing with no cover and no alias, or when there is no name', () => {
    expect(coverTitle('Test 2 - Chat', undefined, false)).toBe('Test 2 - Chat');
    expect(coverTitle('Chat', 'Client A', true)).toBe('Chat');
  });
});

describe('currentThreadId', () => {
  beforeEach(() => (document.body.innerHTML = ''));

  it('uses the group id of a row for the address', () => {
    document.body.innerHTML = '<span data-group-id="dm/AAQA1"></span>';
    expect(currentThreadId(document, '/app/chat/AAQA1')).toBe('dm/AAQA1');
  });

  it('falls back to a space id and ignores other pages', () => {
    expect(currentThreadId(document, '/app/chat/AAQA1')).toBe('space/AAQA1');
    expect(currentThreadId(document, '/app/home')).toBeNull();
  });
});

describe('updateHeader', () => {
  beforeEach(() => {
    document.body.innerHTML = `<main><div><bdi id="h">Test 2</bdi></div></main>
      <span role="listitem"><bdi id="row">Test 2</bdi></span>`;
    document.title = 'Test 2 - Chat';
    window.history.pushState({}, '', '/app/chat/AAQA1');
  });

  it('covers the heading and the tab title, but not the sidebar row', () => {
    updateHeader({ ...DEFAULT_SETTINGS, chatNamesMode: 'blur' }, {});

    expect(document.getElementById('h')?.dataset.gcpEl).toBe('chat-title');
    expect(document.getElementById('row')?.dataset.gcpEl).toBeUndefined();
    expect(document.title).toBe('Chat');
  });

  it('shows the alias in both places and takes it away again', () => {
    updateHeader(DEFAULT_SETTINGS, { 'space/AAQA1': meta('Client A') });
    const heading = document.getElementById('h') as HTMLElement;

    expect(heading.getAttribute('data-gcp-alias')).toBe('Client A');
    expect(document.title).toBe('Client A - Chat');

    updateHeader(DEFAULT_SETTINGS, {});
    expect(heading.hasAttribute('data-gcp-alias')).toBe(false);
    expect(document.title).toBe('Test 2 - Chat');
  });

  it('puts the real title back when the cover is turned off', () => {
    updateHeader({ ...DEFAULT_SETTINGS, chatNamesMode: 'hide' }, {});
    updateHeader({ ...DEFAULT_SETTINGS, chatNamesMode: 'off' }, {});

    expect(document.title).toBe('Test 2 - Chat');
  });

  it('does nothing to the page when the extension is off', () => {
    updateHeader({ ...DEFAULT_SETTINGS, enabled: false, chatNamesMode: 'blur' }, {});

    expect(document.title).toBe('Test 2 - Chat');
  });
});

describe('updateHeader in Home split view', () => {
  const row = (id: string, name: string): string =>
    `<span data-group-id="${id}"><span data-gcp-el="name">${name}</span></span>`;

  beforeEach(() => {
    document.body.innerHTML = `<header role="banner"></header>
      <header aria-label="Test 2"><button><span id="h">Test 2</span></button></header>
      ${row('space/AAQA1', 'Test 2')}${row('space/AAQA2', 'Other')}`;
    document.title = 'Chat';
    window.history.pushState({}, '', '/app/home');
  });

  it('covers the pane heading even though the tab title has no name', () => {
    updateHeader({ ...DEFAULT_SETTINGS, chatNamesMode: 'blur' }, {});

    expect(document.getElementById('h')?.dataset.gcpEl).toBe('chat-title');
    expect(document.title).toBe('Chat');
  });

  it('shows the alias of the open row in the pane heading', () => {
    updateHeader(DEFAULT_SETTINGS, { 'space/AAQA1': meta('Client A') });

    expect(document.getElementById('h')?.getAttribute('data-gcp-alias')).toBe('Client A');
  });

  it('guesses no alias when two rows share the name', () => {
    document.body.insertAdjacentHTML('beforeend', row('space/AAQA3', 'Test 2'));
    updateHeader(DEFAULT_SETTINGS, { 'space/AAQA1': meta('Client A') });

    expect(document.getElementById('h')?.hasAttribute('data-gcp-alias')).toBe(false);
  });
});
