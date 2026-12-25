import { createDailyQuests, getTodayKey } from './meta';
import type { MetaSave } from './types';

export const SAVE_KEY = 'beastpack_save_v1';

export function createDefaultSave(): MetaSave {
  return {
    version: 2,
    totalWins: 0,
    totalKills: 0,
    bestSurvivalWave: 0,
    bestTowerFloor: 0,
    goldBank: 0,
    discoveredMonsters: ['pebble_knight', 'twig_archer', 'bone_skirmisher'],
    ownedSkins: ['lantern_ranger'],
    equippedSkinId: 'lantern_ranger',
    ownedPackSkins: ['classic_pack'],
    equippedPackSkinId: 'classic_pack',
    supporterOwned: false,
    campRanks: {},
    dailyQuests: createDailyQuests(getTodayKey()),
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      hapticsEnabled: true,
      autoRally: false,
      reduceMotion: false,
      lowEndMode: false,
      zoomLevel: 1,
    },
  };
}

export function loadSave(): MetaSave {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    const defaults = createDefaultSave();
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<MetaSave>;
    const today = getTodayKey();
    const dailyQuests =
      parsed.dailyQuests && parsed.dailyQuests.date === today
        ? parsed.dailyQuests
        : createDailyQuests(today);
    return {
      ...defaults,
      ...parsed,
      discoveredMonsters: Array.isArray(parsed.discoveredMonsters)
        ? Array.from(new Set([...defaults.discoveredMonsters, ...parsed.discoveredMonsters]))
        : defaults.discoveredMonsters,
      ownedSkins: Array.isArray(parsed.ownedSkins)
        ? Array.from(new Set(['lantern_ranger', ...parsed.ownedSkins]))
        : ['lantern_ranger'],
      equippedSkinId: typeof parsed.equippedSkinId === 'string' ? parsed.equippedSkinId : 'lantern_ranger',
      ownedPackSkins: Array.isArray(parsed.ownedPackSkins)
        ? Array.from(new Set(['classic_pack', ...parsed.ownedPackSkins]))
        : ['classic_pack'],
      equippedPackSkinId: typeof parsed.equippedPackSkinId === 'string' ? parsed.equippedPackSkinId : 'classic_pack',
      supporterOwned: Boolean(parsed.supporterOwned),
      campRanks: parsed.campRanks ?? {},
      dailyQuests,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
        zoomLevel:
          typeof parsed.settings?.zoomLevel === 'number'
            ? Math.max(0.7, Math.min(1.45, parsed.settings.zoomLevel))
            : 1,
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: MetaSave): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* Safe fallback for private mode */
  }
}
