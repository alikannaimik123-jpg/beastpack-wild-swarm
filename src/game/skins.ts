export type HeroSkinHat =
  | 'ranger'
  | 'druid'
  | 'frost'
  | 'sun'
  | 'wizard'
  | 'smith'
  | 'kasa'
  | 'eclipse'
  | 'pirate'
  | 'valkyrie'
  | 'mushroom'
  | 'kitsune';

export interface HeroSkinDefinition {
  id: string;
  name: string;
  title: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  hat: HeroSkinHat;
  tunicColor: string;
  capeColor: string;
  hatColor: string;
  trimColor: string;
  glowColor: string;
  boltKind: 'fire' | 'arrow' | 'snow' | 'star' | 'bolt';
  unlockKind: 'free' | 'gold' | 'paid';
  goldCost?: number;
  priceLabel?: string;
  perkNote: string;
}

export interface PackSkinDefinition {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  ringColor: string;
  auraColor: string;
  filterCss: string;
  unlockKind: 'free' | 'gold' | 'paid';
  goldCost?: number;
  priceLabel?: string;
  perkNote: string;
}

export const HERO_SKINS: readonly HeroSkinDefinition[] = [
  {
    id: 'lantern_ranger',
    name: 'Lantern Ranger',
    title: 'Starter Classic',
    rarity: 'common',
    hat: 'ranger',
    tunicColor: '#2d86a8',
    capeColor: '#d95341',
    hatColor: '#f2c968',
    trimColor: '#7a4a24',
    glowColor: '#ffe88a',
    boltKind: 'fire',
    unlockKind: 'free',
    perkNote: 'Warm brass lantern & golden sparks.',
  },
  {
    id: 'forest_druid',
    name: 'Forest Druid',
    title: 'Earnable Skin',
    rarity: 'rare',
    hat: 'druid',
    tunicColor: '#3f8c52',
    capeColor: '#2a5934',
    hatColor: '#4c9e47',
    trimColor: '#b0824f',
    glowColor: '#78ffb5',
    boltKind: 'arrow',
    unlockKind: 'gold',
    goldCost: 250,
    perkNote: 'Antlered hood & emerald leaf bolts.',
  },
  {
    id: 'frost_warden',
    name: 'Frost Warden',
    title: 'Earnable Skin',
    rarity: 'rare',
    hat: 'frost',
    tunicColor: '#3d7aa8',
    capeColor: '#d9f2ff',
    hatColor: '#2e5f87',
    trimColor: '#e8f7ff',
    glowColor: '#78e6ff',
    boltKind: 'snow',
    unlockKind: 'gold',
    goldCost: 450,
    perkNote: 'Fur parka & chilling frost shards.',
  },
  {
    id: 'mushroom_alchemist',
    name: 'Spore Alchemist',
    title: 'Earnable Skin',
    rarity: 'rare',
    hat: 'mushroom',
    tunicColor: '#8c694a',
    capeColor: '#593b2c',
    hatColor: '#e04f42',
    trimColor: '#fff6e0',
    glowColor: '#b6ff7d',
    boltKind: 'bolt',
    unlockKind: 'gold',
    goldCost: 600,
    perkNote: 'Polka-dot toadstool cap & spore orbs.',
  },
  {
    id: 'sun_tamer',
    name: 'Sun Tamer',
    title: 'Premium Skin',
    rarity: 'epic',
    hat: 'sun',
    tunicColor: '#f2ede1',
    capeColor: '#e88b26',
    hatColor: '#ffd45c',
    trimColor: '#b86814',
    glowColor: '#fff099',
    boltKind: 'fire',
    unlockKind: 'paid',
    priceLabel: '$0.99',
    perkNote: 'Solar crown & blazing sunbolts.',
  },
  {
    id: 'starlight_mage',
    name: 'Starlight Mage',
    title: 'Premium Skin',
    rarity: 'epic',
    hat: 'wizard',
    tunicColor: '#4a3d9c',
    capeColor: '#291e66',
    hatColor: '#3d3087',
    trimColor: '#ffe07d',
    glowColor: '#a8b8ff',
    boltKind: 'star',
    unlockKind: 'paid',
    priceLabel: '$0.99',
    perkNote: 'Moonlit wizard hat & starlight orbs.',
  },
  {
    id: 'ember_smith',
    name: 'Ember Smith',
    title: 'Premium Skin',
    rarity: 'epic',
    hat: 'smith',
    tunicColor: '#733024',
    capeColor: '#3b1912',
    hatColor: '#5c4b44',
    trimColor: '#ff963b',
    glowColor: '#ff7b3b',
    boltKind: 'fire',
    unlockKind: 'paid',
    priceLabel: '$0.99',
    perkNote: 'Horned helm & molten sparks.',
  },
  {
    id: 'sakura_ronin',
    name: 'Sakura Ronin',
    title: 'Premium Skin',
    rarity: 'epic',
    hat: 'kasa',
    tunicColor: '#b84b76',
    capeColor: '#ffbfd6',
    hatColor: '#e6c68a',
    trimColor: '#4f2035',
    glowColor: '#ff99c2',
    boltKind: 'star',
    unlockKind: 'paid',
    priceLabel: '$0.99',
    perkNote: 'Bamboo kasa hat & petal lanterns.',
  },
  {
    id: 'pirate_captain',
    name: 'Sky Pirate',
    title: 'Premium Skin',
    rarity: 'epic',
    hat: 'pirate',
    tunicColor: '#274463',
    capeColor: '#a82a2a',
    hatColor: '#1f232e',
    trimColor: '#ffd45c',
    glowColor: '#ffcf6b',
    boltKind: 'fire',
    unlockKind: 'paid',
    priceLabel: '$0.99',
    perkNote: 'Tricorn hat & glowing flare shots.',
  },
  {
    id: 'storm_valkyrie',
    name: 'Storm Valkyrie',
    title: 'Premium Skin',
    rarity: 'epic',
    hat: 'valkyrie',
    tunicColor: '#3f5f8f',
    capeColor: '#dceeff',
    hatColor: '#dce9f5',
    trimColor: '#ffe07d',
    glowColor: '#73f7ff',
    boltKind: 'bolt',
    unlockKind: 'paid',
    priceLabel: '$0.99',
    perkNote: 'Winged helm & crackling storm bolts.',
  },
  {
    id: 'celestial_kitsune',
    name: 'Sun Kitsune',
    title: 'Mythic Skin',
    rarity: 'legendary',
    hat: 'kitsune',
    tunicColor: '#fff5e8',
    capeColor: '#e04f3e',
    hatColor: '#fffaf2',
    trimColor: '#ff7043',
    glowColor: '#ffd966',
    boltKind: 'star',
    unlockKind: 'paid',
    priceLabel: '$1.99',
    perkNote: 'Fox-ear shrine mask & foxfire orbs.',
  },
  {
    id: 'eclipse_hunter',
    name: 'Eclipse Stalker',
    title: 'Mythic Skin',
    rarity: 'legendary',
    hat: 'eclipse',
    tunicColor: '#2c1e42',
    capeColor: '#191026',
    hatColor: '#221536',
    trimColor: '#ff52b8',
    glowColor: '#d278ff',
    boltKind: 'bolt',
    unlockKind: 'paid',
    priceLabel: '$1.99',
    perkNote: 'Void cowl, glowing slits & void orbs.',
  },
];

export const PACK_SKINS: readonly PackSkinDefinition[] = [
  {
    id: 'classic_pack',
    name: 'Wild Classic',
    rarity: 'common',
    ringColor: 'rgba(71, 240, 206, 0.85)',
    auraColor: 'rgba(71, 240, 206, 0)',
    filterCss: 'none',
    unlockKind: 'free',
    perkNote: 'Original crisp teal rings & bright cartoon palette.',
  },
  {
    id: 'obsidian_pack',
    name: 'Shadow Void',
    rarity: 'rare',
    ringColor: 'rgba(209, 102, 255, 0.92)',
    auraColor: 'rgba(170, 72, 255, 0.25)',
    filterCss: 'contrast(1.12) brightness(0.84) hue-rotate(-14deg)',
    unlockKind: 'gold',
    goldCost: 350,
    perkNote: 'Darkened shadow tones with glowing violet squad rings.',
  },
  {
    id: 'gilded_pack',
    name: 'Gilded Royal',
    rarity: 'epic',
    ringColor: 'rgba(255, 214, 92, 0.95)',
    auraColor: 'rgba(255, 214, 92, 0.28)',
    filterCss: 'sepia(0.32) saturate(1.45) brightness(1.08)',
    unlockKind: 'paid',
    priceLabel: '$1.49',
    perkNote: 'Golden shimmer finish & radiant royal rings on all 19 beasts.',
  },
  {
    id: 'sakura_pack',
    name: 'Sakura Festival',
    rarity: 'legendary',
    ringColor: 'rgba(255, 148, 196, 0.95)',
    auraColor: 'rgba(255, 148, 196, 0.28)',
    filterCss: 'saturate(1.18) brightness(1.08) hue-rotate(310deg)',
    unlockKind: 'paid',
    priceLabel: '$1.99',
    perkNote: 'Festival blush tint & cherry-blossom rings across your pack.',
  },
];

export function getHeroSkin(id: string): HeroSkinDefinition {
  return HERO_SKINS.find((s) => s.id === id) ?? HERO_SKINS[0];
}

export function getPackSkin(id: string): PackSkinDefinition {
  return PACK_SKINS.find((s) => s.id === id) ?? PACK_SKINS[0];
}
