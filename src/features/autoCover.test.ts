import { describe, it, expect, beforeEach } from 'vitest';
import { DEFAULT_SETTINGS, getSettings, setSettings } from '../core/storage';
import { resetSharing, setSharing } from './autoCover';

const covered = async (): Promise<boolean> => (await getSettings()).meeting;

describe('covering while presenting', () => {
  beforeEach(async () => {
    await resetSharing();
    await setSettings({ ...DEFAULT_SETTINGS });
  });

  it('covers when presenting starts and uncovers when the last tab stops', async () => {
    await setSharing(1, true);
    await setSharing(2, true);
    expect(await covered()).toBe(true);

    await setSharing(1, false);
    expect(await covered()).toBe(true);
    await setSharing(2, false);
    expect(await covered()).toBe(false);
  });

  it('leaves a cover the user switched on', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, meeting: true });
    await setSharing(1, true);
    await setSharing(1, false);
    expect(await covered()).toBe(true);
  });

  it('does nothing when switched off, or when Hushpane is off', async () => {
    await setSettings({ ...DEFAULT_SETTINGS, autoCover: false });
    await setSharing(1, true);
    expect(await covered()).toBe(false);

    await resetSharing();
    await setSettings({ ...DEFAULT_SETTINGS, enabled: false });
    await setSharing(1, true);
    expect(await covered()).toBe(false);
  });

  it('uncovers after a browser restart', async () => {
    await setSharing(1, true);
    await resetSharing();
    expect(await covered()).toBe(false);
  });
});
