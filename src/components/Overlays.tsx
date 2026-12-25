import React, { useState } from 'react';
import { getCardSynergyHints, getEvolvedStats } from '../game/draft';
import { CAMP_UPGRADES, getUpgradeCost, type CampUpgradeId } from '../game/meta';
import { ALL_MONSTERS, TRAIT_LIST, getMonsterDef } from '../game/monsters';
import { renderHeroPortraitDataUrl } from '../game/renderer';
import { HERO_SKINS, PACK_SKINS } from '../game/skins';
import type { DraftCard, GameSettings, MetaSave, SquadEntry } from '../game/types';
import {
  ADS_ENABLED,
  BILLING_ENABLED,
  getEffectiveHeroSkinGoldCost,
  getEffectivePackSkinGoldCost,
} from '../platform/monetization';
import { MonsterPortrait } from './MonsterPortrait';

export const DraftOverlay: React.FC<{
  level: number;
  pendingCount: number;
  cards: DraftCard[];
  squad: readonly SquadEntry[];
  rerollsLeft: number;
  adRerollUsed: boolean;
  onReroll: (viaAd: boolean) => void;
  onPick: (card: DraftCard) => void;
  onSkip: () => void;
}> = ({ level, pendingCount, cards, squad, rerollsLeft, adRerollUsed, onReroll, onPick, onSkip }) => {
  const [flippedIds, setFlippedIds] = useState<Set<string>>(new Set());

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="modal-backdrop">
      <div className="draft-shell">
        <div className="draft-header">
          <div className="draft-left-badge">{pendingCount > 1 ? `+${pendingCount - 1} more` : `Lv.${level}`}</div>
          <div className="draft-title-block">
            <h2>Level {level}! Choose a Beast</h2>
            <p>Tap any card to flip for full skill details</p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {rerollsLeft > 0 ? (
              <button className="btn btn-sm btn-secondary" onClick={() => onReroll(false)}>
                Reroll ({rerollsLeft})
              </button>
            ) : (
              !adRerollUsed && (
                <button className="btn btn-sm btn-secondary" onClick={() => onReroll(true)}>
                  {ADS_ENABLED ? '▶ Ad Reroll' : 'Bonus Reroll'}
                </button>
              )
            )}
            <button className="btn btn-sm btn-skip" onClick={onSkip}>
              Skip (+15g) »
            </button>
          </div>
        </div>

        <div className="draft-cards">
          {cards.map((card, idx) => {
            const def = getMonsterDef(card.defId);
            const ev = getEvolvedStats(def.id, card.nextStars);
            const prevEv =
              card.kind === 'evolve'
                ? getEvolvedStats(def.id, Math.max(1, card.nextStars - 1) as 1 | 2 | 3)
                : null;
            const hints = getCardSynergyHints(squad, card);
            const flipped = flippedIds.has(card.id);

            return (
              <div
                key={card.id}
                className={`draft-card rarity-${def.rarity} ${flipped ? 'flipped' : ''}`}
                style={{ animationDelay: `${idx * 70}ms` }}
                onClick={() => toggleFlip(card.id)}
              >
                {(def.rarity === 'epic' || def.rarity === 'legendary') && (
                  <div className="card-foil-shimmer" aria-hidden="true" />
                )}

                <span className="card-flip-badge" aria-hidden="true">↻</span>

                <div className="draft-card-banner">{card.label}</div>
                <div className="draft-card-sub">
                  {card.copiesBadge}
                  {card.kind === 'evolve' && card.nextStars === 3 ? ' • +1 Spawn!' : ''}
                </div>

                {!flipped ? (
                  <>
                    <div className="draft-portrait-box">
                      <MonsterPortrait defId={def.id} size={112} className="draft-portrait" alt={def.name} />
                    </div>
                    <h3 className="draft-name">{def.name}</h3>
                    <div className="draft-stars">
                      {'★'.repeat(card.nextStars)}
                      {'☆'.repeat(3 - card.nextStars)}
                    </div>
                    <div className="draft-skill-name">{def.skillName}</div>
                    <p className="draft-desc">{def.shortSkill}</p>

                    <div className="draft-stats">
                      {prevEv ? (
                        <>
                          <span className="delta-chip">❤ {prevEv.hp} → <b>{ev.hp}</b></span>
                          <span className="delta-chip">⚔ {prevEv.damage} → <b>{ev.damage}</b></span>
                        </>
                      ) : (
                        <>
                          <span>❤ {ev.hp}</span>
                          <span>⚔ {ev.damage}</span>
                        </>
                      )}
                    </div>

                    {hints.length > 0 && (
                      <div className="synergy-hint-list">
                        {hints.slice(0, 1).map((h) => (
                          <div
                            key={h.trait}
                            className="synergy-hint-pill"
                            style={{ borderColor: h.color, color: '#fff8d6' }}
                          >
                            ✦ {h.label}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="trait-pills">
                      {def.traits.map((t) => {
                        const info = TRAIT_LIST.find((x) => x.trait === t)!;
                        return (
                          <span key={t} className="trait-pill" style={{ borderColor: info.color, color: info.color }}>
                            {info.name}
                          </span>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="draft-back">
                    <h3>{def.name}</h3>
                    <span className="draft-back-tag">{def.tagline}</span>
                    <div className="draft-skill-name">{def.skillName}</div>
                    <p className="draft-back-detail">{def.skillDetail}</p>
                    <div className="draft-stats">
                      <span>❤ {ev.hp} HP</span>
                      <span>⚔ {ev.damage} DMG</span>
                      <span>⏱ {ev.cooldown}s</span>
                    </div>
                    <span className="draft-flip-hint">Tap to flip back</span>
                  </div>
                )}

                <button
                  className="btn btn-choose"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPick(card);
                  }}
                >
                  Choose
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const BestiaryModal: React.FC<{ save: MetaSave; onClose: () => void }> = ({ save, onClose }) => {
  const [tab, setTab] = useState<'ally' | 'enemy'>('ally');
  const seen = new Set(save.discoveredMonsters);
  const filtered = ALL_MONSTERS.filter((m) => m.role === tab);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="panel-modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>Bestiary ({save.discoveredMonsters.length}/{ALL_MONSTERS.length})</h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <div className="seg-tabs">
          <button className={tab === 'ally' ? 'active' : ''} onClick={() => setTab('ally')}>
            Allies (19)
          </button>
          <button className={tab === 'enemy' ? 'active' : ''} onClick={() => setTab('enemy')}>
            Enemies &amp; Bosses (8)
          </button>
        </div>
        <div className="bestiary-grid">
          {filtered.map((m) => {
            const known = seen.has(m.id);
            return (
              <div key={m.id} className={`beast-card rarity-${m.rarity} ${known ? '' : 'unknown'}`}>
                <div className="beast-thumb">
                  {known ? (
                    <MonsterPortrait defId={m.id} size={84} className="beast-img" alt={m.name} />
                  ) : (
                    <span className="unknown-q">?</span>
                  )}
                </div>
                <strong>{known ? m.name : 'Undiscovered'}</strong>
                {known && <span>{m.skillName}</span>}
                {known && <p>{m.shortSkill}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const WardrobeModal: React.FC<{
  save: MetaSave;
  onEquip: (skinId: string) => void;
  onUnlockGold: (skinId: string, cost: number) => void;
  onEquipPack: (packSkinId: string) => void;
  onUnlockPackGold: (packSkinId: string, cost: number) => void;
  onClose: () => void;
}> = ({
  save,
  onEquip,
  onUnlockGold,
  onEquipPack,
  onUnlockPackGold,
  onClose,
}) => {
  const [tab, setTab] = useState<'hero' | 'pack'>('hero');
  const heroOwnedCount = save.supporterOwned ? HERO_SKINS.length : save.ownedSkins.length;
  const packOwnedCount = save.supporterOwned ? PACK_SKINS.length : save.ownedPackSkins.length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="panel-modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>Skins Wardrobe</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="hud-chip gold-chip"><span className="coin-dot" /> {save.goldBank}</span>
            <button className="icon-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="seg-tabs">
          <button className={tab === 'hero' ? 'active' : ''} onClick={() => setTab('hero')}>
            Hero Skins ({heroOwnedCount}/{HERO_SKINS.length})
          </button>
          <button className={tab === 'pack' ? 'active' : ''} onClick={() => setTab('pack')}>
            Pack Skins ({packOwnedCount}/{PACK_SKINS.length})
          </button>
        </div>

        {save.supporterOwned ? (
          <div className="supporter-owned">✓ All 16 Skins Unlocked!</div>
        ) : (
          <div className="supporter-banner">
            <div>
              <strong>Offline Edition — All 12 Hero + 4 Pack Skins Earnable!</strong>
              <span>
                {BILLING_ENABLED
                  ? 'Unlock with Gold or via Google Play.'
                  : 'Play Survival, Tower & Daily Quests to earn Gold — zero ads, zero paywalls.'}
              </span>
            </div>
            <span className="hud-chip gold-chip">
              <span className="coin-dot" /> {heroOwnedCount + packOwnedCount}/16
            </span>
          </div>
        )}

        {tab === 'hero' ? (
          <div className="skins-grid">
            {HERO_SKINS.map((skin) => {
              const owned = save.supporterOwned || save.ownedSkins.includes(skin.id);
              const equipped = save.equippedSkinId === skin.id;
              const portrait = renderHeroPortraitDataUrl(skin.id, 92);
              const goldCost = getEffectiveHeroSkinGoldCost(skin);
              return (
                <div key={skin.id} className={`skin-card rarity-${skin.rarity} ${equipped ? 'equipped' : ''}`}>
                  <div className="skin-thumb" style={{ background: `radial-gradient(circle, ${skin.glowColor}33, #121722)` }}>
                    <img src={portrait} alt={skin.name} className="skin-img" draggable={false} />
                  </div>
                  <strong>{skin.name}</strong>
                  <span className="skin-note">{skin.perkNote}</span>

                  {equipped ? (
                    <span className="skin-status equipped">✓ Equipped</span>
                  ) : owned ? (
                    <button className="btn btn-sm btn-secondary full-width" onClick={() => onEquip(skin.id)}>
                      Equip
                    </button>
                  ) : (
                    <button
                      className="btn btn-sm btn-mode-tower full-width"
                      style={{ minWidth: 0, fontSize: '0.72rem', padding: '5px 8px' }}
                      disabled={save.goldBank < goldCost}
                      onClick={() => onUnlockGold(skin.id, goldCost)}
                    >
                      Unlock {goldCost}g
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="skins-grid">
            {PACK_SKINS.map((ps) => {
              const owned = save.supporterOwned || save.ownedPackSkins.includes(ps.id);
              const equipped = save.equippedPackSkinId === ps.id;
              const goldCost = getEffectivePackSkinGoldCost(ps);
              return (
                <div key={ps.id} className={`skin-card rarity-${ps.rarity} ${equipped ? 'equipped' : ''}`}>
                  <div
                    className="skin-thumb"
                    style={{
                      background: `radial-gradient(circle, ${ps.auraColor}, #121722)`,
                      borderColor: ps.ringColor,
                      borderWidth: 3,
                    }}
                  >
                    <div style={{ filter: ps.filterCss, display: 'flex' }}>
                      <MonsterPortrait
                        defId="pebble_knight"
                        size={74}
                        className="skin-img"
                        alt={ps.name}
                      />
                    </div>
                  </div>
                  <strong>{ps.name}</strong>
                  <span className="skin-note">{ps.perkNote}</span>

                  {equipped ? (
                    <span className="skin-status equipped">✓ Equipped</span>
                  ) : owned ? (
                    <button className="btn btn-sm btn-secondary full-width" onClick={() => onEquipPack(ps.id)}>
                      Equip
                    </button>
                  ) : (
                    <button
                      className="btn btn-sm btn-mode-tower full-width"
                      style={{ minWidth: 0, fontSize: '0.72rem', padding: '5px 8px' }}
                      disabled={save.goldBank < goldCost}
                      onClick={() => onUnlockPackGold(ps.id, goldCost)}
                    >
                      Unlock {goldCost}g
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const CampModal: React.FC<{
  save: MetaSave;
  onBuyUpgrade: (id: CampUpgradeId) => void;
  onClaimQuest: (questId: string) => void;
  onClose: () => void;
}> = ({ save, onBuyUpgrade, onClaimQuest, onClose }) => {
  const [tab, setTab] = useState<'upgrades' | 'quests'>('upgrades');
  const readyCount = save.dailyQuests.quests.filter((q) => !q.claimed && q.progress >= q.target).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="panel-modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>Camp &amp; Quests</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="hud-chip gold-chip"><span className="coin-dot" /> {save.goldBank}</span>
            <button className="icon-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="seg-tabs">
          <button className={tab === 'upgrades' ? 'active' : ''} onClick={() => setTab('upgrades')}>
            Camp Upgrades (6)
          </button>
          <button className={tab === 'quests' ? 'active' : ''} onClick={() => setTab('quests')}>
            Daily Quests {readyCount > 0 ? `(${readyCount}!)` : ''}
          </button>
        </div>

        {tab === 'upgrades' ? (
          <div className="camp-grid">
            {CAMP_UPGRADES.map((u) => {
              const rank = save.campRanks[u.id] ?? 0;
              const maxed = rank >= u.maxRank;
              const cost = getUpgradeCost(u, rank);
              const canAfford = save.goldBank >= cost;
              return (
                <div key={u.id} className="camp-card">
                  <div className="camp-card-top">
                    <span className="camp-icon">{u.icon}</span>
                    <div>
                      <strong>{u.name}</strong>
                      <span className="camp-rank">Lv.{rank}/{u.maxRank}</span>
                    </div>
                  </div>
                  <p>{u.desc}</p>
                  {maxed ? (
                    <span className="skin-status equipped">MAXED</span>
                  ) : (
                    <button
                      className="btn btn-sm btn-mode-tower full-width"
                      style={{ minWidth: 0, fontSize: '0.76rem', padding: '6px 8px' }}
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(u.id)}
                    >
                      Upgrade {cost}g
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="quest-list">
            {save.dailyQuests.quests.map((q) => {
              const done = q.progress >= q.target;
              const pct = Math.min(100, (q.progress / q.target) * 100);
              return (
                <div key={q.id} className={`quest-row ${done && !q.claimed ? 'ready' : ''}`}>
                  <div className="quest-body">
                    <strong>{q.label}</strong>
                    <div className="quest-bar">
                      <div className="quest-fill" style={{ width: `${pct}%` }} />
                      <span>{Math.min(q.target, q.progress)} / {q.target}</span>
                    </div>
                  </div>
                  {q.claimed ? (
                    <span className="skin-status equipped">✓ Claimed</span>
                  ) : done ? (
                    <button
                      className="btn btn-sm btn-mode-survival"
                      style={{ minWidth: 0, fontSize: '0.78rem', padding: '7px 12px' }}
                      onClick={() => onClaimQuest(q.id)}
                    >
                      +{q.rewardGold}g
                    </button>
                  ) : (
                    <span className="hud-chip gold-chip"><span className="coin-dot" /> {q.rewardGold}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<{
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}> = ({ settings, onUpdate, onReset, onClose }) => {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="panel-modal narrow" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>Settings</h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <div className="settings-list">
          <label className="setting-row">
            <span>Sound Effects</span>
            <input type="checkbox" checked={settings.soundEnabled} onChange={(e) => onUpdate({ soundEnabled: e.target.checked })} />
          </label>
          <label className="setting-row">
            <span>Background Music</span>
            <input type="checkbox" checked={settings.musicEnabled} onChange={(e) => onUpdate({ musicEnabled: e.target.checked })} />
          </label>
          <label className="setting-row">
            <span>Haptic Feedback</span>
            <input type="checkbox" checked={settings.hapticsEnabled} onChange={(e) => onUpdate({ hapticsEnabled: e.target.checked })} />
          </label>
          <label className="setting-row">
            <span>Auto-Rally Hero AI</span>
            <input type="checkbox" checked={settings.autoRally} onChange={(e) => onUpdate({ autoRally: e.target.checked })} />
          </label>
          <label className="setting-row">
            <span>Reduce Motion</span>
            <input type="checkbox" checked={settings.reduceMotion} onChange={(e) => onUpdate({ reduceMotion: e.target.checked })} />
          </label>
          <label className="setting-row">
            <span>Low-End Smooth Mode</span>
            <input type="checkbox" checked={settings.lowEndMode} onChange={(e) => onUpdate({ lowEndMode: e.target.checked })} />
          </label>
        </div>
        <p className="controls-hint">Controls: WASD / Arrows or touch-drag to move • Space / Shift or Dash button to dodge • Tap an enemy to Focus Mark • Pinch or －/＋ to zoom!</p>
        {confirm ? (
          <div className="btn-row">
            <button className="btn btn-secondary" onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn btn-danger" onClick={onReset}>Erase Save</button>
          </div>
        ) : (
          <button className="btn btn-ghost full-width" onClick={() => setConfirm(true)}>Reset Local Progress</button>
        )}
      </div>
    </div>
  );
};
