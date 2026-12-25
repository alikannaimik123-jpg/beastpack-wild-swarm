export type CampUpgradeId = 'max_hp' | 'pack_dmg' | 'move_spd' | 'magnet' | 'crit' | 'reroll';

export interface CampUpgradeDef {
  id: CampUpgradeId;
  name: string;
  desc: string;
  maxRank: number;
  baseCost: number;
  stepCost: number;
  icon: string;
}

export const CAMP_UPGRADES: readonly CampUpgradeDef[] = [
  { id: 'max_hp', name: 'Hearty Camp', desc: '+30 Hero Max HP per rank', maxRank: 5, baseCost: 60, stepCost: 55, icon: '❤' },
  { id: 'pack_dmg', name: 'Sharp Claws', desc: '+6% Pack & Hero DMG per rank', maxRank: 5, baseCost: 75, stepCost: 65, icon: '⚔' },
  { id: 'move_spd', name: 'Swift Boots', desc: '+6% Move Speed per rank', maxRank: 5, baseCost: 65, stepCost: 55, icon: '»' },
  { id: 'magnet', name: 'Magnet Lantern', desc: '+35px Gem Pickup Range', maxRank: 5, baseCost: 50, stepCost: 45, icon: '◎' },
  { id: 'crit', name: 'Lucky Spark', desc: '+3% Crit Chance per rank', maxRank: 5, baseCost: 80, stepCost: 70, icon: '✦' },
  { id: 'reroll', name: 'Draft Dice', desc: '+1 Free Draft Reroll per run', maxRank: 3, baseCost: 110, stepCost: 95, icon: '◈' },
];

export function getUpgradeCost(def: CampUpgradeDef, currentRank: number): number {
  return def.baseCost + currentRank * def.stepCost;
}

export interface CampBonuses {
  bonusHeroHp: number;
  dmgMult: number;
  speedMult: number;
  magnetRange: number;
  critBonus: number;
  freeRerolls: number;
}

export function computeCampBonuses(ranks: Partial<Record<CampUpgradeId, number>>): CampBonuses {
  return {
    bonusHeroHp: (ranks.max_hp ?? 0) * 30,
    dmgMult: 1 + (ranks.pack_dmg ?? 0) * 0.06,
    speedMult: 1 + (ranks.move_spd ?? 0) * 0.06,
    magnetRange: 175 + (ranks.magnet ?? 0) * 35,
    critBonus: (ranks.crit ?? 0) * 0.03,
    freeRerolls: 1 + (ranks.reroll ?? 0), // 1 baseline + up to 3 bonus
  };
}

export interface DailyQuestProgress {
  id: string;
  label: string;
  target: number;
  progress: number;
  rewardGold: number;
  claimed: boolean;
}

export interface DailyQuestState {
  date: string;
  quests: DailyQuestProgress[];
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDailyQuests(dateStr: string): DailyQuestState {
  return {
    date: dateStr,
    quests: [
      { id: 'q_kills', label: 'Defeat 40 enemies', target: 40, progress: 0, rewardGold: 85, claimed: false },
      { id: 'q_evolve', label: 'Evolve any beast (★2/★3)', target: 1, progress: 0, rewardGold: 95, claimed: false },
      { id: 'q_wave', label: 'Reach Wave or Floor 5', target: 5, progress: 0, rewardGold: 120, claimed: false },
    ],
  };
}
