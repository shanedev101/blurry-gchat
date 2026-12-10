/**
 * Promo text is broken into lines by hand, so no phrase is split and no word is left alone.
 * 'Google Chat' is also joined with a no-break space, for text that is allowed to wrap.
 * In: ['Che tên và tin nhắn', 'trong Google Chat']. Out: one unwrappable span per line.
 */
export const keep = (text) => text.replaceAll('Google Chat', 'Google Chat');

export const lines = (list) =>
  list.map((text) => `<span class="line" style="display:block;white-space:nowrap">${keep(text)}</span>`).join('');

/** Throws when a line runs past the side margin of the page, so a bad image is never written. */
export async function assertLinesFit(page, name, margin = 16) {
  const bad = await page.evaluate((m) => {
    return [...document.querySelectorAll('.line')]
      .filter((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const box = range.getBoundingClientRect();
        return box.left < m || box.right > innerWidth - m;
      })
      .map((el) => el.textContent);
  }, margin);
  if (bad.length) throw new Error(`${name}: text does not fit: ${bad.join(' | ')}`);
}
