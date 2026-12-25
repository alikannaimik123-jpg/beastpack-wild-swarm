export type GameMode = 'survival' | 'tower';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type TraitTag = 'wild' | 'guard' | 'blaze' | 'frost' | 'spark' | 'toxic' | 'range' | 'air';

export type BiomeId = 'meadow' | 'frost' | 'caldera' | 'sanctum';

export type SkillKind =
  | 'shield_bash'
  | 'twin_shot'
  | 'slime_bounce'
  | 'chain_zap'
  | 'fury_spin'
  | 'flame_bark'
  | 'snow_lob'
  | 'bloom_heal'
  | 'boulder_roll'
  | 'keg_launch'
  | 'tongue_yank'
  | 'burrow_ambush'
  | 'tempest_call'
  | 'frost_cone'
  | 'solar_beam'
  | 'astral_volley'
  | 'hotspring_zen'
  | 'pincer_clamp'
  | 'magma_trail'
  | 'enemy_melee'
  | 'enemy_arrow'
  | 'enemy_lunge'
  | 'enemy_boss_brute'
  | 'enemy_lich'
  | 'enemy_eclipse_dragon';

export interface MonsterDefinition {
  id: string;
  name: string;
  role: 'ally' | 'enemy';
  isBoss?: boolean;
  rarity: Rarity;
  traits: TraitTag[];
  /** Base HP (scaled by star tier for allies, wave/floor for enemies) */
  hp: number;
  damage: number;
  attackCooldown: number;
  skillCooldown: number;
  range: number;
  speed: number;
  radius: number;
  bodyColor: string;
  accentColor: string;
  outlineColor: string;
  /** Short 1-line punchy hook for spotlight banners */
  tagline: string;
  /** Concise card front blurb */
  shortSkill: string;
  /** Longer back-of-card detail */
  skillName: string;
  skillDetail: string;
  skillKind: SkillKind;
  /** How many copies spawn per draft pick (e.g., 2 slimes or 1 dragon) */
  squadCount?: number;
  flying?: boolean;
}

export interface TraitBonus {
  trait: TraitTag;
  name: string;
  color: string;
  thresholds: [number, number];
  desc2: string;
  desc4: string;
}

export interface ActiveTraitState {
  trait: TraitTag;
  count: number;
  tier: 0 | 1 | 2;
}

export interface ArmyBonuses {
  hpMult: number;
  dmgMult: number;
  speedMult: number;
  hasteMult: number;
  critChance: number;
  igniteBonus: number;
  frostPower: number;
  toxicDps: number;
}

export interface SquadEntry {
  defId: string;
  stars: 1 | 2 | 3;
  copies: number;
}

export interface DraftCard {
  id: string;
  defId: string;
  kind: 'recruit' | 'evolve';
  nextStars: 1 | 2 | 3;
  label: string;
  copiesBadge: string;
}

export interface SpotlightBanner {
  id: number;
  defId: string;
  name: string;
  tagline: string;
  accentColor: string;
  ttl: number;
  maxTtl: number;
}

export interface WavePlan {
  wave: number;
  biome: BiomeId;
  title: string;
  isBoss: boolean;
  bossId?: string;
  spawns: { defId: string; count: number; delay: number }[];
}

export type ScreenMode = 'title' | 'playing' | 'draft' | 'paused' | 'victory' | 'defeat';

export interface SimUnit {
  uid: number;
  defId: string;
  team: 'ally' | 'enemy';
  stars: 1 | 2 | 3;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  range: number;
  radius: number;
  attackTimer: number;
  attackCooldown: number;
  skillTimer: number;
  skillCooldown: number;
  hitFlash: number;
  squash: number;
  attackAnim: number;
  phase: number;
  stunTimer: number;
  slowTimer: number;
  burnTimer: number;
  burnDps: number;
  poisonTimer: number;
  poisonDps: number;
  isBoss: boolean;
  /** Special animation states */
  state: 'normal' | 'rolling' | 'burrowed' | 'rocket' | 'yanking' | 'spinning';
  stateTimer: number;
  targetX: number;
  targetY: number;
  shotCounter: number;
  shield: number;
  enraged?: boolean;
}

export interface SimProjectile {
  id: number;
  team: 'ally' | 'enemy';
  kind: 'arrow' | 'fire' | 'snow' | 'star' | 'keg' | 'bolt' | 'beam' | 'acid';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  color: string;
  ttl: number;
  pierce: number;
  hitIds: Set<number>;
  burn?: number;
  slow?: number;
  aoeRadius?: number;
}

export interface SimGem {
  id: number;
  kind: 'xp' | 'berry' | 'coin';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  ttl: number;
}

export interface SimParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  ttl: number;
  maxTtl: number;
  ring?: boolean;
}

export interface SimFloatText {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  ttl: number;
  big?: boolean;
}

export interface SimHazard {
  id: number;
  team: 'ally' | 'enemy';
  kind: 'meteor' | 'slime_pool' | 'heal_ring' | 'thunder' | 'frost_cone' | 'beam';
  x: number;
  y: number;
  radius: number;
  damage: number;
  ttl: number;
  maxTtl: number;
  angle?: number;
  triggered?: boolean;
  color: string;
}

export interface SimBeamLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  ttl: number;
  maxTtl: number;
  zigzag?: boolean;
}

export interface HudSnapshot {
  wave: number;
  maxWaves: number;
  biome: BiomeId;
  biomeTitle: string;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  kills: number;
  heroHp: number;
  heroMaxHp: number;
  allyCount: number;
  enemyCount: number;
  waveTotalEnemies: number;
  waveRemainingEnemies: number;
  bossName: string | null;
  bossTitle: string | null;
  bossHp: number;
  bossMaxHp: number;
  activeTraits: ActiveTraitState[];
  spotlight: SpotlightBanner | null;
  bossIntro: { title: string; subtitle: string; ttl: number } | null;
  waveBanner: string | null;
  squad: SquadEntry[];
  squadCooldowns: Record<string, number>;
  heroDashReadyPct: number;
  heroRallyReadyPct: number;
  comboCount: number;
  pendingDrafts: number;
  elapsed: number;
}

export interface MapProp {
  id: number;
  kind: 'chest' | 'berry_bush' | 'magnet_shrine';
  x: number;
  y: number;
  used: boolean;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  autoRally: boolean;
  reduceMotion: boolean;
  lowEndMode: boolean;
  zoomLevel: number;
}

export interface MetaSave {
  version: number;
  totalWins: number;
  totalKills: number;
  bestSurvivalWave: number;
  bestTowerFloor: number;
  goldBank: number;
  discoveredMonsters: string[];
  ownedSkins: string[];
  equippedSkinId: string;
  ownedPackSkins: string[];
  equippedPackSkinId: string;
  supporterOwned: boolean;
  campRanks: Partial<Record<import('./meta').CampUpgradeId, number>>;
  dailyQuests: import('./meta').DailyQuestState;
  settings: GameSettings;
}
