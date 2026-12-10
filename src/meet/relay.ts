/** Passes the sharing state of this Meet tab on to the service worker. */

let sharing = false;

function send(next: boolean): void {
  sharing = next;
  // Throws once the extension has been updated; a reload of the tab fixes that.
  try {
    void chrome.runtime.sendMessage({ type: 'GCP_SHARING', sharing }).catch(() => {});
  } catch {
    sharing = false;
  }
}

window.addEventListener('message', (event) => {
  if (event.source !== window || event.data?.hushpane !== 'sharing') return;
  send(Boolean(event.data.sharing));
});

// Leaving or reloading the page ends the presentation.
window.addEventListener('pagehide', () => {
  if (sharing) send(false);
});
