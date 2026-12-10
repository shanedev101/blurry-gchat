# Hushpane brand kit v2.0

The mark is a chat bubble whose lower part is covered by a veil: a fog top with a line of text, a silver band below, and a thin gap between them. It sits in the Saduo rounded square (224 on a 256 grid, radius 48) and uses the Saduo colours only: navy `#2E4256`, fog `#F1F3F5`, silver `#9FB3C4`, mid `#4D6781`.

- `svg/mark_dark.svg` and `svg/mark_light.svg`: the square mark on navy and on fog.
- `svg/mark_small_*.svg`: the cut for 16 and 32 px, with a wider gap and a thicker line.
- `svg/symbol_*.svg`: one colour symbol without the square (navy, white, black).
- `svg/wordmark_*.svg` and `svg/lockup_horizontal_*.svg`: the word Hushpane as outlined paths (Be Vietnam Pro 600, OFL), alone and next to the mark, for light and dark pages.
- `store/`: Chrome Web Store images in `vi` and `en`.
- `sheet.png`: the size and colour test sheet of the final marks. `wordmark-sheet.png` and `icon-pixels.png` show the lockups and the real 16, 32 and 48 px icons.

Rebuild: `node studio/brand/kit.mjs`, `node studio/brand/wordmark.mjs` (needs `npm i --no-save opentype.js wawoff2`), then `node studio/brand/store.mjs` (needs `npm run build` first). The geometry is in `studio/brand/mark.mjs`. `studio/brand/round1/` keeps the three first concepts for reference.

Not done: a trademark clearance (see the name check in `studio/RENAME_RESEARCH.md`: the name Hushpane is already used by another software product), a check in the real Chrome toolbar and on the Chrome Web Store.
