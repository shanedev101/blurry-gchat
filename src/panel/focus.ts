/**
 * List filter chips and the clean-up button in the Conversations section.
 * A chip with nothing to show looks off and explains why when pressed, instead of emptying the list.
 */

import { STORAGE_KEYS, getSettings, getThreads, onKeyChanged, setSettings } from '../core/storage';
import { clearDone } from '../features/threads';
import { focusCounts, staleFocus, tagsInUse } from '../features/triage';
import { t, type Key } from '../i18n';
import { tagColor } from '../core/tagColor';
import type { ThreadStore } from '../types';

const FIXED = ['', 'pinned', 'due', 'open'] as const;

export const labelOf = (focus: string): string =>
  focus === ''
    ? t('focus.all')
    : focus.startsWith('tag:')
      ? focus.slice(4)
      : t(`focus.${focus}` as 'focus.all');

/**
 * How many conversations a filter can show, or null when it cannot be known.
 * In: 'pinned' with two pinned. Out: 2. In: '' (All) with five saved. Out: 5.
 */
function countOf(focus: string, store: ThreadStore, now: number): number | null {
  const counts = focusCounts(store, now);
  if (focus === '') return Object.keys(store).length;
  if (focus === 'pinned') return counts.pinned;
  if (focus === 'due') return counts.due;
  if (focus.startsWith('tag:')) {
    const tag = focus.slice(4);
    return Object.values(store).filter((meta) => meta.tags.includes(tag)).length;
  }
  // "Open" also covers rows that were never saved, so there is no honest number.
  return null;
}

const EMPTY_HINT: Record<string, Key> = {
  pinned: 'focus.emptyPinned',
  due: 'focus.emptyDue',
  open: 'focus.emptyOpen',
};

function buildChip(focus: string, count: number | null): HTMLButtonElement {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'chip';
  chip.dataset.focus = focus;
  if (focus.startsWith('tag:')) {
    const dot = document.createElement('span');
    dot.className = 'chip-dot';
    dot.style.background = tagColor(focus.slice(4)).bg;
    chip.appendChild(dot);
  }
  const label = document.createElement('span');
  label.className = 'chip-label';
  label.textContent = labelOf(focus);
  chip.appendChild(label);
  if (count !== null) {
    const badge = document.createElement('span');
    badge.className = 'chip-count';
    badge.textContent = String(count);
    chip.appendChild(badge);
  }
  return chip;
}

export function initFocus(root: ParentNode = document): void {
  const box = root.querySelector<HTMLElement>('#focus-chips');
  const tagBox = root.querySelector<HTMLElement>('#focus-tags') ?? box;
  const clear = root.querySelector<HTMLButtonElement>('#clear-done');
  const hint = root.querySelector<HTMLElement>('#focus-hint');
  const active = root.querySelector<HTMLElement>('#focus-active');
  const activeText = root.querySelector<HTMLElement>('#focus-active-text');
  if (!box || !tagBox) return;

  const choose = async (focus: string): Promise<void> => {
    if (hint) hint.textContent = '';
    await setSettings({ ...(await getSettings()), focus });
  };

  const render = async (): Promise<void> => {
    const [settings, threads] = await Promise.all([getSettings(), getThreads()]);
    const now = Date.now();
    // A filter that no longer matches anything would hide every row, so drop it.
    if (staleFocus(settings.focus, threads, now)) {
      await setSettings({ ...settings, focus: '' });
      return;
    }
    const nothingDone = focusCounts(threads, now).done === 0;
    const options = [...FIXED, ...tagsInUse(threads).map((tag) => `tag:${tag}`)];
    box.textContent = '';
    tagBox.textContent = '';
    for (const focus of options) {
      const count = countOf(focus, threads, now);
      const selected = settings.focus === focus;
      const empty = focus === 'open' ? nothingDone : focus !== '' && count === 0;
      const unavailable = empty && !selected;
      const chip = buildChip(focus, count);
      if (unavailable) {
        chip.classList.add('chip-off');
        chip.setAttribute('aria-disabled', 'true');
      }
      if (focus === 'due' && count) chip.classList.add('chip-alert');
      chip.setAttribute('aria-pressed', String(selected));
      const why = unavailable ? EMPTY_HINT[focus] : undefined;
      if (why) chip.title = t(why);
      chip.addEventListener('click', () => {
        if (unavailable) {
          if (hint) hint.textContent = why ? t(why) : '';
          return;
        }
        // Pressing the current filter again turns it off.
        void choose(selected ? '' : focus);
      });
      (focus.startsWith('tag:') ? tagBox : box).appendChild(chip);
    }
    if (active) active.hidden = !settings.focus;
    if (activeText) {
      activeText.textContent = settings.focus
        ? t('focus.active', { name: labelOf(settings.focus) })
        : '';
    }
    if (clear) {
      const done = focusCounts(threads, now).done;
      clear.hidden = done === 0;
      clear.textContent = t('focus.clearDone', { count: String(done) });
    }
  };

  root.querySelector('#focus-reset')?.addEventListener('click', () => void choose(''));
  clear?.addEventListener('click', () => void clearDone());
  void render();
  onKeyChanged(STORAGE_KEYS.settings, () => void render());
  onKeyChanged(STORAGE_KEYS.threads, () => void render());
}
