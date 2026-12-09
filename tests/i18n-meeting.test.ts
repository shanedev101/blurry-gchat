import { describe, it, expect, vi } from 'vitest';
import { effectiveSettings } from '../src/content/effective';
import { DEFAULT_SETTINGS, getSettings, migrateSettings, setSettings } from '../src/core/storage';
import { en } from '../src/i18n/en';
import { vi as vietnamese } from '../src/i18n/vi';
import { loadLang, resolveLang, saveLang, t, translateDom } from '../src/i18n';
import { initMeeting } from '../src/panel/meeting';

describe('languages', () => {
  it('keeps the same placeholders in both languages', () => {
    const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(slots(vietnamese[key]), key).toEqual(slots(en[key]));
    }
  });

  it('prefers the saved choice over the browser language', async () => {
    expect(resolveLang(undefined, 'vi-VN')).toBe('vi');
    expect(resolveLang(undefined, 'fr-FR')).toBe('en');
    expect(resolveLang('en', 'vi-VN')).toBe('en');

    await saveLang('vi');
    expect(await loadLang()).toBe('vi');
    document.body.innerHTML = '<input data-i18n-placeholder="threads.search" />';
    translateDom();
    expect(document.querySelector('input')?.placeholder).toBe('Tìm theo tên hoặc #thẻ');

    await saveLang('en');
    expect(t('threads.removeTag', { tag: 'work' })).toBe('Remove tag work');
  });
});

describe('meeting mode and leaving the window', () => {
  it('covers everything and turns hover reveal off', () => {
    const shown = effectiveSettings({ ...DEFAULT_SETTINGS, meeting: true });

    expect(shown.chatMode).toBe('blur');
    expect(shown.hoverReveal).toBe(false);
  });

  it('covers on leaving only when chosen', () => {
    expect(effectiveSettings(DEFAULT_SETTINGS, { away: true })).toBe(DEFAULT_SETTINGS);
    const chosen = { ...DEFAULT_SETTINGS, coverOnLeave: true };
    expect(effectiveSettings(chosen, { away: true }).chatMode).toBe('blur');
  });

  it('the button turns Shroudly on when it was off', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, enabled: false });
    document.body.innerHTML = '<button id="meeting-toggle"></button><p id="meeting-note"></p>';
    initMeeting();

    document.getElementById('meeting-toggle')?.click();

    await vi.waitFor(async () =>
      expect(await getSettings()).toMatchObject({ meeting: true, enabled: true })
    );
  });

  it('ignores damaged values instead of switching the cover off', () => {
    const settings = migrateSettings({ namesMode: 'nonsense', blurIntensity: '9', panic: true });

    expect(settings.namesMode).toBe('blur');
    expect(settings.blurIntensity).toBe(3);
    expect(settings.panic).toBe(true);
  });
});
