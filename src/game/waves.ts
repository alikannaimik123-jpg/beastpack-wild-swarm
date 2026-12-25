import type { BiomeId, GameMode, WavePlan } from './types';

function biomeForWave(wave: number): BiomeId {
  if (wave <= 3) return 'meadow';
  if (wave <= 6) return 'frost';
  if (wave <= 9) return 'caldera';
  return 'sanctum';
}

export function getWavePlan(mode: GameMode, wave: number): WavePlan {
  const biome = biomeForWave(wave);

  if (mode === 'tower') {
    const towerFloors: Record<number, { title: string; isBoss?: boolean; bossId?: string; spawns: { defId: string; count: number; delay: number }[] }> = {
      1: { title: 'Floor 1 — Meadow Gate', spawns: [{ defId: 'bone_skirmisher', count: 8, delay: 0.4 }] },
      2: { title: 'Floor 2 — Archer Rampart', spawns: [{ defId: 'bone_skirmisher', count: 7, delay: 0.35 }, { defId: 'crypt_bowman', count: 4, delay: 2.2 }] },
      3: { title: 'Floor 3 — Raider Courtyard', spawns: [{ defId: 'raider_axe', count: 5, delay: 0.5 }, { defId: 'bone_skirmisher', count: 8, delay: 1.8 }] },
      4: { title: 'Floor 4 — Rime Pack', spawns: [{ defId: 'frost_wolf', count: 7, delay: 0.4 }, { defId: 'crypt_bowman', count: 4, delay: 2.4 }] },
      5: {
        title: 'Floor 5 — Gatehouse Titan',
        isBoss: true,
        bossId: 'obsidian_brute',
        spawns: [{ defId: 'obsidian_brute', count: 1, delay: 0.8 }, { defId: 'raider_axe', count: 4, delay: 2.8 }, { defId: 'crypt_bowman', count: 3, delay: 4.5 }],
      },
      6: { title: 'Floor 6 — Spider Gallery', spawns: [{ defId: 'venom_spider', count: 10, delay: 0.35 }, { defId: 'frost_wolf', count: 5, delay: 2.5 }] },
      7: { title: 'Floor 7 — Ash Vanguard', spawns: [{ defId: 'raider_axe', count: 8, delay: 0.4 }, { defId: 'storm_lich', count: 3, delay: 2.2 }] },
      8: { title: 'Floor 8 — Dusk Phalanx', spawns: [{ defId: 'frost_wolf', count: 8, delay: 0.35 }, { defId: 'venom_spider', count: 8, delay: 2.0 }, { defId: 'crypt_bowman', count: 5, delay: 3.6 }] },
      9: { title: 'Floor 9 — Inner Spire', spawns: [{ defId: 'raider_axe', count: 8, delay: 0.35 }, { defId: 'storm_lich', count: 5, delay: 1.8 }, { defId: 'venom_spider', count: 6, delay: 3.5 }] },
      10: {
        title: 'Floor 10 — The Fallen Sanctum',
        isBoss: true,
        bossId: 'eclipse_dragon',
        spawns: [{ defId: 'eclipse_dragon', count: 1, delay: 1.0 }, { defId: 'storm_lich', count: 3, delay: 4.0 }, { defId: 'bone_skirmisher', count: 8, delay: 6.5 }],
      },
    };
    const floor = towerFloors[Math.min(10, wave)] ?? towerFloors[10];
    return {
      wave,
      biome,
      title: floor.title,
      isBoss: Boolean(floor.isBoss),
      bossId: floor.bossId,
      spawns: floor.spawns,
    };
  }

  // Survival mode (Waves 1–10 + Endless 11+)
  if (wave === 5) {
    return {
      wave,
      biome,
      title: 'Wave 5 — Obsidian Brute!',
      isBoss: true,
      bossId: 'obsidian_brute',
      spawns: [
        { defId: 'obsidian_brute', count: 1, delay: 0.8 },
        { defId: 'bone_skirmisher', count: 8, delay: 2.2 },
        { defId: 'crypt_bowman', count: 4, delay: 4.0 },
      ],
    };
  }
  if (wave === 10) {
    return {
      wave,
      biome: 'sanctum',
      title: 'Wave 10 — Eclipse Dragon!',
      isBoss: true,
      bossId: 'eclipse_dragon',
      spawns: [
        { defId: 'eclipse_dragon', count: 1, delay: 1.0 },
        { defId: 'storm_lich', count: 3, delay: 4.0 },
        { defId: 'raider_axe', count: 6, delay: 6.2 },
      ],
    };
  }

  const baseCount = 6 + wave * 2;
  const spawns: { defId: string; count: number; delay: number }[] = [
    { defId: wave <= 3 ? 'bone_skirmisher' : wave <= 6 ? 'frost_wolf' : 'raider_axe', count: Math.round(baseCount * 0.6), delay: 0.3 },
  ];
  if (wave >= 2) spawns.push({ defId: 'raider_axe', count: Math.max(2, Math.floor(wave * 0.8)), delay: 1.8 });
  if (wave >= 3) spawns.push({ defId: 'crypt_bowman', count: Math.max(2, Math.floor(wave * 0.65)), delay: 3.1 });
  if (wave >= 4) spawns.push({ defId: 'venom_spider', count: Math.max(3, Math.floor(wave * 0.7)), delay: 4.2 });
  if (wave >= 7) spawns.push({ defId: 'storm_lich', count: Math.max(2, Math.floor((wave - 4) * 0.7)), delay: 5.0 });

  return {
    wave,
    biome: wave > 10 ? (['meadow', 'frost', 'caldera', 'sanctum'] as BiomeId[])[(wave - 1) % 4] : biome,
    title: wave > 10 ? `Endless Wave ${wave}` : `Wave ${wave}`,
    isBoss: wave > 10 && wave % 5 === 0,
    bossId: wave > 10 && wave % 5 === 0 ? (wave % 10 === 0 ? 'eclipse_dragon' : 'obsidian_brute') : undefined,
    spawns,
  };
}
