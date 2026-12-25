import type { HeroSkinDefinition, PackSkinDefinition } from '../game/skins';

/**
 * Monetization feature flags for Google Play builds.
 * Keep both `false` for the ad-free, offline v1.0.0 release so the app ships
 * with zero deceptive demo buttons and matches Play Console's Data Safety /
 * "Contains ads: No" / "In-app purchases: No" declarations.
 *
 * Flip these to `true` only after wiring real Google Play Billing and AdMob
 * SDKs + IDs (and updating Data Safety, Ads declaration, and privacy-policy.html).
 */
export const BILLING_ENABLED = false;
export const ADS_ENABLED = false;

export const SUPPORTER_BUNDLE_SKU = 'beastpack_supporter_bundle';

export function getEffectiveHeroSkinGoldCost(skin: HeroSkinDefinition): number {
  if (skin.goldCost !== undefined) return skin.goldCost;
  return skin.rarity === 'legendary' ? 1100 : 750;
}

export function getEffectivePackSkinGoldCost(skin: PackSkinDefinition): number {
  if (skin.goldCost !== undefined) return skin.goldCost;
  return skin.rarity === 'legendary' ? 1200 : 850;
}
