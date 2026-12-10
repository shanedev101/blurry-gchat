# 🚀 Hushpane - Chrome Web Store Submission Kit

This kit contains all the exact copy, descriptions, and permission justifications you need to copy-paste directly into the [Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole).

---

> The listing text for version 2.0.0, in English and Vietnamese, is in `studio/release/v2.0.0/en/store.md` and `vi/store.md`. Use those; this file keeps the permission justifications and asset notes.

## 📋 1. Basic Metadata

| Field                 | Copy to Paste                                                                            |
| :-------------------- | :--------------------------------------------------------------------------------------- |
| **Product Name**      | `Hushpane - Blur & Organize Google Chat`                                                 |
| **Short Description** | `Blur & hide for Google Chat - protect names, previews & avatars from shoulder-surfing.` |
| **Category**          | `Productivity` (or `Developer Tools` / `Social & Communication`)                         |
| **Official Homepage** | _(Your GitHub repository link)_                                                          |

> **Trademark note:** The store title chosen on 2026-12-09 is `Hushpane - Blur & Organize Google Chat`, which names Google Chat inside the product name. Google's brand rules prefer **"for Google Chat™"** and no Google mark in the name itself, so this may be rejected or flagged. If it is, fall back to `Hushpane - Blur & Organize Chat` and keep "for Google Chat" in the description. The brand and toolbar name stay `Hushpane` (`short_name`). Check the name for trademarks and the domain before submitting. See [studio/RENAME_RESEARCH.md](studio/RENAME_RESEARCH.md).

---

## ⚙️ 4. Privacy & Permissions Justifications

When filling out the **Privacy Practices** tab in the console, copy and paste these exact explanations:

| Field                                            | Copy to Paste                                                                                                                                                                                        |
| :----------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Single Purpose**                               | `To keep Google Chat private and manageable: blur or hide names and messages (also automatically while the user presents in Google Meet), and organize conversations with pins, tags and reminders.` |
| **Permission: `storage`**                        | `Required to save, load, and persist user preferences for privacy modes, blur intensity, and custom layout configurations locally.`                                                                  |
| **Permission: `alarms`**                         | `Required to check once a minute whether a reminder you set has come due, so the number on the toolbar icon is correct. It does not wake the browser for anything else.`                             |
| **Permission: `notifications`**                  | `Required to show a system notification when a reminder you set comes due. No other notifications are sent.`                                                                                         |
| **Content script: `https://meet.google.com/*`**  | `Used only to notice that the user started or stopped presenting their screen, so Google Chat can be covered meanwhile. Nothing in the meeting is read.`                                             |
| **Permission: `sidePanel`**                      | `Required to render the extension's privacy controls in Chrome's native side panel alongside Google Chat.`                                                                                           |
| **Host permission: `https://chat.google.com/*`** | `Required so the extension can read and apply blur/hide styling to the Google Chat page DOM; apart from noticing screen sharing on meet.google.com, the extension does not run on any other site.`   |

---

## 🎨 5. Graphical Assets Checklist

All images are made from the code, so they can be rebuilt after a change: `npm run build`, then `node studio/brand/kit.mjs` (icons and SVG) and `node studio/brand/store.mjs` (store images). They live in `studio/brand/kit-v2.0/`.

1. **Extension Icon**: `icons/icon128.png` (128x128). Smaller sizes `icon16.png`, `icon32.png` and `icon48.png` use a cut with a wider gap so the veil stays visible.
2. **Screenshots** (1280x800, five per language): `studio/brand/kit-v2.0/store/<vi|en>/screenshot-1.png` to `screenshot-5.png`: cover, covering while presenting, alias in the title and tab, clearing many at once, and the filter. They show the real panel next to a made-up chat page that copies the real page structure, so no real name or message appears.
3. **Small promo tile** (440x280): `store/<vi|en>/promo-tile.png`.
4. **Marquee** (1400x560): `store/<vi|en>/marquee.png`.

Upload the `en` set as the default listing and the `vi` set under the Vietnamese listing.
