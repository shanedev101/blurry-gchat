# <img src="icons/icon128.png" width="38" height="38" align="center" style="vertical-align:middle" /> Hushpane

> **Protect your screen space and messages dynamically.** Keep sensitive conversation names, previews, and avatars safe from shoulder-surfing in Google Chat, and cover everything before you share your screen.

[![Manifest V3](https://img.shields.io/badge/manifest-v3-blue.svg?style=flat-square)](#)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=flat-square)](LICENSE)
[![Vite](https://img.shields.io/badge/Bundler-Vite-646CFF.svg?style=flat-square)](#)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6.svg?style=flat-square)](#)

---

## ✨ Features

- **Granular 3-State Controls**: Toggle between **OFF**, **BLUR**, and **HIDE** separately across the **Sidebar** and **Open Chat** views.
  - 👤 **Names**: Blurs or hides conversation list names and sender tags in active chats.
  - 💬 **Messages**: Obfuscates sidebar last message previews and live chat texts.
  - 📷 **Avatars**: Shields profile pictures, group icons, and initials.
- **👁️ Hover Reveal**: Temporarily un-blurs hidden/obscured components simply by hovering your cursor over them.
- **🎥 Screen sharing cover**: Chat covers itself while you present in Google Meet and uncovers when you stop. For Zoom, Teams and other apps, one button does the same. Viewers see what you see.
- **🚪 Cover when you leave**: Optionally covers everything while the Chat window is not focused.
- **🌐 Vietnamese and English**: Follows your browser language, with a switch in the panel.
- **😱 Panic Mode**: Instant overall full-window blur trigger with a rapid keyboard shortcut.
- **🔌 Master Switch**: One toggle disables every privacy effect instantly (with a confirm step) without losing your saved configuration.
- **✅ Done, remind and filter**: Mark a conversation Done and it fades out until Google shows new activity in it. Set a reminder (1 hour, 3 hours, tomorrow, next Monday) and when it comes due you get a system notification, a message in Chat and a number on the toolbar icon. Show only pinned, due, not done or one tag, so busy lists stop burying what matters.
- **⚡ Quick switcher**: <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>K</kbd> jumps to any conversation by name, alias or #tag. <kbd>Shift</kbd> + <kbd>Enter</kbd> marks it done so you can sweep a list from the keyboard. <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Enter</kbd> marks every matching open conversation done at once (pinned ones and due reminders are skipped), with an Undo for ten seconds. The same button appears next to the filter pill.
- **🪪 Alias in the open chat**: an alias you give a conversation also replaces its name above the messages and in the browser tab title. With names covered and no alias, the tab shows only Chat.
- **🧵 Thread Manager**: Pin, tag, and alias any conversation from the sidebar, then find it again with instant search across pins, tags, and aliases.
- **💾 Backup & Restore**: Export your full configuration (privacy settings, panel layout, threads) to a JSON file and import it on another machine.
- **🧩 Collapsible, Draggable Panel Sections**: Reorder and collapse the side panel sections to match your workflow; the layout persists across reloads.

---

## ⌨️ Hotkeys Reference

| Shortcut                                             | Action                                                   |
| :--------------------------------------------------- | :------------------------------------------------------- |
| <kbd>⌘ Cmd</kbd> + <kbd>⇧ Shift</kbd> + <kbd>L</kbd> | Cycle **Names** Privacy states (`OFF` ➔ `BLUR` ➔ `HIDE`) |
| <kbd>⌘ Cmd</kbd> + <kbd>⇧ Shift</kbd> + <kbd>P</kbd> | Toggle **Panic Mode** (Full-window blur)                 |
| <kbd>⌘ Cmd</kbd> + <kbd>⇧ Shift</kbd> + <kbd>K</kbd> | Open the **quick switcher**                              |

_Note: Use <kbd>Ctrl</kbd> instead of <kbd>⌘ Cmd</kbd> on Windows/Linux._

---

## 🛠️ Local Developer Setup

To develop, customize, or audit this extension locally:

### 1. Requirements

Ensure you have [Node.js](https://nodejs.org) (v22+) installed.

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Development Mode

Run the build tool in watch mode. It will automatically compile all TypeScript and resource changes into the `dist/` directory in real-time:

```bash
npm run dev
```

### 4. Load the Extension in Chrome

> [!IMPORTANT]
> **Load the compiled `dist/` directory, NOT the root project folder!**
> The root directory contains raw, un-compiled TypeScript files which Chrome cannot parse. The `/dist` directory contains the fully bundled browser-compatible assets.

1. Open Google Chrome and navigate to `chrome://extensions`.
2. Toggle **Developer mode** (top right corner toggle switch).
3. Click **Load unpacked** (top left corner button).
4. Browse to this project directory and select the **`dist`** folder.
5. Go to [Google Chat](https://chat.google.com) and click the **Hushpane** icon in your toolbar to open the operator control panel!

### 5. Tests

```bash
npm test            # unit tests
npm run test:e2e    # builds, then loads the extension in Chromium (run `npx playwright install chromium` once)
```

Before a release, also go through [tests/MANUAL.md](tests/MANUAL.md) on the real Google Chat.

### 6. Code Linting & Formatting

To analyze code for quality issues and automatically format all source files:

```bash
# Run ESLint checks
npm run lint

# Run Prettier formatting
npm run format
```

### 7. Production Compiling & Packaging

To build the fully optimized release and package it into a zip file:

```bash
npm run pack
```

This produces a `hushpane-v<version>.zip` archive (version read from `package.json`, e.g. `hushpane-v1.0.1.zip`) ready to upload to the Chrome Web Store.

---

## 🚀 Chrome Web Store Publishing Guide

> For the full maintainer release process (branch, PR, tag, CI build), see
> [RELEASING.md](RELEASING.md). The steps below cover the Chrome Web Store
> side only.

Follow these steps to publish this extension to the Google Chrome Web Store:

### 1. Developer Console Registration

1. Access the [Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole).
2. Sign in with a developer Google account.
3. Pay the one-time registration fee of **$5 USD**.

### 2. Uploading the Archive

1. Click **Add new item** in the console.
2. Upload the `hushpane-v<version>.zip` generated by running `npm run pack`.

### 3. Store Listing Guidelines

- **Description**: Highlight features, keyboard shortcuts, and emphasize that the extension operates **completely locally** without collecting user data.
- **Icon**: Upload the `icons/icon128.png` file (128x128 pixel).
- **Screenshots**: Upload at least 1-2 screenshots of Google Chat showing the blur controls in action (resolution `1280x800` or `640x400`).

### 4. Privacy & Permissions Justifications

This extension requests certain browser permissions to function. Google reviews these strictly, so use the exact justifications below in the **Privacy Practices** tab to expedite approval:

- **Single Purpose**: `To keep Google Chat private and manageable: blur or hide names and messages (also automatically while the user presents in Google Meet), and organize conversations with pins, tags and reminders.`
- **`storage` permission**: `Used to save user configuration and privacy preferences locally on their device.`
- **`alarms` permission**: `Used to check once a minute whether a reminder you set has come due, so the number on the toolbar icon is correct.`
- **`notifications` permission**: `Used to show a system notification when a reminder you set comes due.`
- **Content script on `https://meet.google.com/*`**: `Used only to notice that the user started or stopped presenting their screen, so Google Chat can be covered meanwhile. Nothing in the meeting is read.`
- **`sidePanel` permission**: `Used to render the extension's privacy controls in Chrome's native side panel alongside Google Chat.`
- **Host permission `https://chat.google.com/*`**: `Required so the extension can read and apply blur/hide styling to the Google Chat page DOM; apart from noticing screen sharing on meet.google.com, the extension does not run on any other site.`
- **Data Collection Declaration**: Check **No, I am not collecting or using user data** (since all logic and settings are computed offline on the client side).

---

## 📄 License

Licensed under the [Apache License 2.0](LICENSE). You may use, change and share the code; keep the copyright and the [NOTICE](NOTICE) file, and say which files you changed. The name "Hushpane" and its logo are not covered: a fork must use its own.
