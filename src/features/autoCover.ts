/** Covers Chat while a Meet tab is presenting, and uncovers it afterwards. */

import { getSettings, setSettings } from '../core/storage';

const KEY = 'gcp-share';

/** Which tabs are presenting, and whether the cover was switched on by us. */
interface Share {
  tabs: number[];
  turnedOn: boolean;
}

function read(): Promise<Share> {
  return new Promise((resolve) => {
    chrome.storage.local.get(KEY, (stored) =>
      resolve((stored[KEY] as Share | undefined) ?? { tabs: [], turnedOn: false })
    );
  });
}

function write(share: Share): Promise<void> {
  return new Promise((resolve) => chrome.storage.local.set({ [KEY]: share }, () => resolve()));
}

async function uncover(): Promise<void> {
  const settings = await getSettings();
  if (settings.meeting) await setSettings({ ...settings, meeting: false });
}

/**
 * Records that a tab started or stopped presenting. A cover the user switched on
 * themselves is left on.
 * In: tab 7 starts, meeting false. Out: meeting true. Tab 7 stops: meeting false.
 */
export async function setSharing(tabId: number, sharing: boolean): Promise<void> {
  const share = await read();
  const known = share.tabs.includes(tabId);
  if (!sharing && !known) return;
  const tabs = share.tabs.filter((id) => id !== tabId);
  let { turnedOn } = share;
  if (sharing) {
    const settings = await getSettings();
    if (
      tabs.length === 0 &&
      !known &&
      settings.autoCover &&
      settings.enabled &&
      !settings.meeting
    ) {
      await setSettings({ ...settings, meeting: true });
      turnedOn = true;
    }
    tabs.push(tabId);
  } else if (tabs.length === 0 && turnedOn) {
    await uncover();
    turnedOn = false;
  }
  await write({ tabs, turnedOn });
}

/** After a browser restart no tab is presenting any more. */
export async function resetSharing(): Promise<void> {
  if ((await read()).turnedOn) await uncover();
  await write({ tabs: [], turnedOn: false });
}
