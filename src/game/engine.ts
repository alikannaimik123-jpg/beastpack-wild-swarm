import { applyDraftPick, generateDraftCards, getEvolvedStats } from './draft';
import { computeCampBonuses, type CampBonuses } from './meta';
import {
  BIOME_META,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  computeTraitsAndBonuses,
  getMonsterDef,
} from './monsters';
import { getHeroSkin } from './skins';
import type {
  ActiveTraitState,
  ArmyBonuses,
  BiomeId,
  DraftCard,
  GameMode,
  HudSnapshot,
  MapProp,
  SimBeamLine,
  SimFloatText,
  SimGem,
  SimHazard,
  SimParticle,
  SimProjectile,
  SimUnit,
  SpotlightBanner,
  SquadEntry,
  WavePlan,
} from './types';
import { getWavePlan } from './waves';

export type SfxKind =
  | 'hit'
  | 'arrow'
  | 'zap'
  | 'fire'
  | 'boom'
  | 'croak'
  | 'burrow'
  | 'frost'
  | 'heal'
  | 'gem'
  | 'levelup'
  | 'boss'
  | 'victory'
  | 'defeat'
  | 'evolve';

export interface EngineCallbacks {
  onSfx?: (kind: SfxKind) => void;
  onDraftReady?: (cards: DraftCard[], level: number) => void;
  onVictory?: (snapshot: HudSnapshot) => void;
  onDefeat?: (snapshot: HudSnapshot) => void;
  onDiscover?: (defIds: string[]) => void;
  onEvolve?: () => void;
  onWave?: (wave: number) => void;
}

export class GameEngine {
  public mode: GameMode;
  public wave = 1;
  public maxWaves = 10;
  public biome: BiomeId = 'meadow';
  public wavePlan: WavePlan;
  public waveElapsed = 0;
  public elapsed = 0;
  public spawnQueue: { defId: string; timer: number }[] = [];
  public waveTotalEnemies = 0;

  public heroX = WORLD_WIDTH * 0.46;
  public heroY = WORLD_HEIGHT * 0.5;
  public heroFacing: 1 | -1 = 1;
  private heroTurnCooldown = 0;
  public heroHp = 220;
  public heroMaxHp = 220;
  public heroPhase = 0;
  public heroHitFlash = 0;
  public heroSkinId = 'lantern_ranger';
  public packSkinId = 'classic_pack';
  public heroRallyTimer = 6.5;
  public heroAttackTimer = 0.7;
  public heroAttackAnim = 0;
  public heroDashCooldown = 4.0;
  public heroDashTimer = 0;
  public heroDashActiveTimer = 0;
  public heroDashInvuln = 0;
  private heroDashVx = 0;
  private heroDashVy = 0;
  public lastMoveDirX = 1;
  public lastMoveDirY = 0;
  public comboCount = 0;
  private comboTimer = 0;
  public lowEndMode = false;
  public focusedEnemyUid: number | null = null;
  public campBonuses: CampBonuses = computeCampBonuses({});
  public mapProps: MapProp[] = [];
  public globalMagnetTimer = 0;
  public rerollsLeft = 1;
  public adRerollUsed = false;
  public reviveUsed = false;
  public evolvesDone = 0;
  private trailTimer = 0;

  public level = 1;
  public xp = 0;
  public xpToNext = 38;
  public gold = 0;
  public kills = 0;
  public pendingDrafts = 0;
  public finished = false;
  public isEndless = false;

  public squad: SquadEntry[] = [];
  public activeTraits: ActiveTraitState[] = [];
  public bonuses: ArmyBonuses = computeTraitsAndBonuses([]).bonuses;

  public units: SimUnit[] = [];
  public projectiles: SimProjectile[] = [];
  public gems: SimGem[] = [];
  public particles: SimParticle[] = [];
  public floatTexts: SimFloatText[] = [];
  public hazards: SimHazard[] = [];
  public beams: SimBeamLine[] = [];

  public spotlight: SpotlightBanner | null = null;
  public bossIntro: { title: string; subtitle: string; ttl: number } | null = null;
  public waveBanner: string | null = null;
  public waveBannerTimer = 0;
  public screenShake = 0;
  public lightningFlash = 0;

  public moveInputX = 0;
  public moveInputY = 0;
  public autoRally = false;
  public speedMult: 1 | 2 = 1;
  public paused = false;

  private uidCounter = 1;
  private callbacks: EngineCallbacks;
  private waveClearDelay = 0;
  private discoveredIds = new Set<string>();

  constructor(mode: GameMode, callbacks: EngineCallbacks = {}, campBonuses?: CampBonuses) {
    this.mode = mode;
    this.callbacks = callbacks;
    this.wavePlan = getWavePlan(mode, 1);
    if (campBonuses) this.campBonuses = campBonuses;
    this.heroMaxHp = 220 + this.campBonuses.bonusHeroHp;
    this.heroHp = this.heroMaxHp;
    this.rerollsLeft = this.campBonuses.freeRerolls;

    // Balanced starter pack: Pebble Knight + Twig Archers (x2)
    this.squad = [
      { defId: 'pebble_knight', stars: 1, copies: 1 },
      { defId: 'twig_archer', stars: 1, copies: 1 },
    ];
    this.recomputeBonuses();
    this.spawnMapProps();
    this.spawnFullSquad();
    this.startWave(1);
  }

  public spawnMapProps() {
    this.mapProps = [];
    const kinds: MapProp['kind'][] = [
      'chest', 'chest', 'chest', 'chest', 'chest',
      'berry_bush', 'berry_bush', 'berry_bush', 'berry_bush',
      'magnet_shrine', 'magnet_shrine',
    ];
    for (const kind of kinds) {
      let x = 200 + Math.random() * (WORLD_WIDTH - 400);
      let y = 180 + Math.random() * (WORLD_HEIGHT - 360);
      if (Math.hypot(x - this.heroX, y - this.heroY) < 210) {
        x = Math.min(WORLD_WIDTH - 160, x + 360);
      }
      this.mapProps.push({ id: this.nextId(), kind, x, y, used: false });
    }
  }

  private recomputeBonuses() {
    const res = computeTraitsAndBonuses(this.squad);
    this.activeTraits = res.activeTraits;
    this.bonuses = {
      ...res.bonuses,
      dmgMult: res.bonuses.dmgMult * this.campBonuses.dmgMult,
      speedMult: res.bonuses.speedMult * this.campBonuses.speedMult,
      critChance: Math.min(0.85, res.bonuses.critChance + this.campBonuses.critBonus),
    };
  }

  private nextId() {
    return this.uidCounter++;
  }

  private markDiscovered(defId: string) {
    if (!this.discoveredIds.has(defId)) {
      this.discoveredIds.add(defId);
      this.callbacks.onDiscover?.([defId]);
    }
  }

  public getAliveAllies(): SimUnit[] {
    return this.units.filter((u) => u.team === 'ally' && u.hp > 0);
  }

  public getAliveEnemies(): SimUnit[] {
    return this.units.filter((u) => u.team === 'enemy' && u.hp > 0);
  }

  public spawnFullSquad() {
    // Keep surviving allies healed modestly; respawn any missing beasts at wave start
    const existingByDef = new Map<string, SimUnit[]>();
    for (const u of this.units) {
      if (u.team === 'ally' && u.hp > 0) {
        const arr = existingByDef.get(u.defId) ?? [];
        arr.push(u);
        existingByDef.set(u.defId, arr);
      }
    }

    for (const entry of this.squad) {
      this.markDiscovered(entry.defId);
      const def = getMonsterDef(entry.defId);
      const targetCount = (def.squadCount ?? 1) + (entry.stars === 3 ? 1 : 0);
      const current = existingByDef.get(entry.defId) ?? [];
      const evolved = getEvolvedStats(entry.defId, entry.stars);
      const maxHp = Math.round(evolved.hp * this.bonuses.hpMult);
      const dmg = Math.round(evolved.damage * this.bonuses.dmgMult);

      // Update surviving beasts to latest stars/bonuses
      for (const u of current) {
        u.stars = entry.stars;
        u.maxHp = maxHp;
        u.hp = Math.min(maxHp, u.hp + Math.round(maxHp * 0.45));
        u.damage = dmg;
        u.attackCooldown = evolved.cooldown / this.bonuses.hasteMult;
        u.speed = def.speed * this.bonuses.speedMult;
      }

      for (let i = current.length; i < targetCount; i++) {
        this.spawnUnit('ally', entry.defId, entry.stars, this.heroX + (Math.random() - 0.5) * 140, this.heroY + (Math.random() - 0.5) * 120);
      }
    }
  }

  public spawnUnit(
    team: 'ally' | 'enemy',
    defId: string,
    stars: 1 | 2 | 3,
    x: number,
    y: number,
  ): SimUnit {
    const def = getMonsterDef(defId);
    this.markDiscovered(defId);

    let maxHp = def.hp;
    let dmg = def.damage;
    let atkCd = def.attackCooldown;
    let spd = def.speed;

    if (team === 'ally') {
      const ev = getEvolvedStats(defId, stars);
      maxHp = Math.round(ev.hp * this.bonuses.hpMult);
      dmg = Math.round(ev.damage * this.bonuses.dmgMult);
      atkCd = ev.cooldown / this.bonuses.hasteMult;
      spd = def.speed * this.bonuses.speedMult;
    } else {
      const scale = 1 + (this.wave - 1) * (def.isBoss ? 0.14 : 0.18);
      maxHp = Math.round(def.hp * scale * (this.isEndless ? 1.15 : 1));
      dmg = Math.round(def.damage * (1 + (this.wave - 1) * 0.09));
    }

    const clampedX = Math.max(60, Math.min(WORLD_WIDTH - 60, x));
    const clampedY = Math.max(85, Math.min(WORLD_HEIGHT - 65, y));

    const unit: SimUnit = {
      uid: this.nextId(),
      defId,
      team,
      stars,
      x: clampedX,
      y: clampedY,
      vx: 0,
      vy: 0,
      facing: team === 'ally' ? 1 : -1,
      hp: maxHp,
      maxHp,
      damage: dmg,
      speed: spd,
      range: def.range,
      radius: def.radius * (stars === 3 ? 1.16 : stars === 2 ? 1.07 : 1),
      attackTimer: Math.random() * 0.4,
      attackCooldown: atkCd,
      skillTimer: Math.max(0.6, def.skillCooldown * (0.35 + Math.random() * 0.35)),
      skillCooldown: def.skillCooldown,
      hitFlash: 0,
      squash: 0,
      attackAnim: 0,
      phase: Math.random() * Math.PI * 2,
      stunTimer: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      poisonTimer: 0,
      poisonDps: 0,
      isBoss: Boolean(def.isBoss),
      state: 'normal',
      stateTimer: 0,
      targetX: clampedX,
      targetY: clampedY,
      shotCounter: 0,
      shield: 0,
    };
    this.units.push(unit);
    return unit;
  }

  public startWave(wave: number) {
    this.wave = wave;
    this.wavePlan = getWavePlan(this.mode, wave);
    this.biome = this.wavePlan.biome;
    this.waveElapsed = 0;
    this.waveClearDelay = 0;
    this.waveBanner = this.wavePlan.title;
    this.waveBannerTimer = 2.8;

    this.spawnQueue = [];
    for (const group of this.wavePlan.spawns) {
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({
          defId: group.defId,
          timer: group.delay + i * (group.defId === this.wavePlan.bossId ? 0.5 : 0.34),
        });
      }
    }
    this.waveTotalEnemies = this.spawnQueue.length;

    if (this.wavePlan.isBoss && this.wavePlan.bossId) {
      const boss = getMonsterDef(this.wavePlan.bossId);
      this.bossIntro = {
        title: boss.name.toUpperCase(),
        subtitle: boss.tagline,
        ttl: 3.1,
      };
      this.lightningFlash = boss.id === 'eclipse_dragon' ? 0.9 : 0.4;
      this.callbacks.onSfx?.('boss');
    }

    if (wave > 1) {
      this.spawnFullSquad();
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + 35);
      if (wave === 4 || wave === 7 || wave === 10) this.spawnMapProps();
    }
    this.callbacks.onWave?.(wave);
  }

  public rerollDraft(viaAd = false): DraftCard[] | null {
    if (viaAd) {
      if (this.adRerollUsed) return null;
      this.adRerollUsed = true;
    } else {
      if (this.rerollsLeft <= 0) return null;
      this.rerollsLeft -= 1;
    }
    this.callbacks.onSfx?.('gem');
    return generateDraftCards(this.level, this.squad);
  }

  public reviveHero() {
    if (this.reviveUsed) return;
    this.reviveUsed = true;
    this.finished = false;
    this.paused = false;
    this.heroHp = Math.round(this.heroMaxHp * 0.65);
    this.burstParticles(this.heroX, this.heroY, '#6ef2b4', 28, true);
    for (const foe of this.getAliveEnemies()) {
      const d = Math.hypot(foe.x - this.heroX, foe.y - this.heroY);
      if (d < 220) {
        foe.x = Math.max(60, Math.min(WORLD_WIDTH - 60, foe.x + ((foe.x - this.heroX) / (d || 1)) * 120));
        foe.stunTimer = 1.4;
      }
    }
    this.callbacks.onSfx?.('evolve');
  }

  public triggerDraftPick(card: DraftCard | null) {
    if (card) {
      const def = getMonsterDef(card.defId);
      this.squad = applyDraftPick(this.squad, card);
      this.recomputeBonuses();
      this.spawnFullSquad();
      this.markDiscovered(card.defId);

      if (card.kind === 'evolve') {
        this.evolvesDone += 1;
        this.callbacks.onEvolve?.();
        this.callbacks.onSfx?.('evolve');
      } else {
        this.callbacks.onSfx?.('gem');
      }
      // Subtle Pack-button toast/pulse only (no center-screen popup blocking dodging!)
      this.spotlight = {
        id: this.nextId(),
        defId: def.id,
        name: def.name,
        tagline: card.kind === 'evolve' ? `★${card.nextStars}` : '+NEW',
        accentColor: def.accentColor,
        ttl: 2.4,
        maxTtl: 2.4,
      };
      this.burstParticles(this.heroX, this.heroY, def.accentColor, 14, true);
    } else {
      // Skip bonus: heal + gold!
      this.gold += 15;
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + 45);
      for (const a of this.getAliveAllies()) {
        a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.2));
      }
      this.spawnFloat(this.heroX, this.heroY - 35, '+15g & HEAL!', '#7ef2b8', true);
    }

    this.pendingDrafts = Math.max(0, this.pendingDrafts - 1);
    if (this.pendingDrafts > 0) {
      const nextCards = generateDraftCards(this.level, this.squad);
      this.callbacks.onDraftReady?.(nextCards, this.level);
    } else {
      this.paused = false;
    }
  }

  public continueEndless() {
    this.isEndless = true;
    this.finished = false;
    this.paused = false;
    this.startWave(this.maxWaves + 1);
  }

  public step(rawDt: number) {
    if (this.paused || this.finished) return;
    const dt = Math.min(0.05, Math.max(0, rawDt)) * this.speedMult;

    this.elapsed += dt;
    this.waveElapsed += dt;
    this.heroPhase += dt * 7;
    this.heroHitFlash = Math.max(0, this.heroHitFlash - dt * 4);
    this.heroAttackAnim = Math.max(0, this.heroAttackAnim - dt * 5);
    this.screenShake = Math.max(0, this.screenShake - dt * 2.5);
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 1.4);
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
      if (this.waveBannerTimer <= 0) this.waveBanner = null;
    }
    if (this.spotlight) {
      this.spotlight.ttl -= dt;
      if (this.spotlight.ttl <= 0) this.spotlight = null;
    }
    if (this.bossIntro) {
      this.bossIntro.ttl -= dt;
      if (this.bossIntro.ttl <= 0) this.bossIntro = null;
    }

    // 1. Drain spawn queue
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      this.spawnQueue[i].timer -= dt;
      if (this.spawnQueue[i].timer <= 0) {
        const { defId } = this.spawnQueue.splice(i, 1)[0];
        const isBoss = Boolean(getMonsterDef(defId).isBoss);
        const angle = (Math.random() - 0.5) * Math.PI * 1.45;
        const dist = isBoss ? 480 : 390 + Math.random() * 190;
        const sx = Math.max(90, Math.min(WORLD_WIDTH - 90, this.heroX + Math.cos(angle) * dist));
        const sy = Math.max(110, Math.min(WORLD_HEIGHT - 90, this.heroY + Math.sin(angle) * dist));
        this.spawnUnit('enemy', defId, 1, sx, sy);
      }
    }

    // 2. Move Hero Commander
    this.updateHero(dt);

    // 3. Update Units (AI, movement, flocking separation, attacks & signature skills)
    this.updateUnits(dt);

    // 4. Update Projectiles, Hazards, Gems, Beams, Particles, Floating Text
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateGems(dt);
    this.updateEffects(dt);

    // 5. Cleanup dead units & check Victory/Defeat/Wave Advance
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.hp <= 0) {
        this.handleUnitDeath(u);
        this.units.splice(i, 1);
      }
    }

    if (this.heroHp <= 0) {
      this.heroHp = 0;
      this.finished = true;
      this.callbacks.onSfx?.('defeat');
      this.callbacks.onDefeat?.(this.getSnapshot());
      return;
    }

    // Advance wave when queue empty & all enemies defeated
    const remainingEnemies = this.getAliveEnemies().length + this.spawnQueue.length;
    if (remainingEnemies === 0) {
      // Auto-pull leftover XP gems toward the Hero at wave clear!
      if (this.waveClearDelay === 0) {
        this.globalMagnetTimer = Math.max(this.globalMagnetTimer, 2.2);
      }
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= 1.1) {
        if (!this.isEndless && this.wave >= this.maxWaves) {
          this.finished = true;
          this.callbacks.onSfx?.('victory');
          this.callbacks.onVictory?.(this.getSnapshot());
        } else {
          // Bonus draft choice after beating major bosses!
          if (this.wave % 5 === 0) {
            this.gainXp(this.xpToNext);
          }
          this.startWave(this.wave + 1);
        }
      }
    }
  }

  private updateHero(dt: number) {
    let ix = this.moveInputX;
    let iy = this.moveInputY;

    if (this.autoRally && Math.hypot(ix, iy) < 0.08) {
      // Gently steer toward nearby gems, away from enemy swarms/hazards
      let gx = 0;
      let gy = 0;
      let bestGemDist = 260;
      for (const g of this.gems) {
        const d = Math.hypot(g.x - this.heroX, g.y - this.heroY);
        if (d < bestGemDist) {
          bestGemDist = d;
          gx = g.x - this.heroX;
          gy = g.y - this.heroY;
        }
      }
      const nearestEnemy = this.findNearest(this.heroX, this.heroY, 'enemy');
      const enemyDist = nearestEnemy ? Math.hypot(nearestEnemy.x - this.heroX, nearestEnemy.y - this.heroY) : Infinity;
      if (nearestEnemy && enemyDist < 140) {
        gx = this.heroX - nearestEnemy.x;
        gy = this.heroY - nearestEnemy.y;
      } else if (bestGemDist === 260 && enemyDist > 210) {
        gx = WORLD_WIDTH * 0.46 - this.heroX;
        gy = WORLD_HEIGHT * 0.5 - this.heroY;
      }
      const len = Math.hypot(gx, gy);
      if (len > 36) {
        ix = gx / len;
        iy = gy / len;
      }
    }

    const moveLen = Math.hypot(ix, iy);
    if (moveLen > 0.12) {
      this.lastMoveDirX = ix / moveLen;
      this.lastMoveDirY = iy / moveLen;
    }

    this.heroDashTimer = Math.max(0, this.heroDashTimer - dt);
    this.heroDashInvuln = Math.max(0, this.heroDashInvuln - dt);
    if (this.heroDashActiveTimer > 0) {
      this.heroDashActiveTimer = Math.max(0, this.heroDashActiveTimer - dt);
      this.heroX += this.heroDashVx * dt;
      this.heroY += this.heroDashVy * dt;
    } else {
      const heroSpd = 210 * this.campBonuses.speedMult;
      this.heroX += ix * heroSpd * dt;
      this.heroY += iy * heroSpd * dt;
    }
    this.heroX = Math.max(85, Math.min(WORLD_WIDTH - 85, this.heroX));
    this.heroY = Math.max(105, Math.min(WORLD_HEIGHT - 80, this.heroY));
    this.globalMagnetTimer = Math.max(0, this.globalMagnetTimer - dt);

    // Smooth facing with deadzone & turn cooldown so the Hero never spins/jitters
    const isMoving = Math.hypot(ix, iy) > 0.1 || this.heroDashActiveTimer > 0;

    // Skin walking particle trail (pink petals, golden motes, frost sparks, void dust!)
    if (isMoving && !this.lowEndMode && this.particles.length < 75) {
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = 0.09;
        const skin = getHeroSkin(this.heroSkinId);
        this.particles.push({
          x: this.heroX - this.heroFacing * 10 + (Math.random() - 0.5) * 12,
          y: this.heroY + 14 + (Math.random() - 0.5) * 6,
          vx: -ix * 25 + (Math.random() - 0.5) * 16,
          vy: -14 - Math.random() * 14,
          size: 3 + Math.random() * 2.5,
          color: skin.glowColor,
          ttl: 0.48,
          maxTtl: 0.48,
        });
      }
    }

    // Collect open-map interactables (Treasure Chests, Berry Bushes, Magnet Shrines!)
    for (const prop of this.mapProps) {
      if (prop.used) continue;
      if (Math.hypot(prop.x - this.heroX, prop.y - this.heroY) < 48) {
        prop.used = true;
        if (prop.kind === 'chest') {
          const bonus = 18 + this.wave * 4;
          this.gold += bonus;
          this.burstParticles(prop.x, prop.y, '#ffe066', 16, true);
          this.spawnFloat(prop.x, prop.y - 26, `+${bonus}g!`, '#ffe066', true);
          for (let i = 0; i < 3; i++) {
            this.gems.push({
              id: this.nextId(),
              kind: 'xp',
              x: prop.x + (Math.random() - 0.5) * 32,
              y: prop.y + (Math.random() - 0.5) * 28,
              vx: (Math.random() - 0.5) * 100,
              vy: (Math.random() - 0.5) * 100,
              value: 14,
              ttl: 20,
            });
          }
          this.callbacks.onSfx?.('evolve');
        } else if (prop.kind === 'berry_bush') {
          this.heroHp = Math.min(this.heroMaxHp, this.heroHp + 55);
          for (const a of this.getAliveAllies()) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.25));
          this.burstParticles(prop.x, prop.y, '#6ef2b4', 14, true);
          this.spawnFloat(prop.x, prop.y - 24, 'PACK HEAL!', '#6ef2b4', true);
          this.callbacks.onSfx?.('heal');
        } else {
          this.globalMagnetTimer = 2.6;
          this.burstParticles(prop.x, prop.y, '#5ce1ff', 22, true);
          this.spawnFloat(prop.x, prop.y - 28, 'MAGNET!', '#78f7ff', true);
          this.callbacks.onSfx?.('zap');
        }
      }
    }
    this.heroTurnCooldown = Math.max(0, this.heroTurnCooldown - dt);
    if (Math.abs(ix) > 0.2 && this.heroTurnCooldown <= 0) {
      const wantFacing: 1 | -1 = ix > 0 ? 1 : -1;
      if (wantFacing !== this.heroFacing) {
        this.heroFacing = wantFacing;
        this.heroTurnCooldown = 0.22;
      }
    }

    // Clean up focus mark if target died or vanished
    if (this.focusedEnemyUid !== null && !this.getFocusedEnemy()) {
      this.focusedEnemyUid = null;
    }

    // Support Striker: 360° Lantern Auto-Bolt prioritizes Focused Mark, else closest enemy!
    this.heroAttackTimer -= dt;
    if (this.heroAttackTimer <= 0) {
      const focused = this.getFocusedEnemy();
      const target =
        focused && Math.hypot(focused.x - this.heroX, focused.y - this.heroY) <= 420
          ? focused
          : this.findNearest(this.heroX, this.heroY, 'enemy');
      if (target && Math.hypot(target.x - this.heroX, target.y - this.heroY) <= (target === focused ? 420 : 340)) {
        this.heroAttackTimer = 1.1;
        this.heroAttackAnim = 1;
        const dx = target.x - this.heroX;
        const dy = target.y - this.heroY;
        const d = Math.hypot(dx, dy) || 1;
        // Only turn to face target when standing still (never spin while running!)
        if (!isMoving && Math.abs(dx) > 12 && this.heroTurnCooldown <= 0) {
          this.heroFacing = dx >= 0 ? 1 : -1;
          this.heroTurnCooldown = 0.22;
        }
        const skin = getHeroSkin(this.heroSkinId);
        const dmg = Math.round((12 + this.level * 3) * this.bonuses.dmgMult);
        this.projectiles.push({
          id: this.nextId(),
          team: 'ally',
          kind: skin.boltKind,
          x: this.heroX + (dx / d) * 20,
          y: this.heroY - 6 + (dy / d) * 14,
          vx: (dx / d) * 460,
          vy: (dy / d) * 460,
          damage: dmg,
          radius: 9,
          color: skin.glowColor,
          ttl: 1.1,
          pierce: 1,
          hitIds: new Set(),
          burn: skin.boltKind === 'fire' ? 6 : undefined,
          slow: skin.boltKind === 'snow' ? 1.8 : undefined,
        });
        this.callbacks.onSfx?.(skin.boltKind === 'snow' ? 'frost' : skin.boltKind === 'fire' ? 'fire' : 'arrow');
      }
    }

    // Periodic Command Shout ("Rally Pulse") so the Pack Leader actively buffs nearby beasts!
    this.heroRallyTimer -= dt;
    if (this.heroRallyTimer <= 0 && this.getAliveEnemies().length > 0) {
      this.heroRallyTimer = 8.0;
      this.hazards.push({
        id: this.nextId(),
        team: 'ally',
        kind: 'heal_ring',
        x: this.heroX,
        y: this.heroY,
        radius: 170,
        damage: 0,
        ttl: 0.6,
        maxTtl: 0.6,
        color: '#ffe082',
      });
      for (const a of this.getAliveAllies()) {
        if (Math.hypot(a.x - this.heroX, a.y - this.heroY) < 185) {
          a.skillTimer = Math.max(0.15, a.skillTimer - 1.2);
          a.hp = Math.min(a.maxHp, a.hp + 12);
        }
      }
      this.spawnFloat(this.heroX, this.heroY - 40, 'RALLY!', '#ffe87a', true);
      this.callbacks.onSfx?.('heal');
    }
  }

  public triggerDash(): boolean {
    if (this.finished || this.paused || this.heroDashTimer > 0) return false;
    let dx = this.moveInputX;
    let dy = this.moveInputY;
    const len = Math.hypot(dx, dy);
    if (len >= 0.12) {
      dx /= len;
      dy /= len;
    } else if (Math.hypot(this.lastMoveDirX, this.lastMoveDirY) > 0.1) {
      const mlen = Math.hypot(this.lastMoveDirX, this.lastMoveDirY);
      dx = this.lastMoveDirX / mlen;
      dy = this.lastMoveDirY / mlen;
    } else {
      dx = this.heroFacing;
      dy = 0;
    }
    this.lastMoveDirX = dx;
    this.lastMoveDirY = dy;
    const dashSpeed = 760;
    this.heroDashVx = dx * dashSpeed;
    this.heroDashVy = dy * dashSpeed;
    this.heroDashActiveTimer = 0.19;
    this.heroDashInvuln = 0.42;
    this.heroDashTimer = this.heroDashCooldown;
    if (Math.abs(dx) > 0.15) this.heroFacing = dx > 0 ? 1 : -1;
    const skin = getHeroSkin(this.heroSkinId);
    this.burstParticles(this.heroX, this.heroY + 8, skin.glowColor, 10, true);
    this.spawnFloat(this.heroX, this.heroY - 34, 'DASH!', skin.glowColor, false);
    this.callbacks.onSfx?.('arrow');
    return true;
  }

  public getFocusedEnemy(): SimUnit | null {
    if (this.focusedEnemyUid === null) return null;
    return (
      this.units.find(
        (u) => u.uid === this.focusedEnemyUid && u.team === 'enemy' && u.hp > 0 && u.state !== 'burrowed',
      ) ?? null
    );
  }

  public tryFocusEnemyAt(worldX: number, worldY: number): SimUnit | null {
    let best: SimUnit | null = null;
    let bestDist = Infinity;
    for (const u of this.units) {
      if (u.team !== 'enemy' || u.hp <= 0 || u.state === 'burrowed') continue;
      const d = Math.hypot(u.x - worldX, u.y - worldY);
      const hitR = Math.max(54, u.radius + 32);
      if (d <= hitR && d < bestDist) {
        best = u;
        bestDist = d;
      }
    }
    if (!best) return null;
    if (this.focusedEnemyUid === best.uid) {
      this.focusedEnemyUid = null;
      return null;
    }
    this.focusedEnemyUid = best.uid;
    this.burstParticles(best.x, best.y, '#ffe066', 10, true);
    this.spawnFloat(best.x, best.y - best.radius - 14, 'TARGET!', '#ffe066', true);
    this.callbacks.onSfx?.('gem');
    return best;
  }

  private findNearest(x: number, y: number, team: 'ally' | 'enemy'): SimUnit | null {
    let best: SimUnit | null = null;
    let bestD = Infinity;
    for (const u of this.units) {
      if (u.team !== team || u.hp <= 0 || u.state === 'burrowed') continue;
      const d = Math.hypot(u.x - x, u.y - y);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private findFarthest(x: number, y: number, team: 'ally' | 'enemy', maxRange: number): SimUnit | null {
    let best: SimUnit | null = null;
    let bestD = 0;
    for (const u of this.units) {
      if (u.team !== team || u.hp <= 0 || u.isBoss || u.state === 'burrowed') continue;
      const d = Math.hypot(u.x - x, u.y - y);
      if (d <= maxRange && d > bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private findDensestEnemyCluster(x: number, y: number): { x: number; y: number } | null {
    const enemies = this.getAliveEnemies();
    if (enemies.length === 0) return null;
    let best = { x: enemies[0].x, y: enemies[0].y, count: 0 };
    for (const e of enemies) {
      let c = 0;
      for (const other of enemies) {
        if (Math.hypot(other.x - e.x, other.y - e.y) < 120) c++;
      }
      if (c > best.count || (c === best.count && Math.hypot(e.x - x, e.y - y) < Math.hypot(best.x - x, best.y - y))) {
        best = { x: e.x, y: e.y, count: c };
      }
    }
    return best;
  }

  private updateUnits(dt: number) {
    for (const u of this.units) {
      if (u.hp <= 0) continue;

      u.phase += dt * (u.team === 'ally' ? 8 : 6.5);
      u.hitFlash = Math.max(0, u.hitFlash - dt * 5);
      u.squash = Math.max(0, u.squash - dt * 4.2);
      u.attackAnim = Math.max(0, u.attackAnim - dt * 4.8);
      u.stunTimer = Math.max(0, u.stunTimer - dt);
      u.slowTimer = Math.max(0, u.slowTimer - dt);

      if (u.burnTimer > 0) {
        u.burnTimer -= dt;
        u.hp -= u.burnDps * dt;
      }
      if (u.poisonTimer > 0) {
        u.poisonTimer -= dt;
        u.hp -= u.poisonDps * dt;
      }
      if (u.hp <= 0) continue;

      // Special motion states (boulder roll, burrow underground, rocket keg, fury spin!)
      if (u.state !== 'normal') {
        this.updateSpecialState(u, dt);
        continue;
      }

      if (u.stunTimer > 0) continue;

      const slowFactor = u.slowTimer > 0 ? 1 - (u.team === 'enemy' ? this.bonuses.frostPower : 0.25) : 1;
      const effSpeed = u.speed * slowFactor;

      const oppTeam = u.team === 'ally' ? 'enemy' : 'ally';
      const focused = u.team === 'ally' ? this.getFocusedEnemy() : null;
      const target =
        focused && u.range > 140 && Math.hypot(focused.x - u.x, focused.y - u.y) <= u.range + 160
          ? focused
          : this.findNearest(u.x, u.y, oppTeam);

      // Desired move target
      let moveX = 0;
      let moveY = 0;

      if (target) {
        const dx = target.x - u.x;
        const dy = target.y - u.y;
        const dist = Math.hypot(dx, dy);
        u.facing = dx >= 0 ? 1 : -1;

        if (dist > u.range + target.radius) {
          moveX = dx / (dist || 1);
          moveY = dy / (dist || 1);
        } else if (u.range > 140 && dist < 110) {
          // Ranged kiting keeps backlines tidy!
          moveX = (-dx / (dist || 1)) * 0.65;
          moveY = (-dy / (dist || 1)) * 0.65;
        }
      } else if (u.team === 'ally') {
        // Rally near Hero Commander between spawns
        const angle = (u.uid * 1.618) % (Math.PI * 2);
        const slotX = this.heroX + Math.cos(angle) * 78;
        const slotY = this.heroY + Math.sin(angle) * 56;
        const dx = slotX - u.x;
        const dy = slotY - u.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          moveX = dx / dist;
          moveY = dy / dist;
          u.facing = dx >= 0 ? 1 : -1;
        }
      } else {
        // Enemies push toward Hero if no allies nearby
        const dx = this.heroX - u.x;
        const dy = this.heroY - u.y;
        const dist = Math.hypot(dx, dy);
        if (dist > u.range + 22) {
          moveX = dx / (dist || 1);
          moveY = dy / (dist || 1);
          u.facing = dx >= 0 ? 1 : -1;
        }
      }

      // Soft separation flocking so swarms read cleanly without blobbing
      let sepX = 0;
      let sepY = 0;
      for (const other of this.units) {
        if (other.uid === u.uid || other.hp <= 0 || other.state === 'burrowed') continue;
        const ox = u.x - other.x;
        const oy = u.y - other.y;
        const d = Math.hypot(ox, oy);
        const minSep = u.radius + other.radius + 5;
        if (d > 0.01 && d < minSep) {
          const push = (minSep - d) / minSep;
          sepX += (ox / d) * push * 1.2;
          sepY += (oy / d) * push * 1.2;
        }
      }

      u.vx = (moveX + sepX) * effSpeed;
      u.vy = (moveY + sepY) * effSpeed;
      u.x = Math.max(48, Math.min(WORLD_WIDTH - 48, u.x + u.vx * dt));
      u.y = Math.max(85, Math.min(WORLD_HEIGHT - 58, u.y + u.vy * dt));

      // Enemy hurting Hero directly if very close
      if (u.team === 'enemy' && Math.hypot(this.heroX - u.x, this.heroY - u.y) < u.radius + 26) {
        u.attackTimer -= dt;
        if (u.attackTimer <= 0) {
          u.attackTimer = u.attackCooldown;
          this.damageHero(u.damage * 0.65);
          u.squash = 0.6;
        }
      }

      // Basic attack
      if (target) {
        const dist = Math.hypot(target.x - u.x, target.y - u.y);
        u.attackTimer -= dt * slowFactor;
        if (u.attackTimer <= 0 && dist <= u.range + target.radius + 14) {
          u.attackTimer = u.attackCooldown;
          this.performBasicAttack(u, target);
        }
      }

      // Signature Skill!
      u.skillTimer -= dt * slowFactor;
      if (u.skillTimer <= 0 && (target || u.defId === 'moss_shaman')) {
        u.skillTimer = u.skillCooldown;
        this.triggerSkill(u, target);
      }
    }
  }

  private updateSpecialState(u: SimUnit, dt: number) {
    u.stateTimer -= dt;

    if (u.state === 'rolling' || u.state === 'spinning') {
      const dx = u.targetX - u.x;
      const dy = u.targetY - u.y;
      const dist = Math.hypot(dx, dy);
      const spd = u.state === 'rolling' ? 370 : 210;
      if (dist > 10) {
        u.x += (dx / dist) * spd * dt;
        u.y += (dy / dist) * spd * dt;
      }
      if (Math.random() < 0.65) {
        this.particles.push({
          x: u.x,
          y: u.y + 8,
          vx: (Math.random() - 0.5) * 40,
          vy: -20 - Math.random() * 20,
          size: 7,
          color: '#e6cfa3',
          ttl: 0.35,
          maxTtl: 0.35,
        });
      }
      for (const foe of this.getAliveEnemies()) {
        if (Math.hypot(foe.x - u.x, foe.y - u.y) < u.radius + foe.radius + 18) {
          this.dealDamage(foe, u.damage * (u.state === 'rolling' ? 1.1 : 0.7) * dt * 5, u.team === 'ally', false);
          if (u.state === 'rolling') foe.stunTimer = Math.max(foe.stunTimer, 0.85);
        }
      }
      if (u.stateTimer <= 0 || dist < 16) {
        u.state = 'normal';
        u.squash = 0.7;
      }
    } else if (u.state === 'burrowed') {
      const dx = u.targetX - u.x;
      const dy = u.targetY - u.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        u.x += (dx / dist) * 320 * dt;
        u.y += (dy / dist) * 320 * dt;
      }
      if (Math.random() < 0.8) {
        this.particles.push({
          x: u.x,
          y: u.y + 6,
          vx: (Math.random() - 0.5) * 35,
          vy: -18 - Math.random() * 18,
          size: 6,
          color: '#8f6b47',
          ttl: 0.4,
          maxTtl: 0.4,
        });
      }
      if (u.stateTimer <= 0 || dist < 18) {
        u.state = 'normal';
        u.squash = 1;
        this.screenShake = Math.max(this.screenShake, 0.25);
        this.burstParticles(u.x, u.y, '#c9a06b', 14, true);
        this.callbacks.onSfx?.('burrow');
        for (const foe of this.getAliveEnemies()) {
          if (Math.hypot(foe.x - u.x, foe.y - u.y) < 105) {
            this.dealDamage(foe, u.damage * 2.1, true, true);
            foe.stunTimer = Math.max(foe.stunTimer, 0.9);
          }
        }
      }
    } else if (u.state === 'rocket') {
      const dx = u.targetX - u.x;
      const dy = u.targetY - u.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        u.x += (dx / dist) * 440 * dt;
        u.y += (dy / dist) * 440 * dt;
        u.facing = dx >= 0 ? 1 : -1;
      }
      this.particles.push({
        x: u.x - u.facing * 16,
        y: u.y + 4,
        vx: -u.facing * 90 + (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        size: 9,
        color: Math.random() < 0.5 ? '#ff9d3b' : '#ffe88a',
        ttl: 0.35,
        maxTtl: 0.35,
      });
      if (u.stateTimer <= 0 || dist < 24) {
        u.state = 'normal';
        u.squash = 1;
        this.screenShake = Math.max(this.screenShake, 0.45);
        this.burstParticles(u.x, u.y, '#ff7b3b', 24, true);
        this.callbacks.onSfx?.('boom');
        for (const foe of this.getAliveEnemies()) {
          if (Math.hypot(foe.x - u.x, foe.y - u.y) < 130) {
            this.dealDamage(foe, u.damage * 2.8, true, true);
            foe.burnTimer = 4;
            foe.burnDps = 12;
          }
        }
      }
    } else if (u.stateTimer <= 0) {
      u.state = 'normal';
    }
  }

  private performBasicAttack(u: SimUnit, target: SimUnit) {
    u.squash = 0.55;
    u.attackAnim = 1;
    const def = getMonsterDef(u.defId);

    if (u.range <= 80) {
      this.dealDamage(target, u.damage, u.team === 'ally', false);
      if (u.defId === 'venom_spider') {
        target.poisonTimer = 3.5;
        target.poisonDps = 7;
      }
      if (u.defId === 'frost_wolf') {
        target.slowTimer = 1.6;
      }
      if (u.team === 'ally') {
        if (this.bonuses.igniteBonus > 0) {
          target.burnTimer = 3;
          target.burnDps = Math.max(target.burnDps, this.bonuses.igniteBonus);
        }
        if (this.bonuses.toxicDps > 0) {
          target.poisonTimer = 3.5;
          target.poisonDps = Math.max(target.poisonDps, this.bonuses.toxicDps);
        }
      }
      return;
    }

    // Ranged projectiles
    const dx = target.x - u.x;
    const dy = target.y - u.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = u.defId === 'frost_penguin' ? 320 : u.defId === 'star_hydra' ? 400 : 420;
    const kind: SimProjectile['kind'] =
      u.defId === 'cinder_pup' || u.defId === 'barrel_imp' || u.defId === 'sun_drake'
        ? 'fire'
        : u.defId === 'frost_penguin'
          ? 'snow'
          : u.defId === 'star_hydra'
            ? 'star'
            : u.defId === 'storm_lich'
              ? 'bolt'
              : 'arrow';

    this.projectiles.push({
      id: this.nextId(),
      team: u.team,
      kind,
      x: u.x + (dx / d) * 16,
      y: u.y + (dy / d) * 10,
      vx: (dx / d) * speed,
      vy: (dy / d) * speed,
      damage: u.damage,
      radius: kind === 'snow' ? 10 : kind === 'star' ? 9 : 6,
      color: def.accentColor,
      ttl: 1.4,
      pierce: u.defId === 'star_hydra' ? 2 : 1,
      hitIds: new Set(),
      burn: kind === 'fire' ? 9 : undefined,
      slow: kind === 'snow' ? 2.4 : undefined,
      aoeRadius: kind === 'snow' || u.defId === 'barrel_imp' ? 52 : undefined,
    });
    if (u.team === 'ally') this.callbacks.onSfx?.(kind === 'fire' ? 'fire' : kind === 'snow' ? 'frost' : 'arrow');
  }

  private triggerSkill(u: SimUnit, target: SimUnit | null) {
    const def = getMonsterDef(u.defId);
    u.squash = 0.9;
    u.attackAnim = 1;

    switch (def.skillKind) {
      case 'shield_bash': {
        u.shield += Math.round(u.maxHp * 0.25);
        this.burstParticles(u.x + u.facing * 18, u.y, '#ffe18a', 8, true);
        for (const foe of this.getAliveEnemies()) {
          if (Math.hypot(foe.x - u.x, foe.y - u.y) < 88) {
            this.dealDamage(foe, u.damage * 1.6, true, false);
            foe.stunTimer = Math.max(foe.stunTimer, 0.85);
            foe.x = Math.min(WORLD_WIDTH - 48, foe.x + u.facing * 36);
          }
        }
        break;
      }
      case 'twin_shot': {
        if (!target) break;
        const baseA = Math.atan2(target.y - u.y, target.x - u.x);
        const count = u.stars === 3 ? 4 : u.stars === 2 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const ang = baseA + (i - (count - 1) / 2) * 0.16;
          this.projectiles.push({
            id: this.nextId(),
            team: 'ally',
            kind: 'arrow',
            x: u.x,
            y: u.y,
            vx: Math.cos(ang) * 490,
            vy: Math.sin(ang) * 490,
            damage: u.damage * 1.15,
            radius: 7,
            color: '#b8ff96',
            ttl: 1.2,
            pierce: 2,
            hitIds: new Set(),
          });
        }
        this.callbacks.onSfx?.('arrow');
        break;
      }
      case 'slime_bounce': {
        const px = target ? target.x : u.x;
        const py = target ? target.y : u.y;
        this.hazards.push({
          id: this.nextId(),
          team: 'ally',
          kind: 'slime_pool',
          x: px,
          y: py,
          radius: 68,
          damage: 9 + u.stars * 4,
          ttl: 4.5,
          maxTtl: 4.5,
          color: '#63e87d',
        });
        this.burstParticles(px, py, '#7ef58a', 10);
        break;
      }
      case 'chain_zap': {
        if (!target) break;
        let currX = u.x;
        let currY = u.y;
        let currTarget: SimUnit | null = target;
        const hitSet = new Set<number>();
        const bounces = 2 + u.stars;
        for (let b = 0; b < bounces && currTarget; b++) {
          hitSet.add(currTarget.uid);
          this.beams.push({
            x1: currX,
            y1: currY,
            x2: currTarget.x,
            y2: currTarget.y,
            color: '#78f9ff',
            width: 4,
            ttl: 0.25,
            maxTtl: 0.25,
            zigzag: true,
          });
          this.dealDamage(currTarget, u.damage * 1.4, true, false);
          currX = currTarget.x;
          currY = currTarget.y;
          currTarget =
            this.getAliveEnemies().find(
              (f) => !hitSet.has(f.uid) && Math.hypot(f.x - currX, f.y - currY) < 165,
            ) ?? null;
        }
        this.callbacks.onSfx?.('zap');
        break;
      }
      case 'fury_spin': {
        if (!target) break;
        u.state = 'spinning';
        u.stateTimer = 0.85;
        u.targetX = target.x;
        u.targetY = target.y;
        this.burstParticles(u.x, u.y, '#ffe6a3', 8, true);
        break;
      }
      case 'flame_bark': {
        if (!target) break;
        const ang = Math.atan2(target.y - u.y, target.x - u.x);
        this.projectiles.push({
          id: this.nextId(),
          team: 'ally',
          kind: 'fire',
          x: u.x,
          y: u.y,
          vx: Math.cos(ang) * 390,
          vy: Math.sin(ang) * 390,
          damage: u.damage * 1.8,
          radius: 13,
          color: '#ff903d',
          ttl: 1.4,
          pierce: 1,
          hitIds: new Set(),
          burn: 12 + u.stars * 4,
          aoeRadius: 72,
        });
        this.callbacks.onSfx?.('fire');
        break;
      }
      case 'snow_lob': {
        if (!target) break;
        const ang = Math.atan2(target.y - u.y, target.x - u.x);
        this.projectiles.push({
          id: this.nextId(),
          team: 'ally',
          kind: 'snow',
          x: u.x,
          y: u.y,
          vx: Math.cos(ang) * 330,
          vy: Math.sin(ang) * 330,
          damage: u.damage * 1.6,
          radius: 14,
          color: '#9ee8ff',
          ttl: 1.5,
          pierce: 1,
          hitIds: new Set(),
          slow: 3.4,
          aoeRadius: 88,
        });
        this.callbacks.onSfx?.('frost');
        break;
      }
      case 'bloom_heal': {
        const healAmt = 26 + u.stars * 18;
        this.hazards.push({
          id: this.nextId(),
          team: 'ally',
          kind: 'heal_ring',
          x: u.x,
          y: u.y,
          radius: 150,
          damage: 0,
          ttl: 0.55,
          maxTtl: 0.55,
          color: '#5ff0a8',
        });
        this.heroHp = Math.min(this.heroMaxHp, this.heroHp + Math.round(healAmt * 0.7));
        for (const a of this.getAliveAllies()) {
          if (Math.hypot(a.x - u.x, a.y - u.y) < 165) {
            a.hp = Math.min(a.maxHp, a.hp + healAmt);
          }
        }
        this.spawnFloat(u.x, u.y - 24, `+${healAmt}`, '#6ef2b4');
        this.callbacks.onSfx?.('heal');
        break;
      }
      case 'boulder_roll': {
        const cluster = this.findDensestEnemyCluster(u.x, u.y);
        if (!cluster) break;
        u.state = 'rolling';
        u.stateTimer = 0.9;
        u.targetX = Math.min(WORLD_WIDTH - 60, cluster.x + 80);
        u.targetY = cluster.y;
        break;
      }
      case 'keg_launch': {
        const cluster = this.findDensestEnemyCluster(u.x, u.y);
        if (!cluster) break;
        u.state = 'rocket';
        u.stateTimer = 0.72;
        u.targetX = cluster.x;
        u.targetY = cluster.y;
        this.callbacks.onSfx?.('fire');
        break;
      }
      case 'tongue_yank': {
        const focused = this.getFocusedEnemy();
        const far =
          focused && Math.hypot(focused.x - u.x, focused.y - u.y) <= 420
            ? focused
            : (this.findFarthest(u.x, u.y, 'enemy', 380) ?? target);
        if (!far) break;
        this.beams.push({
          x1: u.x,
          y1: u.y,
          x2: far.x,
          y2: far.y,
          color: '#ff85b3',
          width: 7,
          ttl: 0.34,
          maxTtl: 0.34,
        });
        if (!far.isBoss) {
          far.x = u.x + u.facing * 48;
          far.y = u.y;
        }
        far.stunTimer = Math.max(far.stunTimer, 1.3);
        this.dealDamage(far, u.damage * 2.2, true, true);
        this.burstParticles(u.x, u.y, '#ffdf6b', 12, true);
        this.callbacks.onSfx?.('croak');
        break;
      }
      case 'burrow_ambush': {
        const focused = this.getFocusedEnemy();
        const far =
          focused && Math.hypot(focused.x - u.x, focused.y - u.y) <= 520
            ? focused
            : (this.findFarthest(u.x, u.y, 'enemy', 480) ?? target);
        if (!far) break;
        u.state = 'burrowed';
        u.stateTimer = 0.95;
        u.targetX = far.x;
        u.targetY = far.y;
        this.burstParticles(u.x, u.y, '#9c7853', 10);
        this.callbacks.onSfx?.('burrow');
        break;
      }
      case 'tempest_call': {
        const cluster = this.findDensestEnemyCluster(u.x, u.y);
        if (!cluster) break;
        const strikes = u.stars === 3 ? 3 : 2;
        for (let s = 0; s < strikes; s++) {
          this.hazards.push({
            id: this.nextId(),
            team: 'ally',
            kind: 'thunder',
            x: cluster.x + (Math.random() - 0.5) * 90,
            y: cluster.y + (Math.random() - 0.5) * 60,
            radius: 76,
            damage: u.damage * 2.6,
            ttl: 0.48 + s * 0.16,
            maxTtl: 0.48 + s * 0.16,
            color: '#ffe86b',
          });
        }
        this.callbacks.onSfx?.('zap');
        break;
      }
      case 'frost_cone': {
        this.hazards.push({
          id: this.nextId(),
          team: 'ally',
          kind: 'frost_cone',
          x: u.x,
          y: u.y,
          radius: 175,
          damage: u.damage * 2.1,
          ttl: 0.45,
          maxTtl: 0.45,
          color: '#78e2ff',
        });
        u.shield += Math.round(u.maxHp * 0.25);
        for (const foe of this.getAliveEnemies()) {
          if (Math.hypot(foe.x - u.x, foe.y - u.y) < 175) {
            this.dealDamage(foe, u.damage * 2.1, true, true);
            foe.slowTimer = 3.8;
            foe.stunTimer = Math.max(foe.stunTimer, 1.0);
          }
        }
        this.callbacks.onSfx?.('frost');
        this.screenShake = Math.max(this.screenShake, 0.3);
        break;
      }
      case 'solar_beam': {
        if (!target) break;
        const ang = Math.atan2(target.y - u.y, target.x - u.x);
        const ex = u.x + Math.cos(ang) * 460;
        const ey = u.y + Math.sin(ang) * 460;
        this.beams.push({
          x1: u.x,
          y1: u.y,
          x2: ex,
          y2: ey,
          color: '#ffce45',
          width: 24,
          ttl: 0.4,
          maxTtl: 0.4,
        });
        for (const foe of this.getAliveEnemies()) {
          const distToLine = this.pointToSegmentDistance(foe.x, foe.y, u.x, u.y, ex, ey);
          if (distToLine < 42 + foe.radius) {
            this.dealDamage(foe, u.damage * 2.9, true, true);
            foe.burnTimer = 4.5;
            foe.burnDps = 18;
          }
        }
        this.callbacks.onSfx?.('fire');
        this.screenShake = Math.max(this.screenShake, 0.3);
        break;
      }
      case 'astral_volley': {
        if (!target) break;
        const baseA = Math.atan2(target.y - u.y, target.x - u.x);
        const count = 3 + (u.stars - 1);
        for (let i = 0; i < count; i++) {
          const ang = baseA + (i - (count - 1) / 2) * 0.22;
          this.projectiles.push({
            id: this.nextId(),
            team: 'ally',
            kind: 'star',
            x: u.x,
            y: u.y,
            vx: Math.cos(ang) * 470,
            vy: Math.sin(ang) * 470,
            damage: u.damage * 1.65,
            radius: 12,
            color: '#73f7ff',
            ttl: 1.5,
            pierce: 3,
            hitIds: new Set(),
          });
        }
        this.callbacks.onSfx?.('zap');
        break;
      }
      case 'hotspring_zen': {
        const healAmt = 24 + u.stars * 16;
        const shieldAmt = 22 + u.stars * 12;
        this.hazards.push({
          id: this.nextId(),
          team: 'ally',
          kind: 'heal_ring',
          x: u.x,
          y: u.y,
          radius: 155,
          damage: 0,
          ttl: 0.65,
          maxTtl: 0.65,
          color: '#ffe099',
        });
        this.heroHp = Math.min(this.heroMaxHp, this.heroHp + Math.round(healAmt * 0.75));
        for (const a of this.getAliveAllies()) {
          if (Math.hypot(a.x - u.x, a.y - u.y) < 165) {
            a.hp = Math.min(a.maxHp, a.hp + healAmt);
            a.shield = Math.max(a.shield, shieldAmt);
          }
        }
        this.spawnFloat(u.x, u.y - 26, `ZEN +${healAmt}`, '#ffe89e');
        this.callbacks.onSfx?.('heal');
        break;
      }
      case 'pincer_clamp': {
        u.shield += Math.round(u.maxHp * 0.35);
        this.burstParticles(u.x + u.facing * 20, u.y, '#73f7ff', 14, true);
        for (const foe of this.getAliveEnemies()) {
          if (Math.hypot(foe.x - u.x, foe.y - u.y) < 110) {
            this.dealDamage(foe, u.damage * 2.0, true, true);
            foe.stunTimer = Math.max(foe.stunTimer, 0.9);
          }
        }
        this.callbacks.onSfx?.('zap');
        break;
      }
      case 'magma_trail': {
        this.hazards.push({
          id: this.nextId(),
          team: 'ally',
          kind: 'slime_pool',
          x: u.x,
          y: u.y + 8,
          radius: 86,
          damage: 20 + u.stars * 8,
          ttl: 4.2,
          maxTtl: 4.2,
          color: '#ff7033',
        });
        this.burstParticles(u.x, u.y - 12, '#ff9d3b', 18, true);
        this.screenShake = Math.max(this.screenShake, 0.25);
        for (const foe of this.getAliveEnemies()) {
          if (Math.hypot(foe.x - u.x, foe.y - u.y) < 120) {
            this.dealDamage(foe, u.damage * 1.9, true, true);
            foe.burnTimer = 4;
            foe.burnDps = 18;
          }
        }
        this.callbacks.onSfx?.('fire');
        break;
      }
      case 'enemy_boss_brute': {
        this.hazards.push({
          id: this.nextId(),
          team: 'enemy',
          kind: 'meteor',
          x: u.x,
          y: u.y,
          radius: 138,
          damage: u.damage * 1.9,
          ttl: 1.05,
          maxTtl: 1.05,
          color: '#ff6442',
        });
        break;
      }
      case 'enemy_lich': {
        if (!target) break;
        const baseA = Math.atan2(target.y - u.y, target.x - u.x);
        for (let i = -1; i <= 1; i++) {
          const ang = baseA + i * 0.25;
          this.projectiles.push({
            id: this.nextId(),
            team: 'enemy',
            kind: 'bolt',
            x: u.x,
            y: u.y,
            vx: Math.cos(ang) * 280,
            vy: Math.sin(ang) * 280,
            damage: u.damage * 0.9,
            radius: 8,
            color: '#d28aff',
            ttl: 2.0,
            pierce: 1,
            hitIds: new Set(),
          });
        }
        break;
      }
      case 'enemy_eclipse_dragon': {
        // Lightning-lit sanctum meteors + violet breath beam!
        this.lightningFlash = 0.6;
        for (let i = 0; i < 3; i++) {
          const tx = i === 0 ? this.heroX : this.heroX + (Math.random() - 0.5) * 380;
          const ty = i === 0 ? this.heroY : this.heroY + (Math.random() - 0.5) * 260;
          this.hazards.push({
            id: this.nextId(),
            team: 'enemy',
            kind: 'meteor',
            x: Math.max(90, Math.min(WORLD_WIDTH - 90, tx)),
            y: Math.max(110, Math.min(WORLD_HEIGHT - 90, ty)),
            radius: 95,
            damage: u.damage * 1.4,
            ttl: 1.15 + i * 0.2,
            maxTtl: 1.15 + i * 0.2,
            color: '#c952ff',
          });
        }
        if (target) {
          const ang = Math.atan2(target.y - u.y, target.x - u.x);
          const ex = u.x + Math.cos(ang) * 390;
          const ey = u.y + Math.sin(ang) * 390;
          this.beams.push({
            x1: u.x,
            y1: u.y,
            x2: ex,
            y2: ey,
            color: '#e066ff',
            width: 20,
            ttl: 0.42,
            maxTtl: 0.42,
          });
          for (const a of this.getAliveAllies()) {
            if (this.pointToSegmentDistance(a.x, a.y, u.x, u.y, ex, ey) < 34 + a.radius) {
              this.dealDamage(a, u.damage * 1.1, false, false);
            }
          }
          if (this.pointToSegmentDistance(this.heroX, this.heroY, u.x, u.y, ex, ey) < 36) {
            this.damageHero(u.damage * 0.65);
          }
        }
        this.callbacks.onSfx?.('boss');
        break;
      }
      default:
        break;
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.ttl -= dt;

      if (p.ttl <= 0 || p.x < -30 || p.x > WORLD_WIDTH + 30 || p.y < -30 || p.y > WORLD_HEIGHT + 30) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.team === 'enemy' && Math.hypot(this.heroX - p.x, this.heroY - p.y) < p.radius + 20) {
        this.damageHero(p.damage * 0.55);
        this.projectiles.splice(i, 1);
        continue;
      }

      const targets = p.team === 'ally' ? this.getAliveEnemies() : this.getAliveAllies();
      for (const t of targets) {
        if (p.hitIds.has(t.uid)) continue;
        if (Math.hypot(t.x - p.x, t.y - p.y) < t.radius + p.radius) {
          p.hitIds.add(t.uid);
          if (p.aoeRadius) {
            this.burstParticles(p.x, p.y, p.color, 10, true);
            for (const nearby of targets) {
              if (Math.hypot(nearby.x - p.x, nearby.y - p.y) <= p.aoeRadius) {
                this.dealDamage(nearby, p.damage, p.team === 'ally', false);
                if (p.burn) {
                  nearby.burnTimer = 3.5;
                  nearby.burnDps = Math.max(nearby.burnDps, p.burn);
                }
                if (p.slow) nearby.slowTimer = Math.max(nearby.slowTimer, p.slow);
              }
            }
          } else {
            this.dealDamage(t, p.damage, p.team === 'ally', false);
            if (p.burn) {
              t.burnTimer = 3;
              t.burnDps = Math.max(t.burnDps, p.burn);
            }
            if (p.slow) t.slowTimer = Math.max(t.slowTimer, p.slow);
          }

          p.pierce -= 1;
          if (p.pierce <= 0) {
            this.projectiles.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  private updateHazards(dt: number) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.ttl -= dt;

      if (h.kind === 'slime_pool') {
        for (const foe of this.getAliveEnemies()) {
          if (Math.hypot(foe.x - h.x, foe.y - h.y) < h.radius) {
            foe.slowTimer = Math.max(foe.slowTimer, 0.5);
            foe.hp -= h.damage * dt;
          }
        }
      } else if ((h.kind === 'meteor' || h.kind === 'thunder') && !h.triggered && h.ttl <= 0.08) {
        h.triggered = true;
        this.screenShake = Math.max(this.screenShake, h.team === 'enemy' ? 0.45 : 0.25);
        this.burstParticles(h.x, h.y, h.color, 18, true);
        this.callbacks.onSfx?.(h.kind === 'thunder' ? 'zap' : 'boom');

        const targets = h.team === 'ally' ? this.getAliveEnemies() : this.getAliveAllies();
        for (const t of targets) {
          if (Math.hypot(t.x - h.x, t.y - h.y) <= h.radius) {
            this.dealDamage(t, h.damage, h.team === 'ally', h.kind === 'thunder');
          }
        }
        if (h.team === 'enemy' && Math.hypot(this.heroX - h.x, this.heroY - h.y) <= h.radius) {
          this.damageHero(h.damage * 0.72);
        }
      }

      if (h.ttl <= 0) this.hazards.splice(i, 1);
    }
  }

  private updateGems(dt: number) {
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      g.ttl -= dt;
      g.vx *= 0.9;
      g.vy *= 0.9;

      const dx = this.heroX - g.x;
      const dy = this.heroY - g.y;
      const dist = Math.hypot(dx, dy);

      if (this.globalMagnetTimer > 0 || dist < this.campBonuses.magnetRange || (this.autoRally && dist < this.campBonuses.magnetRange + 65)) {
        const pull = (this.globalMagnetTimer > 0 ? 780 : 380) * dt;
        g.x += (dx / (dist || 1)) * pull;
        g.y += (dy / (dist || 1)) * pull;
      } else {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
      }

      if (dist < 30) {
        if (g.kind === 'xp') {
          this.gainXp(g.value);
          this.callbacks.onSfx?.('gem');
        } else if (g.kind === 'berry') {
          this.heroHp = Math.min(this.heroMaxHp, this.heroHp + g.value);
          this.spawnFloat(this.heroX, this.heroY - 26, `+${g.value}`, '#6ef2b4');
          this.callbacks.onSfx?.('heal');
        } else {
          this.gold += g.value;
        }
        this.gems.splice(i, 1);
      } else if (g.ttl <= 0) {
        this.gems.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.ttl -= dt;
      if (p.ttl <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const f = this.floatTexts[i];
      f.y -= 36 * dt;
      f.ttl -= dt;
      if (f.ttl <= 0) this.floatTexts.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].ttl -= dt;
      if (this.beams[i].ttl <= 0) this.beams.splice(i, 1);
    }
  }

  private handleUnitDeath(u: SimUnit) {
    const def = getMonsterDef(u.defId);
    this.burstParticles(u.x, u.y, def.bodyColor, u.isBoss ? 32 : 9, u.isBoss);

    if (u.team === 'enemy') {
      this.kills += 1;
      this.comboCount += 1;
      this.comboTimer = 3.2;
      this.gold += u.isBoss ? 25 : 2;
      const xpVal = u.isBoss ? 68 : 10;
      if (this.gems.length >= 75) {
        const existingXp = this.gems.find((g) => g.kind === 'xp');
        if (existingXp) {
          existingXp.value += xpVal;
          existingXp.ttl = 18;
        }
      } else {
        this.gems.push({
          id: this.nextId(),
          kind: 'xp',
          x: u.x,
          y: u.y,
          vx: (Math.random() - 0.5) * 90,
          vy: (Math.random() - 0.5) * 90,
          value: xpVal,
          ttl: 18,
        });
      }
      if (Math.random() < 0.08 || u.isBoss) {
        this.gems.push({
          id: this.nextId(),
          kind: 'berry',
          x: u.x + 12,
          y: u.y,
          vx: (Math.random() - 0.5) * 70,
          vy: (Math.random() - 0.5) * 70,
          value: u.isBoss ? 65 : 25,
          ttl: 18,
        });
      }
      if (u.isBoss) {
        this.screenShake = Math.max(this.screenShake, 0.7);
      }
    }
  }

  private gainXp(amount: number) {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(38 + (this.level - 1) * 22);
      this.pendingDrafts += 1;
      if (!this.paused) {
        this.paused = true;
        this.callbacks.onSfx?.('levelup');
        const cards = generateDraftCards(this.level, this.squad);
        this.callbacks.onDraftReady?.(cards, this.level);
      }
    }
  }

  private dealDamage(target: SimUnit, rawDmg: number, fromAlly: boolean, isSkill: boolean) {
    let dmg = Math.max(1, Math.round(rawDmg));
    let isCrit = isSkill;
    if (fromAlly && Math.random() < this.bonuses.critChance) {
      dmg = Math.round(dmg * 1.65);
      isCrit = true;
    }
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      dmg -= absorbed;
    }
    target.hp -= dmg;
    target.hitFlash = 1;

    // Boss Phase 2 Enrage at 50% HP!
    if (target.isBoss && !target.enraged && target.hp > 0 && target.hp <= target.maxHp * 0.5) {
      target.enraged = true;
      target.attackCooldown *= 0.8;
      target.skillCooldown *= 0.78;
      target.speed *= 1.18;
      this.screenShake = Math.max(this.screenShake, 0.75);
      this.lightningFlash = target.defId === 'eclipse_dragon' ? 1.0 : 0.45;
      this.burstParticles(target.x, target.y, target.defId === 'eclipse_dragon' ? '#ff52b8' : '#ffe169', 26, true);
      this.bossIntro = {
        title: target.defId === 'eclipse_dragon' ? 'ECLIPSE AWAKENED!' : 'OBSIDIAN ENRAGED!',
        subtitle: target.defId === 'eclipse_dragon' ? 'THE STARS TREMBLE' : 'MOLTEN CORE UNLEASHED',
        ttl: 2.3,
      };
      this.callbacks.onSfx?.('boss');
    }
    if (this.floatTexts.length < 28) {
      this.spawnFloat(
        target.x + (Math.random() - 0.5) * 18,
        target.y - target.radius - 4,
        `${dmg}`,
        isCrit ? '#ffe169' : fromAlly ? '#fff5dc' : '#ff8c7a',
        isCrit,
      );
    }
  }

  private damageHero(rawDmg: number) {
    if (this.heroDashInvuln > 0) {
      if (this.floatTexts.length < 24) {
        this.spawnFloat(this.heroX, this.heroY - 30, 'DODGE', '#78f7ff', false);
      }
      return;
    }
    const dmg = Math.max(1, Math.round(rawDmg));
    this.heroHp = Math.max(0, this.heroHp - dmg);
    this.heroHitFlash = 1;
    this.screenShake = Math.max(this.screenShake, 0.2);
    this.spawnFloat(this.heroX, this.heroY - 30, `-${dmg}`, '#ff7066', true);
    this.callbacks.onSfx?.('hit');
  }

  private burstParticles(x: number, y: number, color: string, count: number, ring = false) {
    const cap = this.lowEndMode ? 36 : 80;
    if (ring && this.particles.length < cap + 8) {
      this.particles.push({ x, y, vx: 0, vy: 0, size: 18, color, ttl: 0.36, maxTtl: 0.36, ring: true });
    }
    const room = cap - this.particles.length;
    if (room <= 0) return;
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 5,
        color,
        ttl: 0.28 + Math.random() * 0.26,
        maxTtl: 0.54,
      });
    }
  }

  private spawnFloat(x: number, y: number, text: string, color: string, big = false) {
    if (this.floatTexts.length >= 24) {
      if (!big) return;
      this.floatTexts.shift();
    }
    this.floatTexts.push({ id: this.nextId(), x, y, text, color, ttl: 0.72, big });
  }

  private pointToSegmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  public getSnapshot(): HudSnapshot {
    const boss = this.units.find((u) => u.team === 'enemy' && u.isBoss && u.hp > 0) ?? null;
    const bossDef = boss ? getMonsterDef(boss.defId) : null;
    const squadCooldowns: Record<string, number> = {};
    for (const u of this.units) {
      if (u.team !== 'ally' || u.hp <= 0 || u.skillCooldown <= 0) continue;
      const readyPct = Math.max(0, Math.min(1, 1 - u.skillTimer / u.skillCooldown));
      if (squadCooldowns[u.defId] === undefined || readyPct > squadCooldowns[u.defId]) {
        squadCooldowns[u.defId] = readyPct;
      }
    }
    const enemyAlive = this.getAliveEnemies().length;
    return {
      wave: this.wave,
      maxWaves: this.maxWaves,
      biome: this.biome,
      biomeTitle: BIOME_META[this.biome].name,
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      gold: this.gold,
      kills: this.kills,
      heroHp: Math.round(this.heroHp),
      heroMaxHp: this.heroMaxHp,
      allyCount: this.getAliveAllies().length,
      enemyCount: enemyAlive,
      waveTotalEnemies: Math.max(1, this.waveTotalEnemies),
      waveRemainingEnemies: enemyAlive + this.spawnQueue.length,
      bossName: bossDef?.name ?? null,
      bossTitle: bossDef?.tagline ?? null,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
      activeTraits: this.activeTraits,
      spotlight: this.spotlight ? { ...this.spotlight } : null,
      bossIntro: this.bossIntro ? { ...this.bossIntro } : null,
      waveBanner: this.waveBanner,
      squad: this.squad.map((s) => ({ ...s })),
      squadCooldowns,
      heroDashReadyPct: Math.max(0, Math.min(1, 1 - this.heroDashTimer / this.heroDashCooldown)),
      heroRallyReadyPct: Math.max(0, Math.min(1, 1 - Math.max(0, this.heroRallyTimer) / 8.0)),
      comboCount: this.comboCount,
      pendingDrafts: this.pendingDrafts,
      elapsed: this.elapsed,
    };
  }
}
