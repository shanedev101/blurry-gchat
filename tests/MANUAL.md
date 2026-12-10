# Manual check before a release

The browser tests use a made-up page, so they cannot see when Google changes Chat. Run this on the real Google Chat with a test account, with the built `dist/` folder loaded.

1. Reload Chat with names and previews set to Blur. Nothing readable shows before the blur settles.
2. Open a direct message, a space and a thread. With messages, sender names and photos on Blur, none show readable text. No warning appears.
3. Press Ctrl+Shift+P. The whole page blurs and the browser print dialog does not open. Press it again to undo.
4. Press Cover for screen sharing in the panel. Everything is blurred and pointing at an item reveals nothing. End it and the earlier settings return.
5. Turn on Cover when you leave. Click another window and the page is covered; click back and it is not.
6. Pin, tag and name a conversation from the buttons that appear on pointing. They show in the panel and survive a reload.
7. Export a backup, clear all data, import the file. Settings and conversations return.
8. Switch the panel to VI and EN. The text changes everywhere and nothing is cut off at the narrowest panel width.
9. Upgrade test: install the 1.0.0 package, set non-default options, then load the new build over it. The options are kept.
10. Done: mark a conversation done from the row buttons. It fades. Have someone send a message in it (or send one from another account). Within a few seconds it returns to normal. If it does not, Google's row time (data-display-timestamp) does not change on new messages: change the rule in src/features/triage.ts.
11. Reminder: set one for 1 hour, then in the Network-free way, edit remindAt in the panel storage to the past (chrome.storage.local) and see the number on the toolbar icon and the Come back group in the panel.
12. Filter: choose Pinned in the panel. Other rows disappear, the rest close up with no gaps, and the pill bottom left shows how many are shown. Click the pill to restore.
13. Quick switcher: Ctrl+Shift+K, type part of a name, press Enter. The conversation opens. Check it also works with the Chat search box focused.
13b. Sweep: type part of a name in the switcher, press Ctrl+Shift+Enter. Every matching open conversation fades, pinned ones do not, and a message offers Undo that brings them all back. With a filter on, the button next to the pill does the same for what is shown.
13c. Open a conversation with an alias: the title above the messages and the tab title show the alias. Remove the alias: the real name returns. With names blurred and no alias the tab shows only Chat. Check the tab title suffix in a Vietnamese Google account too (the code expects ' - Chat').
14. Leave Chat open, update the extension in chrome://extensions, then use the old tab: no errors flood the console.
15. In Chrome's Network tab for the panel, there are no requests to other sites.

If step 2 shows the warning, Google changed its page: update the selectors in `src/styles.css` and `src/content/coverage.ts` before releasing.
