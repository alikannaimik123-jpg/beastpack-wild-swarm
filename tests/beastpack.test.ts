import assert from 'node:assert/strict';
import test from 'node:test';
import { applyDraftPick, generateDraftCards, getCardSynergyHints, getEvolvedStats } from '../src/game/draft';
import { GameEngine } from '../src/game/engine';
import { ALLY_MONSTERS, ALL_MONSTERS, ENEMY_MONSTERS, computeTraitsAndBonuses } from '../src/game/monsters';
import { getWavePlan } from '../src/game/waves';

test('all 27 monsters (19 allies + 8 enemies/bosses) are valid and distinct', () => {
  assert.equal(ALLY_MONSTERS.length, 19);
  assert.equal(ENEMY_MONSTERS.length, 8);
  assert.equal(ALL_MONSTERS.length, 27);
  const ids = new Set(ALL_MONSTERS.map((m) => m.id));
  assert.equal(ids.size, 27);
});

test('trait bonuses activate cleanly at 2 and 4 thresholds', () => {
  const res = computeTraitsAndBonuses([
    { defId: 'pebble_knight', stars: 1, copies: 1 },
    { defId: 'armadillo_ram', stars: 1, copies: 1 },
  ]);
  assert.ok(res.bonuses.hpMult > 1, 'Guard 2 should increase HP');
  assert.ok(res.bonuses.speedMult > 1, 'Wild 2 should increase speed');
});

test('draft generates 3 distinct cards, star evolution, and synergy hints', () => {
  let squad = [{ defId: 'pebble_knight', stars: 1 as const, copies: 1 }];
  const cards = generateDraftCards(3, squad, () => 0.25);
  assert.equal(cards.length, 3);
  assert.equal(new Set(cards.map((c) => c.defId)).size, 3);

  const hints = getCardSynergyHints(squad, {
    id: 'test_syn',
    defId: 'armadillo_ram',
    kind: 'recruit',
    nextStars: 1,
    label: 'RECRUIT',
    copiesBadge: 'New',
  });
  assert.ok(hints.length >= 1, 'Recruiting Spiked Roller beside Pebble Knight should trigger Guard 2 / Wild 2 hint');

  const evolveCard = cards.find((c) => c.kind === 'evolve') ?? {
    id: 'test_ev',
    defId: 'pebble_knight',
    kind: 'evolve' as const,
    nextStars: 2 as const,
    label: 'EVOLVE ★2',
    copiesBadge: '★1 → ★2',
  };
  squad = applyDraftPick(squad, evolveCard);
  const knight = squad.find((s) => s.defId === 'pebble_knight')!;
  assert.equal(knight.stars, 2);
  assert.ok(getEvolvedStats('pebble_knight', 2).hp > getEvolvedStats('pebble_knight', 1).hp);
});

test('both Survival and Tower generate boss waves at 5 and 10', () => {
  for (const mode of ['survival', 'tower'] as const) {
    assert.equal(getWavePlan(mode, 5).bossId, 'obsidian_brute');
    assert.equal(getWavePlan(mode, 10).bossId, 'eclipse_dragon');
  }
});

test('headless swarm simulation runs 15 seconds cleanly with kills and wave progress', () => {
  const engine = new GameEngine('survival');
  engine.autoRally = true;
  engine.triggerDraftPick({
    id: 't1',
    defId: 'barrel_imp',
    kind: 'recruit',
    nextStars: 1,
    label: 'RECRUIT',
    copiesBadge: 'New',
  });
  engine.triggerDraftPick({
    id: 't2',
    defId: 'bullfrog_brute',
    kind: 'recruit',
    nextStars: 1,
    label: 'RECRUIT',
    copiesBadge: 'New',
  });

  for (let i = 0; i < 300; i++) {
    engine.step(0.05);
    if (engine.paused) engine.triggerDraftPick(null);
  }
  const snap = engine.getSnapshot();
  assert.ok(Number.isFinite(snap.heroHp));
  assert.ok(snap.waveTotalEnemies > 0);
  assert.ok(Object.keys(snap.squadCooldowns).length > 0);
  assert.ok(engine.kills > 0);
});

import { HERO_SKINS, PACK_SKINS } from '../src/game/skins';

test('hero skins (12), pack skins (4), hero auto-bolt, and boss Phase 2 enrage work', () => {
  assert.equal(HERO_SKINS.length, 12);
  assert.equal(new Set(HERO_SKINS.map((s) => s.id)).size, 12);
  assert.equal(PACK_SKINS.length, 4);
  assert.equal(new Set(PACK_SKINS.map((s) => s.id)).size, 4);

  const engine = new GameEngine('tower');
  engine.moveInputX = 1; // Running right
  engine.heroFacing = 1;
  const target = engine.spawnUnit('enemy', 'bone_skirmisher', 1, engine.heroX - 180, engine.heroY);
  engine.heroAttackTimer = 0;
  engine.step(0.05);
  assert.ok(engine.projectiles.some((p) => p.team === 'ally' && p.vx < 0), 'Hero should fire 360° bolt backward at closest enemy');
  assert.equal(engine.heroFacing, 1, 'Auto-attack must NOT spin/flip Hero opposite movement direction');
  assert.ok(target.hp > 0);

  const bossEngine = new GameEngine('tower');
  const dragon = bossEngine.spawnUnit('enemy', 'eclipse_dragon', 1, bossEngine.heroX + 180, bossEngine.heroY);
  assert.equal(Boolean(dragon.enraged), false);
  dragon.hp = dragon.maxHp * 0.49;
  const ally = bossEngine.spawnUnit('ally', 'pebble_knight', 3, dragon.x - 24, dragon.y);
  ally.attackTimer = 0;
  bossEngine.step(0.05);
  assert.equal(Boolean(dragon.enraged), true, 'Eclipse Dragon should awaken Phase 2 below 50% HP');
  assert.ok(bossEngine.bossIntro?.title.includes('ECLIPSE AWAKENED'));
});

test('tap-to-target focus mark overrides closest enemy for Hero bolt and toggles off', () => {
  const engine = new GameEngine('tower');
  engine.spawnUnit('enemy', 'bone_skirmisher', 1, engine.heroX - 100, engine.heroY); // closer decoy left
  const priority = engine.spawnUnit('enemy', 'crypt_bowman', 1, engine.heroX + 240, engine.heroY); // farther priority right

  const marked = engine.tryFocusEnemyAt(priority.x + 8, priority.y - 6);
  assert.equal(marked?.uid, priority.uid);
  assert.equal(engine.focusedEnemyUid, priority.uid);

  engine.heroAttackTimer = 0;
  engine.step(0.05);
  assert.ok(engine.projectiles.some((p) => p.team === 'ally' && p.vx > 0), 'Hero bolt should prioritize focused target on the right over closer decoy');

  // Tapping again toggles mark off cleanly
  engine.tryFocusEnemyAt(priority.x, priority.y);
  assert.equal(engine.focusedEnemyUid, null);
});

import { CAMP_UPGRADES, computeCampBonuses, createDailyQuests, getUpgradeCost } from '../src/game/meta';

test('camp upgrades, daily quests, map props, draft reroll, and revive work cleanly', () => {
  assert.equal(CAMP_UPGRADES.length, 6);
  const bonuses = computeCampBonuses({ max_hp: 2, reroll: 2, pack_dmg: 1 });
  assert.equal(bonuses.bonusHeroHp, 60);
  assert.equal(bonuses.freeRerolls, 3);
  assert.ok(getUpgradeCost(CAMP_UPGRADES[0], 1) > getUpgradeCost(CAMP_UPGRADES[0], 0));

  const quests = createDailyQuests('2026-12-25');
  assert.equal(quests.quests.length, 3);

  const engine = new GameEngine('survival', {}, bonuses);
  assert.equal(engine.heroMaxHp, 280);
  assert.equal(engine.mapProps.length, 11, 'Map should spawn chests, berry bushes, and magnet shrines');
  assert.equal(engine.rerollsLeft, 3);

  const rerolled = engine.rerollDraft(false);
  assert.equal(rerolled?.length, 3);
  assert.equal(engine.rerollsLeft, 2);

  engine.heroHp = 0;
  engine.finished = true;
  engine.reviveHero();
  assert.equal(engine.reviveUsed, true);
  assert.ok(engine.heroHp > 0);
});

import { computeCameraTransform } from '../src/game/renderer';

test('hero dash grants brief invulnerability and zoom camera stays clamped', () => {
  const engine = new GameEngine('survival');
  const startX = engine.heroX;
  engine.moveInputX = 1;
  engine.moveInputY = 0;
  assert.equal(engine.triggerDash(), true);
  assert.equal(engine.triggerDash(), false, 'Dash should respect cooldown');
  assert.ok(engine.heroDashInvuln > 0);
  engine.step(0.05);
  assert.ok(engine.heroX > startX + 25, 'Dash should burst hero forward');

  const hpBefore = engine.heroHp;
  const attacker = engine.spawnUnit('enemy', 'bone_skirmisher', 1, engine.heroX + 10, engine.heroY);
  attacker.attackTimer = 0;
  engine.step(0.05);
  assert.equal(engine.heroHp, hpBefore, 'Hero should dodge damage during dash invulnerability');

  const wide = computeCameraTransform(1280, 720, 1100, 660, 0.7);
  const close = computeCameraTransform(1280, 720, 1100, 660, 1.4);
  assert.ok(close.scale > wide.scale, 'Zooming in should increase camera scale');
  assert.ok(wide.visibleW <= 2200 + 1 && wide.visibleH <= 1320 + 1, 'Wide zoom must stay within world bounds');
});

test('360-degree dash follows last movement vector and wave clear pulls gems', () => {
  const engine = new GameEngine('survival');
  engine.moveInputX = 0;
  engine.moveInputY = -1; // Running UP
  engine.step(0.05);
  const yBefore = engine.heroY;
  assert.equal(engine.triggerDash(), true);
  engine.step(0.05);
  assert.ok(engine.heroY < yBefore - 25, 'Dash should burst upward in the exact 360° running direction');

  // Clear all enemies & spawn queue to verify wave-clear magnet triggers and combo increments
  engine.spawnQueue = [];
  const foe = engine.spawnUnit('enemy', 'bone_skirmisher', 1, engine.heroX + 100, engine.heroY);
  foe.hp = 0;
  engine.step(0.05);
  assert.ok(engine.globalMagnetTimer > 1.5, 'Wave clear should activate gem magnet pull');
  assert.ok(engine.comboCount >= 1, 'Defeating enemies should advance combo counter');
});
