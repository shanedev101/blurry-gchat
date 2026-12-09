import { STORAGE_KEYS, getSettings, onKeyChanged, setSettings } from '../core/storage';
import { t } from '../i18n';

/** The one-press button that covers everything before a screen share. */
export function initMeeting(root: ParentNode = document): void {
  const button = root.querySelector<HTMLButtonElement>('#meeting-toggle');
  const note = root.querySelector<HTMLElement>('#meeting-note');
  if (!button) return;

  const reflect = (on: boolean): void => {
    button.setAttribute('aria-pressed', String(on));
    button.textContent = t(on ? 'meeting.stop' : 'meeting.start');
    if (note) note.textContent = t(on ? 'meeting.running' : 'meeting.hint');
  };
  const load = (): Promise<void> => getSettings().then((s) => reflect(s.meeting && s.enabled));

  button.addEventListener('click', async () => {
    const settings = await getSettings();
    const on = !(settings.meeting && settings.enabled);
    // Starting a meeting also turns Shroudly on, so the button never does nothing.
    await setSettings({ ...settings, meeting: on, enabled: settings.enabled || on });
    reflect(on);
  });

  void load();
  onKeyChanged(STORAGE_KEYS.settings, () => void load());
}
