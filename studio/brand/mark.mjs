/**
 * Shroudly mark v2.0: a chat bubble whose lower part is covered by a veil.
 * In: nothing. Out: SVG strings for the container mark and the one colour symbol.
 * Geometry is on a 256 grid; the small cut has a wider gap and a thicker line for 16 px.
 */

const FOG = '#F1F3F5';
const NAVY = '#2E4256';
const SILVER = '#9FB3C4';
const MID = '#4D6781';

const REGULAR = { x0: 56, y0: 56, x1: 200, y1: 160, r: 32, gapTop: 120, gapBottom: 128, tail: 36, pill: [80, 74, 96, 24] };
const SMALL = { x0: 40, y0: 44, x1: 216, y1: 172, r: 36, gapTop: 112, gapBottom: 128, tail: 40, pill: [72, 62, 112, 30] };

/** Top and bottom outlines of the bubble, and the pill as a hole in the top. */
function parts(g) {
  const { x0, y0, x1, y1, r, gapTop, gapBottom, tail } = g;
  const [px, py, pw, ph] = g.pill;
  const h = ph / 2;
  const top =
    `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${gapTop}H${x0}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z` +
    `M${px + h} ${py}H${px + pw - h}A${h} ${h} 0 0 1 ${px + pw - h} ${py + ph}H${px + h}A${h} ${h} 0 0 1 ${px + h} ${py}Z`;
  const bottom =
    `M${x1} ${gapBottom}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${x0 + r + tail}L${x0 + r} ${y1 + tail}V${y1}` +
    `A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${gapBottom}Z`;
  return { top, bottom };
}

const svg = (body) => `<svg viewBox="0 0 256 256" fill="none" xmlns="http://www.w3.org/2000/svg">${body}</svg>\n`;
const box = (fill) => `<rect x="16" y="16" width="224" height="224" rx="48" fill="${fill}"/>`;

/** Rounded square mark. In: small false, dark true. Out: SVG string. */
export function mark({ small = false, dark = true } = {}) {
  const { top, bottom } = parts(small ? SMALL : REGULAR);
  const c = dark ? { bg: NAVY, top: FOG, bottom: SILVER } : { bg: FOG, top: NAVY, bottom: MID };
  return svg(`${box(c.bg)}<path fill-rule="evenodd" d="${top}" fill="${c.top}"/><path d="${bottom}" fill="${c.bottom}"/>`);
}

/** One colour symbol without the square. In: colour hex. Out: SVG string. */
export function symbol(colour, small = false) {
  const { top, bottom } = parts(small ? SMALL : REGULAR);
  return svg(`<path fill-rule="evenodd" d="${top}${bottom}" fill="${colour}"/>`);
}

export const COLOURS = { FOG, NAVY, SILVER, MID };
