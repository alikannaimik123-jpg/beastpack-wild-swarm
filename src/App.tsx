import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { MonsterPortrait } from './components/MonsterPortrait';
import { BestiaryModal, CampModal, DraftOverlay, SettingsModal, WardrobeModal } from './components/Overlays';
import { getEvolvedStats } from './game/draft';
import { GameEngine } from './game/engine';
import { CAMP_UPGRADES, computeCampBonuses, getUpgradeCost, type CampUpgradeId } from './game/meta';
import { ALL_MONSTERS, TRAIT_LIST, getMonsterDef } from './game/monsters';
import { computeCameraTransform, drawWorld, renderHeroPortraitDataUrl } from './game/renderer';
import { createDefaultSave, loadSave, persistSave } from './game/storage';
import type { DraftCard, GameMode, GameSettings, HudSnapshot, MetaSave, ScreenMode } from './game/types';
import { sfx } from './platform/audio';
import { ADS_ENABLED } from './platform/monetization';
import { vibrate } from './platform/native';

export const App: React.FC = () => {
  const [save, setSave] = useState<MetaSave>(() => loadSave());
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [mode, setMode] = useState<GameMode>('survival');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [draftCards, setDraftCards] = useState<DraftCard[]>([]);
  const [draftLevel, setDraftLevel] = useState(2);
  const [showBestiary, setShowBestiary] = useState(false);
  const [showWardrobe, setShowWardrobe] = useState(false);
  const [showCamp, setShowCamp] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPackDrawer, setShowPackDrawer] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [hasNewBestiary, setHasNewBestiary] = useState(false);
  const [inspectedBeastId, setInspectedBeastId] = useState<string | null>(null);

  const heroAvatarUrl = useMemo(() => renderHeroPortraitDataUrl(save.equippedSkinId, 84), [save.equippedSkinId]);
  const claimableQuests = save.dailyQuests.quests.filter((q) => !q.claimed && q.progress >= q.target).length;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({ active: false, moved: false, pointerId: -1, ox: 0, oy: 0, cx: 0, cy: 0 });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const hudTimerRef = useRef(0);
  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;
  const zoomRef = useRef<number>(save.settings.zoomLevel ?? 1);
  zoomRef.current = save.settings.zoomLevel ?? 1;
  const lowEndRef = useRef<boolean>(save.settings.lowEndMode ?? false);
  lowEndRef.current = save.settings.lowEndMode ?? false;

  sfx.enabled = save.settings.soundEnabled;
  sfx.musicEnabled = save.settings.musicEnabled;

  useEffect(() => {
    persistSave(save);
  }, [save]);

  const makeEngine = useCallback(
    (targetMode: GameMode, isTitleDemo = false) => {
      const eng = new GameEngine(targetMode, {
        onSfx: (kind) => {
          if (!isTitleDemo) sfx.play(kind);
        },
        onDraftReady: (cards, level) => {
          if (isTitleDemo) {
            eng.triggerDraftPick(cards[0]);
            return;
          }
          setDraftCards(cards);
          setDraftLevel(level);
          setInspectedBeastId(null);
          setScreen('draft');
          vibrate('success', save.settings.hapticsEnabled);
        },
        onDiscover: (ids) => {
          if (isTitleDemo) return;
          setSave((prev) => {
            const next = new Set(prev.discoveredMonsters);
            let changed = false;
            for (const id of ids) {
              if (!next.has(id)) {
                next.add(id);
                changed = true;
              }
            }
            if (changed) setHasNewBestiary(true);
            return changed ? { ...prev, discoveredMonsters: Array.from(next) } : prev;
          });
        },
        onEvolve: () => {
          if (isTitleDemo) return;
          setSave((prev) => ({
            ...prev,
            dailyQuests: {
              ...prev.dailyQuests,
              quests: prev.dailyQuests.quests.map((q) =>
                q.id === 'q_evolve' ? { ...q, progress: Math.min(q.target, q.progress + 1) } : q,
              ),
            },
          }));
        },
        onWave: (w) => {
          if (isTitleDemo) return;
          setSave((prev) => ({
            ...prev,
            dailyQuests: {
              ...prev.dailyQuests,
              quests: prev.dailyQuests.quests.map((q) =>
                q.id === 'q_wave' ? { ...q, progress: Math.max(q.progress, Math.min(q.target, w)) } : q,
              ),
            },
          }));
        },
        onVictory: (snap) => {
          if (isTitleDemo) return;
          setHud(snap);
          setSave((prev) => ({
            ...prev,
            totalWins: prev.totalWins + 1,
            totalKills: prev.totalKills + snap.kills,
            goldBank: prev.goldBank + snap.gold,
            bestSurvivalWave:
              targetMode === 'survival' ? Math.max(prev.bestSurvivalWave, snap.wave) : prev.bestSurvivalWave,
            bestTowerFloor:
              targetMode === 'tower' ? Math.max(prev.bestTowerFloor, snap.wave) : prev.bestTowerFloor,
            dailyQuests: {
              ...prev.dailyQuests,
              quests: prev.dailyQuests.quests.map((q) =>
                q.id === 'q_kills' ? { ...q, progress: Math.min(q.target, q.progress + snap.kills) } : q,
              ),
            },
          }));
          setScreen('victory');
          vibrate('success', save.settings.hapticsEnabled);
        },
        onDefeat: (snap) => {
          if (isTitleDemo) return;
          setHud(snap);
          setSave((prev) => ({
            ...prev,
            totalKills: prev.totalKills + snap.kills,
            goldBank: prev.goldBank + snap.gold,
            bestSurvivalWave:
              targetMode === 'survival' ? Math.max(prev.bestSurvivalWave, snap.wave) : prev.bestSurvivalWave,
            bestTowerFloor:
              targetMode === 'tower' ? Math.max(prev.bestTowerFloor, snap.wave) : prev.bestTowerFloor,
            dailyQuests: {
              ...prev.dailyQuests,
              quests: prev.dailyQuests.quests.map((q) =>
                q.id === 'q_kills' ? { ...q, progress: Math.min(q.target, q.progress + snap.kills) } : q,
              ),
            },
          }));
          setScreen('defeat');
          vibrate('error', save.settings.hapticsEnabled);
        },
      }, isTitleDemo ? undefined : computeCampBonuses(save.campRanks));
      if (isTitleDemo) {
        eng.autoRally = true;
        eng.squad = [
          { defId: 'pebble_knight', stars: 3, copies: 3 },
          { defId: 'twig_archer', stars: 2, copies: 2 },
          { defId: 'capybara_monk', stars: 1, copies: 1 },
          { defId: 'clockwork_crab', stars: 1, copies: 1 },
          { defId: 'volcano_snail', stars: 1, copies: 1 },
          { defId: 'bullfrog_brute', stars: 1, copies: 1 },
        ];
        eng.heroSkinId = save.equippedSkinId;
        eng.packSkinId = save.equippedPackSkinId;
        eng.spawnFullSquad();
      } else {
        eng.heroSkinId = save.equippedSkinId;
        eng.packSkinId = save.equippedPackSkinId;
        eng.autoRally = save.settings.autoRally;
        eng.lowEndMode = save.settings.lowEndMode;
      }
      engineRef.current = eng;
      setHud(eng.getSnapshot());
      return eng;
    },
    [save.campRanks, save.equippedPackSkinId, save.equippedSkinId, save.settings.autoRally, save.settings.hapticsEnabled, save.settings.lowEndMode],
  );

  useEffect(() => {
    if (screen === 'title' && !engineRef.current) {
      makeEngine('survival', true);
    }
  }, [makeEngine, screen]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const eng = engineRef.current;
      const canvas = canvasRef.current;

      if (eng && canvas) {
        let kx = 0;
        let ky = 0;
        if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) kx -= 1;
        if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) kx += 1;
        if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) ky -= 1;
        if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) ky += 1;

        if (!joyRef.current.active) {
          const len = Math.hypot(kx, ky);
          eng.moveInputX = len > 0 ? kx / len : 0;
          eng.moveInputY = len > 0 ? ky / len : 0;
        }

        eng.lowEndMode = lowEndRef.current;
        eng.step(dt);

        const isMobile = Capacitor.isNativePlatform() || /Android|iPhone|iPad/i.test(navigator.userAgent);
        const dpr = lowEndRef.current ? 1 : Math.min(isMobile ? 1.25 : 1.75, window.devicePixelRatio || 1);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext('2d', { alpha: false });
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawWorld(ctx, eng, w, h, joyRef.current, screenRef.current !== 'title', zoomRef.current);
        }

        hudTimerRef.current += dt;
        if (hudTimerRef.current >= 0.16) {
          hudTimerRef.current = 0;
          setHud(eng.getSnapshot());
        }
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (e.code === 'Escape') {
        if (inspectedBeastId) setInspectedBeastId(null);
        else if (showPackDrawer) setShowPackDrawer(false);
        else if (screen === 'playing' || screen === 'paused') togglePause();
      } else if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && screen === 'playing') {
        e.preventDefault();
        if (engineRef.current?.triggerDash()) vibrate('light', save.settings.hapticsEnabled);
      }
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });

  const startGame = (chosenMode: GameMode) => {
    sfx.unlock();
    setMode(chosenMode);
    setDraftCards([]);
    setInspectedBeastId(null);
    setShowPackDrawer(false);
    setScreen('playing');
    setShowBestiary(false);
    setShowSettings(false);
    makeEngine(chosenMode, false);
  };

  const togglePause = () => {
    const eng = engineRef.current;
    if (!eng || screen === 'draft') return;
    const next = screen === 'playing' ? 'paused' : 'playing';
    eng.paused = next === 'paused';
    setScreen(next);
  };

  const handleDraftPick = (card: DraftCard | null) => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.triggerDraftPick(card);
    setHud(eng.getSnapshot());
    if (!eng.paused) setScreen('playing');
  };

  const handleContinueEndless = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.continueEndless();
    setScreen('playing');
  };

  const handleBackHome = () => {
    engineRef.current = null;
    setInspectedBeastId(null);
    setScreen('title');
    makeEngine('survival', true);
  };

  const handleToggleAuto = () => {
    const next = !save.settings.autoRally;
    setSave((prev) => ({ ...prev, settings: { ...prev.settings, autoRally: next } }));
    if (engineRef.current) engineRef.current.autoRally = next;
  };

  const setZoomLevel = (next: number) => {
    const clamped = Math.round(Math.max(0.7, Math.min(1.45, next)) * 100) / 100;
    zoomRef.current = clamped;
    setSave((prev) => ({ ...prev, settings: { ...prev.settings, zoomLevel: clamped } }));
  };

  const handleDash = () => {
    if (engineRef.current?.triggerDash()) vibrate('light', save.settings.hapticsEnabled);
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    setSave((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    if (patch.autoRally !== undefined && engineRef.current) {
      engineRef.current.autoRally = patch.autoRally;
    }
    if (patch.lowEndMode !== undefined && engineRef.current) {
      engineRef.current.lowEndMode = patch.lowEndMode;
    }
    if (patch.musicEnabled !== undefined) {
      sfx.setMusicEnabled(patch.musicEnabled);
    }
  };

  const handleRerollDraft = (viaAd: boolean) => {
    const eng = engineRef.current;
    if (!eng) return;
    const nextCards = eng.rerollDraft(viaAd);
    if (nextCards) setDraftCards(nextCards);
  };

  const handleRevive = () => {
    const eng = engineRef.current;
    if (!eng || eng.reviveUsed) return;
    eng.reviveHero();
    setHud(eng.getSnapshot());
    setScreen('playing');
  };

  const handleBuyCampUpgrade = (id: CampUpgradeId) => {
    const def = CAMP_UPGRADES.find((u) => u.id === id);
    if (!def) return;
    setSave((prev) => {
      const rank = prev.campRanks[id] ?? 0;
      const cost = getUpgradeCost(def, rank);
      if (rank >= def.maxRank || prev.goldBank < cost) return prev;
      return {
        ...prev,
        goldBank: prev.goldBank - cost,
        campRanks: { ...prev.campRanks, [id]: rank + 1 },
      };
    });
    sfx.play('evolve');
  };

  const handleClaimQuest = (questId: string) => {
    setSave((prev) => {
      const q = prev.dailyQuests.quests.find((x) => x.id === questId);
      if (!q || q.claimed || q.progress < q.target) return prev;
      return {
        ...prev,
        goldBank: prev.goldBank + q.rewardGold,
        dailyQuests: {
          ...prev.dailyQuests,
          quests: prev.dailyQuests.quests.map((x) => (x.id === questId ? { ...x, claimed: true } : x)),
        },
      };
    });
    sfx.play('victory');
  };

  const handleShareRun = async (won: boolean) => {
    if (!hud) return;
    const packStr = hud.squad.map((s) => `${getMonsterDef(s.defId).name} ★${s.stars}`).join(', ');
    const text = `Beastpack: Wild Swarm (${mode === 'tower' ? 'Tower' : 'Survival'})\n${won ? 'VICTORY' : 'Run Ended'} • ${mode === 'tower' ? `Floor ${hud.wave}` : `Wave ${hud.wave}`} • Lv.${hud.level} • ${hud.kills} Kills\nPack: ${packStr}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Beastpack: Wild Swarm', text });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setShareToast('Run card copied!');
        window.setTimeout(() => setShareToast(null), 2000);
      }
    } catch {
      /* Dismissed */
    }
  };

  const handleEquipSkin = (skinId: string) => {
    setSave((prev) => ({ ...prev, equippedSkinId: skinId }));
    if (engineRef.current) engineRef.current.heroSkinId = skinId;
    sfx.play('gem');
  };

  const handleUnlockSkinGold = (skinId: string, cost: number) => {
    setSave((prev) => {
      if (prev.goldBank < cost || prev.ownedSkins.includes(skinId)) return prev;
      return {
        ...prev,
        goldBank: prev.goldBank - cost,
        ownedSkins: [...prev.ownedSkins, skinId],
        equippedSkinId: skinId,
      };
    });
    if (engineRef.current) engineRef.current.heroSkinId = skinId;
    sfx.play('evolve');
  };

  const handleEquipPack = (packSkinId: string) => {
    setSave((prev) => ({ ...prev, equippedPackSkinId: packSkinId }));
    if (engineRef.current) engineRef.current.packSkinId = packSkinId;
    sfx.play('gem');
  };

  const handleUnlockPackGold = (packSkinId: string, cost: number) => {
    setSave((prev) => {
      if (prev.goldBank < cost || prev.ownedPackSkins.includes(packSkinId)) return prev;
      return {
        ...prev,
        goldBank: prev.goldBank - cost,
        ownedPackSkins: [...prev.ownedPackSkins, packSkinId],
        equippedPackSkinId: packSkinId,
      };
    });
    if (engineRef.current) engineRef.current.packSkinId = packSkinId;
    sfx.play('evolve');
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'playing') return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      joyRef.current.active = false;
      joyRef.current.moved = true;
      return;
    }
    setInspectedBeastId(null);
    setShowPackDrawer(false);
    sfx.unlock();
    joyRef.current = { active: false, moved: false, pointerId: e.pointerId, ox: e.clientX, oy: e.clientY, cx: e.clientX, cy: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointersRef.current.size === 2 && pinchDistRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (dist > 10 && pinchDistRef.current > 10) {
        const delta = (dist - pinchDistRef.current) / 220;
        pinchDistRef.current = dist;
        setZoomLevel(zoomRef.current + delta);
      }
      return;
    }
    if (e.pointerId !== joyRef.current.pointerId) return;
    const dx = e.clientX - joyRef.current.ox;
    const dy = e.clientY - joyRef.current.oy;
    const d = Math.hypot(dx, dy);
    if (!joyRef.current.moved && d > 9) {
      joyRef.current.moved = true;
      joyRef.current.active = true;
    }
    if (!joyRef.current.active) return;
    const maxR = 44;
    const clamped = Math.min(maxR, d);
    const nx = d > 0 ? dx / d : 0;
    const ny = d > 0 ? dy / d : 0;
    joyRef.current.cx = joyRef.current.ox + nx * clamped;
    joyRef.current.cy = joyRef.current.oy + ny * clamped;
    if (engineRef.current) {
      engineRef.current.moveInputX = nx * (clamped / maxR);
      engineRef.current.moveInputY = ny * (clamped / maxR);
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
    if (e.pointerId !== joyRef.current.pointerId) return;
    const wasTap = !joyRef.current.moved;
    joyRef.current.active = false;
    joyRef.current.moved = false;
    joyRef.current.pointerId = -1;
    if (engineRef.current) {
      engineRef.current.moveInputX = 0;
      engineRef.current.moveInputY = 0;
      if (wasTap && canvasRef.current && screen === 'playing') {
        const rect = canvasRef.current.getBoundingClientRect();
        const { scale, camX, camY } = computeCameraTransform(
          rect.width,
          rect.height,
          engineRef.current.heroX,
          engineRef.current.heroY,
          zoomRef.current,
        );
        const worldX = camX + (e.clientX - rect.left) / scale;
        const worldY = camY + (e.clientY - rect.top) / scale;
        engineRef.current.tryFocusEnemyAt(worldX, worldY);
      }
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (screen !== 'playing') return;
    setZoomLevel(zoomRef.current + (e.deltaY < 0 ? 0.1 : -0.1));
  };

  const inspectedEntry = hud?.squad.find((s) => s.defId === inspectedBeastId) ?? null;
  const waveProgressPct = hud
    ? Math.max(0, Math.min(100, ((hud.waveTotalEnemies - hud.waveRemainingEnemies) / hud.waveTotalEnemies) * 100))
    : 0;

  return (
    <div className={`game-root ${save.settings.reduceMotion ? 'reduce-motion' : ''}`}>
      <canvas
        ref={canvasRef}
        className="battle-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      />

      {/* ==================== TITLE SCREEN ==================== */}
      {screen === 'title' && (
        <div className="title-overlay">
          <div className="title-top">
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="bestiary-pill-btn"
                onClick={() => {
                  setHasNewBestiary(false);
                  setShowBestiary(true);
                }}
                aria-label="Bestiary"
              >
                <span>📖 Bestiary</span>
                <span className="bestiary-count">{save.discoveredMonsters.length}/{ALL_MONSTERS.length}</span>
                {hasNewBestiary && <span className="new-dot" aria-label="New discovery" />}
              </button>
              <button
                className="bestiary-pill-btn"
                onClick={() => setShowWardrobe(true)}
                aria-label="Hero Skins"
              >
                <span>👑 Skins</span>
                <span className="bestiary-count">
                  {save.supporterOwned ? 16 : save.ownedSkins.length + save.ownedPackSkins.length}/16
                </span>
              </button>
              <button
                className="bestiary-pill-btn"
                onClick={() => setShowCamp(true)}
                aria-label="Camp & Quests"
              >
                <span>⛺ Camp</span>
                {claimableQuests > 0 && <span className="new-dot" aria-label="Quest ready" />}
              </button>
            </div>

            <div className="title-stats">
              <span className="stat-pill">🏆 {save.totalWins}</span>
              <span className="stat-pill">Survival W{save.bestSurvivalWave || 0}</span>
              <span className="stat-pill">Tower F{save.bestTowerFloor || 0}</span>
            </div>

            <button className="icon-btn" onClick={() => setShowSettings(true)} aria-label="Settings">
              ⚙
            </button>
          </div>

          <div className="title-center">
            <h1 className="logo-title">BEASTPACK</h1>
            <div className="logo-banner">WILD SWARM</div>
            <p className="logo-sub">Draft quirky beasts • Evolve ★3 • Defeat the Eclipse Dragon</p>
          </div>

          <div className="title-bottom-modes">
            <button className="btn btn-sculpted btn-mode-survival" onClick={() => startGame('survival')}>
              ⚔ SURVIVAL
            </button>
            <button className="btn btn-sculpted btn-mode-tower" onClick={() => startGame('tower')}>
              🏰 TOWER
            </button>
          </div>
        </div>
      )}

      {/* ==================== ACTIVE GAME HUD ==================== */}
      {(screen === 'playing' || screen === 'draft' || screen === 'paused') && hud && (
        <div className="hud-layer">
          <div className="hud-top-grid">
            {/* TOP-LEFT: Unified RPG Commander Frame + Rally Pulse Ring + Combo Badge */}
            <div className="commander-col">
              <div className="commander-frame">
                <div
                  className="commander-avatar"
                  style={{
                    background: `conic-gradient(#ffe066 ${Math.round(hud.heroRallyReadyPct * 360)}deg, rgba(20, 26, 40, 0.9) ${Math.round(hud.heroRallyReadyPct * 360)}deg)`,
                  }}
                >
                  <img src={heroAvatarUrl} alt="Pack Leader" draggable={false} />
                  <span className="commander-lvl">{hud.level}</span>
                </div>
                <div className="commander-bars">
                  <div className="hp-bar-wrap">
                    <div className="hp-bar-fill" style={{ width: `${(hud.heroHp / hud.heroMaxHp) * 100}%` }} />
                    <span className="bar-txt">❤ {hud.heroHp}/{hud.heroMaxHp}</span>
                  </div>
                  <div className="xp-bar-wrap">
                    <div className="xp-bar-fill" style={{ width: `${Math.min(100, (hud.xp / hud.xpToNext) * 100)}%` }} />
                    <span className="bar-txt">XP {hud.xp}/{hud.xpToNext}</span>
                  </div>
                </div>
              </div>
              {hud.comboCount >= 3 && (
                <div className="combo-badge">🔥 {hud.comboCount}× COMBO</div>
              )}
            </div>

            {/* TOP-CENTER: Wave Progress OR Boss HP Bar ONLY (traits moved into Pack & Pause!) */}
            <div className="center-tracker">
              {hud.bossName ? (
                <div className="boss-bar-wrap">
                  <div className="boss-bar-label">
                    {hud.bossName} • {hud.bossTitle}
                  </div>
                  <div className="boss-track">
                    <div className="boss-fill" style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }} />
                    <span className="bar-txt">{hud.bossHp} / {hud.bossMaxHp}</span>
                  </div>
                </div>
              ) : (
                <div className="wave-tracker">
                  <div className="wave-tracker-label">
                    <span>{mode === 'tower' ? `FLOOR ${hud.wave}/${hud.maxWaves}` : `WAVE ${hud.wave}`}</span>
                    <span className="wave-rem">{hud.waveRemainingEnemies} left</span>
                  </div>
                  <div className="wave-track">
                    <div className="wave-fill" style={{ width: `${waveProgressPct}%` }} />
                  </div>
                </div>
              )}
            </div>

            {/* TOP-RIGHT: Icon counters + Utility buttons */}
            <div className="hud-right">
              <span className="hud-chip" title="Kills">⚔ {hud.kills}</span>
              <span className="hud-chip gold-chip" title="Gold">
                <span className="coin-dot" /> {hud.gold}
              </span>
              <button className={`hud-btn ${save.settings.autoRally ? 'active' : ''}`} onClick={handleToggleAuto}>
                Auto
              </button>
              <button className="hud-btn" onClick={togglePause} aria-label="Pause">
                ⏸
              </button>
            </div>
          </div>

          {hud.waveBanner && !hud.bossIntro && (
            <div className="wave-banner">
              <strong>{hud.waveBanner}</strong>
              <span>{hud.biomeTitle}</span>
            </div>
          )}

          {hud.bossIntro && (
            <div className="boss-intro-banner">
              <span>{hud.bossIntro.subtitle}</span>
              <strong>{hud.bossIntro.title}</strong>
            </div>
          )}

          {/* Compact vertical ＋ / － Zoom buttons tucked right beside the top-right Minimap */}
          <div className="zoom-stack-top" aria-label="Map Zoom">
            <button
              type="button"
              className="zoom-btn"
              aria-label="Zoom in"
              onPointerDown={(e) => {
                e.stopPropagation();
                setZoomLevel((save.settings.zoomLevel ?? 1) + 0.15);
              }}
            >
              ＋
            </button>
            <button
              type="button"
              className="zoom-btn"
              aria-label="Zoom out"
              onPointerDown={(e) => {
                e.stopPropagation();
                setZoomLevel((save.settings.zoomLevel ?? 1) - 0.15);
              }}
            >
              －
            </button>
          </div>

          {/* BOTTOM ROW: Compact Collapsible Pack Toggle (with subtle toast) + dedicated Dash */}
          <div className="hud-bottom-row">
            <div className="pack-toggle-wrap">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className={`pack-toggle-btn ${showPackDrawer ? 'open' : ''} ${hud.spotlight ? 'pack-pulse' : ''}`}
                  onClick={() => {
                    setShowPackDrawer((v) => !v);
                    setInspectedBeastId(null);
                  }}
                >
                  <span>🐾 Pack</span>
                  <span className="bestiary-count">{hud.squad.length}</span>
                  <span className="pack-caret">{showPackDrawer ? '▾' : '▴'}</span>
                </button>
                {hud.spotlight && !showPackDrawer && (
                  <span className="pack-tiny-toast" style={{ borderColor: hud.spotlight.accentColor }}>
                    {hud.spotlight.tagline} {hud.spotlight.name}
                  </span>
                )}
              </div>

              {showPackDrawer && (
                <div className="pack-drawer">
                  {hud.activeTraits.length > 0 && (
                    <div className="drawer-traits">
                      {hud.activeTraits.map((tr) => {
                        const info = TRAIT_LIST.find((x) => x.trait === tr.trait)!;
                        return (
                          <span
                            key={tr.trait}
                            className={`trait-chip tier-${tr.tier}`}
                            style={{ borderColor: info.color, color: info.color }}
                          >
                            {info.name} {tr.count}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <div className="pack-drawer-grid">
                    {hud.squad.map((entry) => {
                      const def = getMonsterDef(entry.defId);
                      const readyPct = hud.squadCooldowns[entry.defId] ?? 0;
                      const deg = Math.round(readyPct * 360);
                      const spawnCount = (def.squadCount ?? 1) + (entry.stars === 3 ? 1 : 0);
                      const isOpen = inspectedBeastId === entry.defId;
                      return (
                        <button
                          key={entry.defId}
                          type="button"
                          className={`dock-badge rarity-${def.rarity} ${isOpen ? 'open' : ''}`}
                          style={{
                            background: `conic-gradient(${def.accentColor} ${deg}deg, rgba(16, 20, 32, 0.92) ${deg}deg)`,
                          }}
                          onClick={() => setInspectedBeastId(isOpen ? null : entry.defId)}
                          title={def.name}
                        >
                          <div className="dock-inner">
                            <MonsterPortrait defId={def.id} size={56} className="dock-img" alt={def.name} />
                          </div>
                          <span className="dock-stars">{'★'.repeat(entry.stars)}</span>
                          {spawnCount > 1 && <span className="dock-count">×{spawnCount}</span>}
                        </button>
                      );
                    })}
                  </div>

                  {inspectedEntry && (() => {
                    const def = getMonsterDef(inspectedEntry.defId);
                    const ev = getEvolvedStats(def.id, inspectedEntry.stars);
                    return (
                      <div className="drawer-detail" onClick={() => setInspectedBeastId(null)}>
                        <div className="dock-pop-head">
                          <strong>{def.name}</strong>
                          <span className="dock-pop-stars">{'★'.repeat(inspectedEntry.stars)}</span>
                        </div>
                        <div className="dock-pop-skill">{def.skillName}</div>
                        <p>{def.skillDetail}</p>
                        <div className="dock-pop-stats">
                          <span>❤ {ev.hp}</span>
                          <span>⚔ {ev.damage}</span>
                          <span>⏱ {ev.cooldown}s</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Dedicated bottom-right DASH button — onPointerDown fires instantly during multi-touch joystick drag! */}
            <button
              type="button"
              className={`dash-btn dash-corner ${hud.heroDashReadyPct >= 1 ? 'ready' : ''}`}
              disabled={hud.heroDashReadyPct < 1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                handleDash();
              }}
              aria-label="Dash"
              style={{
                background: `conic-gradient(#5cf0ff ${Math.round(hud.heroDashReadyPct * 360)}deg, rgba(16, 20, 32, 0.9) ${Math.round(hud.heroDashReadyPct * 360)}deg)`,
              }}
            >
              <span className="dash-inner">DASH</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== 3-CARD DRAFT ==================== */}
      {screen === 'draft' && hud && (
        <DraftOverlay
          level={draftLevel}
          pendingCount={hud.pendingDrafts}
          cards={draftCards}
          squad={hud.squad}
          rerollsLeft={engineRef.current?.rerollsLeft ?? 0}
          adRerollUsed={engineRef.current?.adRerollUsed ?? false}
          onReroll={handleRerollDraft}
          onPick={handleDraftPick}
          onSkip={() => handleDraftPick(null)}
        />
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {screen === 'paused' && (
        <div className="modal-backdrop">
          <div className="result-modal pause-modal">
            <h2>Paused</h2>
            <p>{mode === 'tower' ? `Tower Floor ${hud?.wave ?? 1}` : `Survival Wave ${hud?.wave ?? 1}`}</p>
            {hud && hud.squad.length > 0 && (
              <div className="pause-squad">
                <div className="pause-squad-title">Active Pack ({hud.squad.length})</div>
                {hud.activeTraits.length > 0 && (
                  <div className="drawer-traits" style={{ justifyContent: 'center' }}>
                    {hud.activeTraits.map((tr) => {
                      const info = TRAIT_LIST.find((x) => x.trait === tr.trait)!;
                      return (
                        <span
                          key={tr.trait}
                          className={`trait-chip tier-${tr.tier}`}
                          style={{ borderColor: info.color, color: info.color }}
                        >
                          {info.name} {tr.count}{tr.tier === 2 ? ' (MAX)' : tr.tier === 1 ? ' ★' : ''}
                        </span>
                      );
                    })}
                  </div>
                )}
                <div className="pause-squad-grid">
                  {hud.squad.map((s) => {
                    const def = getMonsterDef(s.defId);
                    return (
                      <div key={s.defId} className="pause-beast-chip">
                        <MonsterPortrait defId={def.id} size={44} className="pause-beast-img" alt={def.name} />
                        <div>
                          <strong>{def.name}</strong>
                          <span>{'★'.repeat(s.stars)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="btn-row">
              <button className="btn btn-secondary" onClick={() => setShowSettings(true)}>
                Settings
              </button>
              <button className="btn btn-sculpted btn-mode-survival" style={{ minWidth: 0, fontSize: '1rem', padding: '10px' }} onClick={togglePause}>
                Resume
              </button>
            </div>
            <button className="btn btn-ghost full-width" style={{ marginTop: 8 }} onClick={handleBackHome}>
              Return to Title
            </button>
          </div>
        </div>
      )}

      {/* ==================== VICTORY / DEFEAT ==================== */}
      {(screen === 'victory' || screen === 'defeat') && hud && (
        <div className="modal-backdrop">
          <div className="result-modal">
            <h2>{screen === 'victory' ? 'Sanctum Cleared!' : 'Pack Overwhelmed'}</h2>
            <p>
              {screen === 'victory'
                ? 'You defeated the Eclipse Dragon!'
                : `Reached ${mode === 'tower' ? `Floor ${hud.wave}` : `Wave ${hud.wave}`} in ${hud.biomeTitle}.`}
            </p>
            <div className="result-grid">
              <div className="result-box"><span>Level</span><strong>{hud.level}</strong></div>
              <div className="result-box"><span>Kills</span><strong>{hud.kills}</strong></div>
              <div className="result-box"><span>Gold</span><strong>{hud.gold}</strong></div>
              <div className="result-box"><span>Pack Types</span><strong>{hud.squad.length}</strong></div>
            </div>
            <div className="btn-row">
              {screen === 'defeat' && engineRef.current && !engineRef.current.reviveUsed && (
                <button className="btn btn-mode-tower" style={{ minWidth: 0, fontSize: '0.92rem', padding: '10px' }} onClick={handleRevive}>
                  {ADS_ENABLED ? '▶ Revive' : 'Second Wind'}
                </button>
              )}
              {screen === 'victory' && (
                <button className="btn btn-sculpted btn-mode-tower" style={{ minWidth: 0, fontSize: '0.96rem', padding: '10px' }} onClick={handleContinueEndless}>
                  Endless »
                </button>
              )}
              <button className="btn btn-sculpted btn-mode-survival" style={{ minWidth: 0, fontSize: '0.96rem', padding: '10px' }} onClick={() => startGame(mode)}>
                Play Again
              </button>
            </div>
            <div className="btn-row" style={{ marginTop: 8 }}>
              <button className="btn btn-secondary" onClick={() => handleShareRun(screen === 'victory')}>
                {shareToast ?? 'Share Card'}
              </button>
              <button className="btn btn-ghost" onClick={handleBackHome}>
                Title Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {showBestiary && <BestiaryModal save={save} onClose={() => setShowBestiary(false)} />}
      {showCamp && (
        <CampModal
          save={save}
          onBuyUpgrade={handleBuyCampUpgrade}
          onClaimQuest={handleClaimQuest}
          onClose={() => setShowCamp(false)}
        />
      )}
      {showWardrobe && (
        <WardrobeModal
          save={save}
          onEquip={handleEquipSkin}
          onUnlockGold={handleUnlockSkinGold}
          onEquipPack={handleEquipPack}
          onUnlockPackGold={handleUnlockPackGold}
          onClose={() => setShowWardrobe(false)}
        />
      )}
      {showSettings && (
        <SettingsModal
          settings={save.settings}
          onUpdate={handleUpdateSettings}
          onReset={() => {
            const fresh = createDefaultSave();
            setSave(fresh);
            setShowSettings(false);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};
