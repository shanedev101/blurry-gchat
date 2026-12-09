# 🚀 Hushpane - Chrome Web Store Submission Kit

This kit contains all the exact copy, descriptions, and permission justifications you need to copy-paste directly into the [Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole).

---

## 📋 1. Basic Metadata

| Field                 | Copy to Paste                                                                            |
| :-------------------- | :--------------------------------------------------------------------------------------- |
| **Product Name**      | `Hushpane - Blur & Organize Google Chat`                                                 |
| **Short Description** | `Blur & hide for Google Chat - protect names, previews & avatars from shoulder-surfing.` |
| **Category**          | `Productivity` (or `Developer Tools` / `Social & Communication`)                         |
| **Official Homepage** | _(Your GitHub repository link)_                                                          |

> **Trademark note:** The store title chosen on 2026-12-09 is `Hushpane - Blur & Organize Google Chat`, which names Google Chat inside the product name. Google's brand rules prefer **"for Google Chat™"** and no Google mark in the name itself, so this may be rejected or flagged. If it is, fall back to `Hushpane - Blur & Organize Chat` and keep "for Google Chat" in the description. The brand and toolbar name stay `Hushpane` (`short_name`). Check the name for trademarks and the domain before submitting. See [studio/RENAME_RESEARCH.md](studio/RENAME_RESEARCH.md).

---

## 📝 2. Detailed Store Description (English - Recommended for Global Reach)

```text
Hushpane is an open-source privacy extension that blurs or hides names, messages and photos in Google Chat, so people next to you or on a shared screen cannot read them.

In a coffee shop, on a call or while recording a demo, you choose what stays visible.

✨ KEY FEATURES:

👤 Granular 3-State Controls (OFF / BLUR / HIDE)
Independently manage privacy states across the Sidebar and Active Chat windows:
- Names: Blurs or hides conversation list names and sender tags.
- Messages: Obfuscates last message previews and live chat texts.
- Avatars: Shields profile pictures, initials, and group icons.

👁️ Hover to Reveal
Need a quick peak? Simply hover your mouse cursor over any blurred or hidden element to temporarily un-obfuscate it instantly.

🎥 Meeting mode
One button covers everything and turns hover reveal off. Press it before you share your screen in Meet, Zoom or Teams, and press it again when you are done. Chrome does not tell extensions when you share from a meeting app, so Hushpane does not guess: you decide when to cover.

🚪 Cover when you leave
Optionally cover everything while the Google Chat window is not focused.

🌐 Vietnamese and English

😱 Panic Mode (Instant Blur)
Trigger a full-screen obfuscation instantly with a rapid hotkey combination: [Cmd/Ctrl] + [Shift] + [P] when someone unexpectedly approaches your desk.

✅ Done, remind and filter
Mark a conversation Done and it fades out until Google shows new activity in it. Set a reminder and the number due shows on the toolbar icon. Show only pinned, due, not done or one tag.

⚡ Quick switcher
Cmd/Ctrl + Shift + K jumps to any conversation by name, alias or #tag. Cmd/Ctrl + Shift + Enter marks every matching open conversation done at once, with an Undo.

🪪 Alias in the open chat
An alias replaces the real name above the messages and in the tab title. With names covered, the tab title shows only Chat.

🧵 Thread Manager
Pin, tag, and alias any conversation right from the sidebar. Find it again instantly with search across pins, tags, and aliases - and reorder or collapse the panel's sections to match your workflow.

💾 Backup & Restore
Export your full configuration (privacy settings, panel layout, and thread data) to a JSON file, and import it on another machine in one click.

🔌 Master Switch
One toggle instantly disables every privacy effect (confirmation required) without losing your saved configuration.

🔒 100% PRIVATE & SECURITY FIRST
- Runs entirely locally inside your browser sandbox.
- ZERO external server connections. Fonts are packaged in the extension.
- ZERO data collection, tracking, or telemetry.
- Open-source codebase under the Apache License 2.0.

⌨️ KEYBOARD SHORTCUTS REFERENCE:
- Cmd/Ctrl + Shift + L: Cycle Names Privacy states (Off -> Blur -> Hide)
- Cmd/Ctrl + Shift + P: Toggle Panic Mode (Full screen blur)
```

---

## ⚙️ 4. Privacy & Permissions Justifications

When filling out the **Privacy Practices** tab in the console, copy and paste these exact explanations:

| Field                                            | Copy to Paste                                                                                                                                                            |
| :----------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Single Purpose**                               | `To provide granular privacy controls including blurring and hiding sensitive elements like names and messages on Google Chat.`                                          |
| **Permission: `storage`**                        | `Required to save, load, and persist user preferences for privacy modes, blur intensity, and custom layout configurations locally.`                                      |
| **Permission: `alarms`**                         | `Required to check once a minute whether a reminder you set has come due, so the number on the toolbar icon is correct. It does not wake the browser for anything else.` |
| **Permission: `sidePanel`**                      | `Required to render the extension's privacy controls in Chrome's native side panel alongside Google Chat.`                                                               |
| **Host permission: `https://chat.google.com/*`** | `Required so the extension can read and apply blur/hide styling to the Google Chat page DOM; the extension does not run on any other site.`                              |

---

## 🎨 5. Graphical Assets Checklist

All images are made from the code, so they can be rebuilt after a change: `npm run build`, then `node studio/brand/kit.mjs` (icons and SVG) and `node studio/brand/store.mjs` (store images). They live in `studio/brand/kit-v2.0/`.

1. **Extension Icon**: `icons/icon128.png` (128x128). Smaller sizes `icon16.png`, `icon32.png` and `icon48.png` use a cut with a wider gap so the veil stays visible.
2. **Screenshots** (1280x800, five per language): `studio/brand/kit-v2.0/store/<vi|en>/screenshot-1.png` to `screenshot-5.png`: cover, meeting mode, alias in the title and tab, clearing many at once, and the filter. They show the real panel next to a made-up chat page that copies the real page structure, so no real name or message appears.
3. **Small promo tile** (440x280): `store/<vi|en>/promo-tile.png`.
4. **Marquee** (1400x560): `store/<vi|en>/marquee.png`.

Upload the `en` set as the default listing and the `vi` set under the Vietnamese listing.
