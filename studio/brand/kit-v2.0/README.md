# Shroudly brand kit v2.0

The mark is a chat bubble whose lower part is covered by a veil: a fog top with a line of text, a silver band below, and a thin gap between them. It sits in the Saduo rounded square (224 on a 256 grid, radius 48) and uses the Saduo colours only: navy `#2E4256`, fog `#F1F3F5`, silver `#9FB3C4`, mid `#4D6781`.

- `svg/mark_dark.svg` and `svg/mark_light.svg`: the square mark on navy and on fog.
- `svg/mark_small_*.svg`: the cut for 16 and 32 px, with a wider gap and a thicker line.
- `svg/symbol_*.svg`: one colour symbol without the square (navy, white, black).
- `store/`: Chrome Web Store images in `vi` and `en`.
- `sheet.png`: the size and colour test sheet of the final marks.

Rebuild: `node studio/brand/kit.mjs`, then `node studio/brand/store.mjs` (needs `npm run build` first). The geometry is in `studio/brand/mark.mjs`. `studio/brand/round1/` keeps the three first concepts for reference.

Not done: a wordmark (needs outlined text), a trademark search, a check on a real device at 16 px.
