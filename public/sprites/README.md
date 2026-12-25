# Optional Painted Sprite Overrides

To replace any vector character with a hand-drawn / painted PNG sprite:
1. Save a transparent PNG (`256×256` recommended, facing **right**) to `public/sprites/<monster_id>.png` (e.g., `sun_drake.png`, `capybara_monk.png`, `eclipse_dragon.png`).
2. Add that ID to `CUSTOM_SPRITE_IDS` in `src/game/sprites.ts`.
3. Run `npm run build` — the renderer will automatically animate it with squash-and-stretch bounce, shadows, hit-flashes, and evolution crowns!
