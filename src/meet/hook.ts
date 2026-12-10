/**
 * Runs inside the Google Meet page and notices when the user presents their screen. It
 * reads nothing from the meeting: it only reports that sharing started or stopped.
 */

const media = navigator.mediaDevices;

if (media?.getDisplayMedia) {
  const original = media.getDisplayMedia.bind(media);
  const live = new Set<MediaStreamTrack>();
  let timer: number | undefined;
  const tell = (sharing: boolean): void =>
    window.postMessage({ hushpane: 'sharing', sharing }, location.origin);

  // Polled because a track the page stops itself fires no event.
  const check = (): void => {
    for (const track of live) if (track.readyState === 'ended') live.delete(track);
    if (live.size > 0) return;
    window.clearInterval(timer);
    timer = undefined;
    tell(false);
  };

  media.getDisplayMedia = async (options) => {
    // Reported before the picker opens, so Chat is covered before anyone can see it.
    tell(true);
    try {
      const stream = await original(options);
      stream.getVideoTracks().forEach((track) => live.add(track));
      timer ??= window.setInterval(check, 1000);
      return stream;
    } catch (error) {
      if (live.size === 0) tell(false);
      throw error;
    }
  };
}
