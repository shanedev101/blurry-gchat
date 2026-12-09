# Manual check before a release

The browser tests use a made-up page, so they cannot see when Google changes Chat. Run this on the real Google Chat with a test account, with the built `dist/` folder loaded.

1. Reload Chat with names and previews set to Blur. Nothing readable shows before the blur settles.
2. Open a direct message, a space and a thread. With messages, sender names and photos on Blur, none show readable text. No warning appears.
3. Press Ctrl+Shift+P. The whole page blurs and the browser print dialog does not open. Press it again to undo.
4. Start meeting mode in the panel. Everything is blurred and pointing at an item reveals nothing. End it and the earlier settings return.
5. Turn on Cover when you leave. Click another window and the page is covered; click back and it is not.
6. Pin, tag and name a conversation from the buttons that appear on pointing. They show in the panel and survive a reload.
7. Export a backup, clear all data, import the file. Settings and conversations return.
8. Switch the panel to VI and EN. The text changes everywhere and nothing is cut off at the narrowest panel width.
9. Upgrade test: install the 1.0.0 package, set non-default options, then load the new build over it. The options are kept.
10. In Chrome's Network tab for the panel, there are no requests to other sites.

If step 2 shows the warning, Google changed its page: update the selectors in `src/styles.css` and `src/content/coverage.ts` before releasing.
