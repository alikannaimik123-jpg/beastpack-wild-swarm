import { ALLY_MONSTERS, TRAIT_LIST, computeTraitsAndBonuses, getMonsterDef } from './monsters';
import type { DraftCard, Rarity, SquadEntry } from './types';

export interface TraitPreviewHint {
  trait: string;
  label: string;
  color: string;
  isUpgrade: boolean;
}

/** Returns trait threshold unlocks that picking this card would immediately trigger. */
export function getCardSynergyHints(squad: readonly SquadEntry[], card: DraftCard): TraitPreviewHint[] {
  if (card.kind === 'evolve') return [];
  const before = new Map(computeTraitsAndBonuses(squad).activeTraits.map((t) => [t.trait, t.tier]));
  const after = computeTraitsAndBonuses(applyDraftPick(squad, card)).activeTraits;
  const hints: TraitPreviewHint[] = [];
  for (const t of after) {
    const prevTier = before.get(t.trait) ?? 0;
    if (t.tier > prevTier) {
      const meta = TRAIT_LIST.find((x) => x.trait === t.trait)!;
      hints.push({
        trait: t.trait,
        label: `Triggers ${meta.name} ${t.tier === 2 ? meta.thresholds[1] : meta.thresholds[0]}! (${t.tier === 2 ? meta.desc4 : meta.desc2})`,
        color: meta.color,
        isUpgrade: true,
      });
    }
  }
  return hints;
}

function rollRarity(level: number, r: number): Rarity {
  if (level <= 2) {
    if (r < 0.65) return 'common';
    if (r < 0.92) return 'rare';
    return 'epic';
  }
  if (level <= 5) {
    if (r < 0.36) return 'common';
    if (r < 0.7) return 'rare';
    if (r < 0.93) return 'epic';
    return 'legendary';
  }
  if (r < 0.2) return 'common';
  if (r < 0.5) return 'rare';
  if (r < 0.8) return 'epic';
  return 'legendary';
}

export function generateDraftCards(
  level: number,
  squad: readonly SquadEntry[],
  rng: () => number = Math.random,
): DraftCard[] {
  const squadMap = new Map<string, SquadEntry>();
  for (const s of squad) squadMap.set(s.defId, s);

  // Exclude already maxed (3★) units from showing up again
  const eligible = ALLY_MONSTERS.filter((m) => (squadMap.get(m.id)?.stars ?? 0) < 3);
  const picked = new Set<string>();
  const cards: DraftCard[] = [];

  for (let i = 0; i < 3; i++) {
    const ownedUpgrades = eligible.filter((m) => squadMap.has(m.id) && !picked.has(m.id));
    let chosenDef = null;

    // Give a juicy ~40% chance per slot to offer an evolution upgrade once player owns beasts
    if (ownedUpgrades.length > 0 && rng() < 0.4) {
      chosenDef = ownedUpgrades[Math.floor(rng() * ownedUpgrades.length)];
    } else {
      const targetRarity = rollRarity(level, rng());
      const pool = eligible.filter((m) => m.rarity === targetRarity && !picked.has(m.id));
      const fallback = eligible.filter((m) => !picked.has(m.id));
      const finalPool = pool.length > 0 ? pool : fallback.length > 0 ? fallback : ALLY_MONSTERS;
      chosenDef = finalPool[Math.floor(rng() * finalPool.length)];
    }

    picked.add(chosenDef.id);
    const existing = squadMap.get(chosenDef.id);
    const nextStars = (existing ? Math.min(3, existing.stars + 1) : 1) as 1 | 2 | 3;
    const count = chosenDef.squadCount ?? 1;

    cards.push({
      id: `card_${level}_${i}_${chosenDef.id}`,
      defId: chosenDef.id,
      kind: existing ? 'evolve' : 'recruit',
      nextStars,
      label: existing ? `EVOLVE ★${nextStars}` : 'RECRUIT',
      copiesBadge: existing
        ? `Upgrade from ★${existing.stars} → ★${nextStars}`
        : count > 1
          ? `New Pack (×${count})`
          : 'New Beast',
    });
  }

  return cards;
}

export function applyDraftPick(squad: readonly SquadEntry[], card: DraftCard): SquadEntry[] {
  const existing = squad.find((s) => s.defId === card.defId);
  if (existing) {
    return squad.map((s) =>
      s.defId === card.defId
        ? {
            ...s,
            stars: Math.min(3, s.stars + 1) as 1 | 2 | 3,
            copies: s.copies + 1,
          }
        : s,
    );
  }
  return [...squad, { defId: card.defId, stars: 1, copies: 1 }];
}

export function getEvolvedStats(defId: string, stars: 1 | 2 | 3) {
  const def = getMonsterDef(defId);
  const hpMult = stars === 1 ? 1 : stars === 2 ? 1.55 : 2.3;
  const dmgMult = stars === 1 ? 1 : stars === 2 ? 1.45 : 2.05;
  return {
    hp: Math.round(def.hp * hpMult),
    damage: Math.round(def.damage * dmgMult),
    cooldown: +(def.attackCooldown * (stars === 3 ? 0.85 : stars === 2 ? 0.92 : 1)).toFixed(2),
  };
}
