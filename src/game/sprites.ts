/**
 * Optional painted PNG sprite override hook.
 * Drop transparent PNGs into `public/sprites/<monster_id>.png` and add the ID
 * to `CUSTOM_SPRITE_IDS` below. The renderer will automatically draw the painted
 * sprite with bouncing squash-and-stretch, shadow, hit-flash, and evolution aura—
 * with zero 404 console errors for creatures still using the chibi vector rigs!
 */
export const CUSTOM_SPRITE_IDS: readonly string[] = [
  // Example: 'sun_drake', 'capybara_monk', 'eclipse_dragon'
];

const spriteCache = new Map<string, HTMLImageElement | 'loading' | 'error'>();

export function getCustomSprite(defId: string): HTMLImageElement | null {
  if (!CUSTOM_SPRITE_IDS.includes(defId)) return null;
  const cached = spriteCache.get(defId);
  if (cached instanceof HTMLImageElement) return cached;
  if (cached === 'loading' || cached === 'error') return null;

  spriteCache.set(defId, 'loading');
  const img = new Image();
  img.src = `./sprites/${defId}.png`;
  img.onload = () => {
    spriteCache.set(defId, img);
  };
  img.onerror = () => {
    spriteCache.set(defId, 'error');
  };
  return null;
}
