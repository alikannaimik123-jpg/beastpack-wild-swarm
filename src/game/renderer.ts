import { drawChibiCreature, drawHeroRig } from './characters';
import type { GameEngine } from './engine';
import { BIOME_META, WORLD_HEIGHT, WORLD_WIDTH, getMonsterDef } from './monsters';
import { getHeroSkin, getPackSkin } from './skins';
import type { BiomeId } from './types';

const BIOME_CANVAS_CACHE = new Map<BiomeId, HTMLCanvasElement>();

function paintStaticBiome(ctx: CanvasRenderingContext2D, biome: BiomeId) {
  const meta = BIOME_META[biome];
  ctx.fillStyle = meta.ground;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  if (biome === 'meadow') {
    const beamGrad = ctx.createLinearGradient(0, 0, 720, 620);
    beamGrad.addColorStop(0, 'rgba(255, 244, 180, 0.14)');
    beamGrad.addColorStop(1, 'rgba(255, 244, 180, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(60, 0); ctx.lineTo(310, 0); ctx.lineTo(640, WORLD_HEIGHT); ctx.lineTo(310, WORLD_HEIGHT);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(620, 0); ctx.lineTo(820, 0); ctx.lineTo(1160, WORLD_HEIGHT); ctx.lineTo(900, WORLD_HEIGHT);
    ctx.closePath(); ctx.fill();

    const drawRoad = (expand: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, WORLD_HEIGHT * 0.51 - expand);
      ctx.bezierCurveTo(360, WORLD_HEIGHT * 0.34 - expand, 920, WORLD_HEIGHT * 0.7 - expand, WORLD_WIDTH, WORLD_HEIGHT * 0.44 - expand);
      ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT * 0.61 + expand);
      ctx.bezierCurveTo(920, WORLD_HEIGHT * 0.87 + expand, 360, WORLD_HEIGHT * 0.5 + expand, 0, WORLD_HEIGHT * 0.68 + expand);
      ctx.closePath();
      ctx.fill();
    };
    drawRoad(9, '#8c7143');
    drawRoad(0, meta.accent);
    drawRoad(-24, '#e6cc93');

    for (let i = 0; i < 48; i++) {
      const tx = ((i * 197 + 45) % (WORLD_WIDTH - 80)) + 40;
      const ty = ((i * 131 + 70) % (WORLD_HEIGHT - 120)) + 60;
      const roadCenter = WORLD_HEIGHT * (0.56 - (tx / WORLD_WIDTH - 0.5) * 0.08 + Math.sin(tx * 0.005) * 0.03);
      if (Math.abs(ty - roadCenter) < 92) {
        if (i % 4 === 0 && Math.abs(ty - roadCenter) > 58) {
          ctx.fillStyle = '#b89b6a';
          ctx.beginPath();
          ctx.ellipse(tx, ty, 6, 3.5, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }
      ctx.fillStyle = meta.groundAlt;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 24 + (i % 3) * 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.strokeStyle = '#3f7830';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx - 6, ty + 2);
        ctx.lineTo(tx - 10, ty - 9);
        ctx.moveTo(tx + 2, ty + 2);
        ctx.lineTo(tx + 3, ty - 11);
        ctx.moveTo(tx + 9, ty + 2);
        ctx.lineTo(tx + 14, ty - 8);
        ctx.stroke();
      } else if (i % 5 === 1) {
        const fc = i % 2 === 0 ? '#fff6d6' : '#ffcf5c';
        ctx.fillStyle = fc;
        ctx.beginPath();
        ctx.arc(tx - 8, ty - 4, 4, 0, Math.PI * 2);
        ctx.arc(tx + 5, ty - 7, 3.5, 0, Math.PI * 2);
        ctx.arc(tx + 12, ty + 1, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e88b35';
        ctx.beginPath();
        ctx.arc(tx - 8, ty - 4, 1.5, 0, Math.PI * 2);
        ctx.arc(tx + 5, ty - 7, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const rocks = [[360, 195], [1050, 210], [520, 690], [920, 645], [1560, 280], [1820, 920]];
    for (const [rx, ry] of rocks) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(rx, ry + 11, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8b9499'; ctx.strokeStyle = '#323a40'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(rx, ry, 20, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5c9e47';
      ctx.beginPath(); ctx.ellipse(rx - 5, ry - 7, 11, 5, -0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#5c3c22'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(155, 165); ctx.lineTo(295, 165); ctx.moveTo(155, 179); ctx.lineTo(295, 179); ctx.stroke();
    for (const fx of [165, 225, 285]) {
      ctx.fillStyle = '#784f2c'; ctx.strokeStyle = '#362111'; ctx.lineWidth = 2.5;
      ctx.fillRect(fx - 5, 152, 10, 38); ctx.strokeRect(fx - 5, 152, 10, 38);
    }

    const trees: [number, number, number][] = [
      [85, 105, 1.05], [140, 82, 0.85], [315, 76, 1.0], [540, 86, 0.92], [595, 100, 0.78],
      [890, 78, 1.0], [1160, 82, 1.05], [1220, 104, 0.82], [1345, 108, 1.0], [1760, 96, 1.0], [2020, 118, 0.9],
      [96, 755, 1.05], [160, 775, 0.85], [385, 772, 0.96], [760, 768, 1.02], [1080, 762, 1.0], [1330, 750, 1.05],
      [1680, 1120, 1.0], [1980, 1080, 1.05],
    ];
    for (const [x, y, s] of trees) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      drawPineTree(ctx, 0, 0, '#2d6b31', '#4b9e43');
      ctx.restore();
    }

    ctx.fillStyle = '#5c3c22'; ctx.strokeStyle = '#2b190b'; ctx.lineWidth = 2.5;
    ctx.fillRect(240, 310, 8, 44); ctx.strokeRect(240, 310, 8, 44);
    ctx.fillRect(240, 310, 20, 6);
  } else if (biome === 'frost') {
    ctx.fillStyle = meta.groundAlt;
    for (let i = 0; i < 20; i++) {
      const dx = (i * 211 + 60) % WORLD_WIDTH;
      const dy = (i * 149 + 80) % WORLD_HEIGHT;
      ctx.beginPath(); ctx.ellipse(dx, dy, 88, 30, 0.12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#a3d9f0'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.52, 245, 118, -0.05, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(WORLD_WIDTH * 0.45, WORLD_HEIGHT * 0.47, 92, 24, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(640, 405); ctx.lineTo(685, 430); ctx.lineTo(722, 412); ctx.stroke();

    const shards = [[180, 160], [420, 120], [1060, 140], [1280, 220], [210, 690], [1160, 680], [1700, 340], [1860, 920]];
    for (const [x, y] of shards) {
      ctx.fillStyle = 'rgba(30,70,100,0.22)';
      ctx.beginPath(); ctx.ellipse(x, y + 20, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#73d0f5'; ctx.strokeStyle = '#1f4f6b'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 18); ctx.lineTo(x - 6, y - 30); ctx.lineTo(x + 8, y - 10); ctx.lineTo(x + 18, y + 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    for (const [x, y] of [[120, 95], [185, 108], [700, 76], [1320, 95], [130, 760], [1300, 755]]) {
      drawPineTree(ctx, x, y, '#3f7694', '#edf7fc');
    }
  } else if (biome === 'caldera') {
    for (let i = 0; i < 24; i++) {
      const rx = (i * 193 + 90) % (WORLD_WIDTH - 120) + 60;
      const ry = (i * 137 + 90) % (WORLD_HEIGHT - 120) + 60;
      ctx.fillStyle = meta.groundAlt;
      ctx.beginPath(); ctx.ellipse(rx, ry, 28, 12, 0.2, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(18, 12, 32, 0.58)'; ctx.lineWidth = 3;
    for (let y = 0; y < WORLD_HEIGHT; y += 54) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_WIDTH, y); ctx.stroke();
      const offset = (Math.floor(y / 54) % 2) * 44;
      for (let x = offset; x < WORLD_WIDTH; x += 88) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 54); ctx.stroke();
      }
    }
    for (const [bx, by] of [[190, 175], [1250, 175], [190, 645], [1250, 645]]) {
      ctx.fillStyle = 'rgba(205, 110, 255, 0.16)';
      ctx.beginPath(); ctx.arc(bx, by, 56, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d2438'; ctx.strokeStyle = '#140f1a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  const grad = ctx.createRadialGradient(
    WORLD_WIDTH * 0.5,
    WORLD_HEIGHT * 0.5,
    WORLD_WIDTH * 0.28,
    WORLD_WIDTH * 0.5,
    WORLD_HEIGHT * 0.5,
    WORLD_WIDTH * 0.62,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(10,8,16,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
}

function getBiomeCanvas(biome: BiomeId): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = BIOME_CANVAS_CACHE.get(biome);
  if (cached) return cached;
  const off = document.createElement('canvas');
  off.width = WORLD_WIDTH;
  off.height = WORLD_HEIGHT;
  const octx = off.getContext('2d', { alpha: false });
  if (!octx) return null;
  paintStaticBiome(octx, biome);
  BIOME_CANVAS_CACHE.set(biome, off);
  return off;
}

function drawBiomeBackground(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  time: number,
  camX: number,
  camY: number,
  visibleW: number,
  visibleH: number,
  lowEndMode = false,
) {
  const cached = getBiomeCanvas(biome);
  if (cached) {
    const sx = Math.max(0, Math.floor(camX));
    const sy = Math.max(0, Math.floor(camY));
    const sw = Math.min(WORLD_WIDTH - sx, Math.ceil(visibleW) + 2);
    const sh = Math.min(WORLD_HEIGHT - sy, Math.ceil(visibleH) + 2);
    if (sw > 0 && sh > 0) ctx.drawImage(cached, sx, sy, sw, sh, sx, sy, sw, sh);
  } else {
    paintStaticBiome(ctx, biome);
  }
  if (lowEndMode) return;

  // Lightweight live ambient overlays (no gradients, minimal draw calls)
  if (biome === 'meadow') {
    ctx.fillStyle = 'rgba(255, 228, 128, 0.28)';
    ctx.beginPath(); ctx.arc(258, 323, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff0a6'; ctx.strokeStyle = '#2b190b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(258, 323, 7 + Math.sin(time * 4) * 1.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(255, 248, 194, 0.55)';
    for (let i = 0; i < 10; i++) {
      const px = (i * 197 + time * (16 + (i % 5) * 3)) % WORLD_WIDTH;
      const py = (i * 109 + Math.sin(time * 1.4 + i) * 24 + WORLD_HEIGHT) % WORLD_HEIGHT;
      if (px < camX - 20 || px > camX + visibleW + 20 || py < camY - 20 || py > camY + visibleH + 20) continue;
      ctx.beginPath(); ctx.arc(px, py, 2.5 + (i % 2), 0, Math.PI * 2); ctx.fill();
    }
  } else if (biome === 'frost') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 18; i++) {
      const sx = (i * 173 + Math.sin(time * 0.9 + i) * 32 + WORLD_WIDTH) % WORLD_WIDTH;
      const sy = (i * 89 + time * (38 + (i % 4) * 8)) % WORLD_HEIGHT;
      if (sx < camX - 20 || sx > camX + visibleW + 20 || sy < camY - 20 || sy > camY + visibleH + 20) continue;
      ctx.beginPath(); ctx.arc(sx, sy, 2.2 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  } else if (biome === 'caldera') {
    const lavaPulse = 0.55 + Math.sin(time * 3) * 0.2;
    ctx.strokeStyle = `rgba(255, 118, 40, ${lavaPulse})`; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(120, 0); ctx.lineTo(260, 240); ctx.lineTo(180, 520); ctx.lineTo(310, 820);
    ctx.moveTo(1180, 0); ctx.lineTo(1060, 290); ctx.lineTo(1210, 580); ctx.lineTo(1090, 820);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 224, 110, ${lavaPulse * 0.8})`; ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const ex = (i * 151 + Math.sin(time * 2 + i) * 20) % WORLD_WIDTH;
      const ey = WORLD_HEIGHT - ((i * 97 + time * (45 + (i % 4) * 14)) % WORLD_HEIGHT);
      if (ex < camX - 20 || ex > camX + visibleW + 20 || ey < camY - 20 || ey > camY + visibleH + 20) continue;
      ctx.fillStyle = i % 2 === 0 ? '#ffad42' : '#ff6b35';
      ctx.beginPath(); ctx.arc(ex, ey, 2.5 + (i % 2), 0, Math.PI * 2); ctx.fill();
    }
  } else {
    const pulse = 0.34 + Math.sin(time * 2.4) * 0.1;
    ctx.strokeStyle = `rgba(202, 130, 255, ${pulse})`; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, 265, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, 222, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e699ff';
    for (const [bx, by] of [[190, 175], [1250, 175], [190, 645], [1250, 645]]) {
      ctx.beginPath(); ctx.arc(bx, by - 4, 9 + Math.sin(time * 8 + bx) * 2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

const sortedUnitsBuf: GameEngine['units'] = [];

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number, dark: string, light: string) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 18, 28, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c3b22';
  ctx.fillRect(x - 6, y, 12, 18);
  ctx.strokeStyle = '#1c2419';
  ctx.lineWidth = 3;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(x - 28, y + 4);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 28, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 16);
  ctx.lineTo(x, y - 50);
  ctx.lineTo(x + 22, y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}


export function computeCameraTransform(
  canvasWidth: number,
  canvasHeight: number,
  heroX: number,
  heroY: number,
  zoom = 1,
) {
  const clampedZoom = Math.max(0.7, Math.min(1.45, zoom));
  const baseViewW = Math.min(WORLD_WIDTH, Math.max(920, canvasWidth * 1.05));
  const baseScale = Math.max(canvasWidth / baseViewW, canvasHeight / WORLD_HEIGHT);
  // Keep zoomed-out scale >= world-fit so empty margin never shows outside the map
  const minScale = Math.max(canvasWidth / WORLD_WIDTH, canvasHeight / WORLD_HEIGHT);
  const scale = Math.max(minScale, baseScale * clampedZoom);
  const visibleW = canvasWidth / scale;
  const visibleH = canvasHeight / scale;
  const camX = Math.max(0, Math.min(WORLD_WIDTH - visibleW, heroX - visibleW * 0.5));
  const camY = Math.max(0, Math.min(WORLD_HEIGHT - visibleH, heroY - visibleH * 0.5));
  return { scale, visibleW, visibleH, camX, camY };
}

function drawEdgePointer(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  camX: number,
  camY: number,
  visibleW: number,
  visibleH: number,
  scale: number,
  canvasW: number,
  canvasH: number,
  color: string,
  badgeText: string,
) {
  // Skip if target is already comfortably inside the viewport
  if (
    targetX >= camX + 36 &&
    targetX <= camX + visibleW - 36 &&
    targetY >= camY + 36 &&
    targetY <= camY + visibleH - 36
  ) {
    return;
  }
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;
  const sx = (targetX - camX) * scale;
  const sy = (targetY - camY) * scale;
  const ang = Math.atan2(sy - cy, sx - cx);
  const padX = 28;
  const padTop = 78;
  const padBot = 92;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const tx = dx > 0.001 ? (canvasW - padX - cx) / dx : dx < -0.001 ? (padX - cx) / dx : 1e9;
  const ty = dy > 0.001 ? (canvasH - padBot - cy) / dy : dy < -0.001 ? (padTop - cy) / dy : 1e9;
  const t = Math.min(tx, ty);
  const px = Math.max(padX, Math.min(canvasW - padX, cx + dx * t));
  let py = Math.max(padTop, Math.min(canvasH - padBot, cy + dy * t));
  // Avoid overlapping the top-right Minimap Radar box
  if (px > canvasW - 195 && py < 160) py = 160;

  ctx.save();
  ctx.translate(px, py);
  ctx.save();
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#140f0c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.font = '800 10px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#140f0c';
  ctx.lineWidth = 3;
  ctx.strokeText(badgeText, 0, -16);
  ctx.fillStyle = color;
  ctx.fillText(badgeText, 0, -16);
  ctx.restore();
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  canvasWidth: number,
  canvasHeight: number,
  joystick?: { active: boolean; ox: number; oy: number; cx: number; cy: number },
  showMinimap = true,
  zoom = 1,
) {
  const packSkin = getPackSkin(engine.packSkinId);
  ctx.save();
  // Smooth camera following the Hero across the open 2200x1320 map (clamped cleanly to bounds!)
  const { scale, visibleW, visibleH, camX, camY } = computeCameraTransform(
    canvasWidth,
    canvasHeight,
    engine.heroX,
    engine.heroY,
    zoom,
  );

  const shakeX = engine.screenShake > 0 ? (Math.random() - 0.5) * 14 * engine.screenShake : 0;
  const shakeY = engine.screenShake > 0 ? (Math.random() - 0.5) * 14 * engine.screenShake : 0;

  ctx.scale(scale, scale);
  ctx.translate(-camX + shakeX, -camY + shakeY);

  drawBiomeBackground(ctx, engine.biome, engine.elapsed, camX, camY, visibleW, visibleH, engine.lowEndMode);
  const cullMinX = camX - 96;
  const cullMaxX = camX + visibleW + 96;
  const cullMinY = camY - 96;
  const cullMaxY = camY + visibleH + 96;

  // Ground Hazards (toxic puddles, heal rings, red boss meteor telegraphs!)
  for (const h of engine.hazards) {
    const pct = 1 - Math.max(0, h.ttl / h.maxTtl);
    ctx.save();
    if (h.kind === 'slime_pool') {
      ctx.fillStyle = 'rgba(99, 232, 125, 0.38)';
      ctx.strokeStyle = 'rgba(62, 173, 84, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.radius, h.radius * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (h.kind === 'heal_ring' || h.kind === 'frost_cone') {
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 8 * (1 - pct);
      ctx.globalAlpha = 1 - pct;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * (0.2 + pct * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    } else if (h.kind === 'meteor' || h.kind === 'thunder') {
      ctx.fillStyle = h.team === 'enemy' ? 'rgba(255, 80, 90, 0.22)' : 'rgba(255, 232, 107, 0.2)';
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * pct, 0, Math.PI * 2);
      ctx.fillStyle = h.team === 'enemy' ? 'rgba(255, 80, 90, 0.28)' : 'rgba(255, 232, 107, 0.3)';
      ctx.fill();
    }
    ctx.restore();
  }

  // Interactive Map Props (Chests, Berry Bushes, Magnet Shrines)
  for (const prop of engine.mapProps) {
    if (prop.used) continue;
    if (prop.x < cullMinX || prop.x > cullMaxX || prop.y < cullMinY || prop.y > cullMaxY) continue;
    ctx.save();
    ctx.translate(prop.x, prop.y);
    const pulse = Math.sin(engine.elapsed * 4 + prop.id) * 2.5;
    if (prop.kind === 'chest') {
      ctx.fillStyle = 'rgba(255, 214, 92, 0.22)';
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a451c'; ctx.strokeStyle = '#241306'; ctx.lineWidth = 3;
      ctx.fillRect(-16, -10 + pulse * 0.3, 32, 22); ctx.strokeRect(-16, -10 + pulse * 0.3, 32, 22);
      ctx.fillStyle = '#ffd45c';
      ctx.fillRect(-16, -2 + pulse * 0.3, 32, 5);
      ctx.fillRect(-4, -5 + pulse * 0.3, 8, 10);
    } else if (prop.kind === 'berry_bush') {
      ctx.fillStyle = '#2d6e35'; ctx.strokeStyle = '#152e18'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-8, 2, 13, 0, Math.PI * 2); ctx.arc(8, 2, 13, 0, Math.PI * 2); ctx.arc(0, -6, 14, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff6b8a';
      ctx.beginPath(); ctx.arc(-6, -2, 3.5, 0, Math.PI * 2); ctx.arc(6, -5, 3.5, 0, Math.PI * 2); ctx.arc(2, 5, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#5ce1ff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 8, 22 + pulse, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#5ce1ff'; ctx.strokeStyle = '#123e54'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, -24 + pulse); ctx.lineTo(12, -4 + pulse); ctx.lineTo(0, 12 + pulse); ctx.lineTo(-12, -4 + pulse); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // XP Gems & Healing Berries
  for (const g of engine.gems) {
    if (g.x < cullMinX || g.x > cullMaxX || g.y < cullMinY || g.y > cullMaxY) continue;
    ctx.save();
    ctx.translate(g.x, g.y + Math.sin(engine.elapsed * 6 + g.id) * 3);
    if (g.kind === 'xp') {
      ctx.fillStyle = '#5ce1ff';
      ctx.strokeStyle = '#123e54';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#5ff0a8';
      ctx.strokeStyle = '#0e3d25';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Depth-sorted visible units + Hero Commander (reused scratch buffer, zero ctx.filter!)
  sortedUnitsBuf.length = 0;
  for (const u of engine.units) {
    if (u.x < cullMinX || u.x > cullMaxX || u.y < cullMinY || u.y > cullMaxY) continue;
    sortedUnitsBuf.push(u);
  }
  sortedUnitsBuf.sort((a, b) => a.y - b.y);
  let heroDrawn = false;

  const drawHero = () => {
    const isMoving = Math.hypot(engine.moveInputX, engine.moveInputY) > 0.08 || engine.autoRally;
    const bounce = Math.abs(Math.sin(engine.heroPhase)) * (isMoving ? 5.5 : 2.5);
    const skin = getHeroSkin(engine.heroSkinId);
    ctx.save();
    ctx.translate(engine.heroX, engine.heroY);

    // Lightweight layered warm lantern pool (no per-frame gradient allocation!)
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = skin.glowColor;
    ctx.beginPath();
    ctx.ellipse(engine.heroFacing * 18, 8, 118, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.ellipse(engine.heroFacing * 18, 8, 68, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Pulsing Gold Commander Ground Ring
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 18, 25, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 122, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 17, 29, 13, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.translate(0, -bounce);
    ctx.scale(engine.heroFacing, 1);
    drawHeroRig(ctx, engine.heroSkinId, engine.elapsed, isMoving, 1.05, engine.heroAttackAnim);
    if (engine.heroDashInvuln > 0) {
      ctx.strokeStyle = 'rgba(120, 247, 255, 0.88)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -4, 29, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (engine.heroHitFlash > 0.2) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, -6, 20, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  for (const u of sortedUnitsBuf) {
    if (!heroDrawn && u.y >= engine.heroY) {
      drawHero();
      heroDrawn = true;
    }

    const bounce = u.state === 'normal' ? Math.abs(Math.sin(u.phase)) * (u.isBoss ? 6 : 4) : 0;
    const sx = u.facing * (1 + u.squash * 0.22);
    const sy = 1 - u.squash * 0.16;

    ctx.save();
    ctx.translate(u.x, u.y);

    // Crystal-clear Team Ground Rings + Rarity Glow + Shield Bubble!
    const uDef = getMonsterDef(u.defId);
    if (u.state !== 'burrowed') {
      if (u.team === 'ally') {
        if (uDef.rarity === 'epic' || uDef.rarity === 'legendary' || packSkin.id !== 'classic_pack') {
          ctx.fillStyle =
            packSkin.id !== 'classic_pack'
              ? packSkin.auraColor
              : uDef.rarity === 'legendary'
                ? 'rgba(255, 209, 92, 0.24)'
                : 'rgba(179, 102, 255, 0.24)';
          ctx.beginPath();
          ctx.ellipse(0, u.radius * 0.72, u.radius * 1.4, u.radius * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, u.radius * 0.72, u.radius * 0.92, u.radius * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle =
        u.isBoss
          ? 'rgba(255, 196, 61, 0.92)'
          : u.team === 'ally'
            ? packSkin.ringColor
            : 'rgba(255, 92, 92, 0.8)';
      ctx.lineWidth = u.isBoss ? 4.5 : 3;
      ctx.beginPath();
      ctx.ellipse(0, u.radius * 0.7, u.radius * 1.02, u.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, -bounce);
    ctx.scale(sx, sy);

    drawChibiCreature(ctx, u.defId, u.radius, engine.elapsed + u.uid * 0.17, u.stars, u.state, u.attackAnim, Boolean(u.enraged));
    if (u.hitFlash > 0.25) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.arc(0, 0, u.radius * 0.96, 0, Math.PI * 2);
      ctx.fill();
    }

    if (u.shield > 0) {
      ctx.strokeStyle = 'rgba(145, 210, 255, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, u.radius * 1.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Overhead status icons (Burn / Frost / Poison / Stun) + crisp HP bar
    const badges: string[] = [];
    if (u.burnTimer > 0) badges.push('#ff7b3b');
    if (u.slowTimer > 0) badges.push('#6cd9ff');
    if (u.poisonTimer > 0) badges.push('#c075ff');
    if (u.stunTimer > 0) badges.push('#ffe86b');

    if (badges.length > 0) {
      badges.forEach((bc, bi) => {
        const bx = u.x + (bi - (badges.length - 1) / 2) * 11;
        const by = u.y - u.radius - 23;
        ctx.fillStyle = bc;
        ctx.strokeStyle = '#1b130e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    if (u.hp < u.maxHp && !u.isBoss) {
      const bw = Math.max(26, u.radius * 1.6);
      ctx.fillStyle = 'rgba(15, 12, 18, 0.8)';
      ctx.fillRect(u.x - bw / 2, u.y - u.radius - 16, bw, 5);
      ctx.fillStyle = u.team === 'ally' ? '#4ef0a8' : '#ff6b5e';
      ctx.fillRect(u.x - bw / 2 + 1, u.y - u.radius - 15, (bw - 2) * Math.max(0, u.hp / u.maxHp), 3);
    }

    // Pulsing Golden Focus Crosshair Reticle on tapped enemy!
    if (u.uid === engine.focusedEnemyUid) {
      ctx.save();
      ctx.translate(u.x, u.y);
      ctx.rotate(engine.elapsed * 2.2);
      const tr = u.radius + 13 + Math.sin(engine.elapsed * 8) * 2.5;
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, tr, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (tr - 6), Math.sin(ang) * (tr - 6));
        ctx.lineTo(Math.cos(ang) * (tr + 8), Math.sin(ang) * (tr + 8));
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  if (!heroDrawn) drawHero();

  // Beams (chain lightning, bullfrog tongue, solar beam, eclipse breath!)
  for (const b of engine.beams) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, b.ttl / b.maxTtl);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (b.zigzag) {
      ctx.moveTo(b.x1, b.y1);
      for (let s = 1; s < 5; s++) {
        const t = s / 5;
        ctx.lineTo(
          b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 26,
          b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * 26,
        );
      }
      ctx.lineTo(b.x2, b.y2);
    } else {
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Projectiles
  for (const p of engine.projectiles) {
    if (p.x < cullMinX || p.x > cullMaxX || p.y < cullMinY || p.y > cullMaxY) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.strokeStyle = '#1d1410';
    ctx.lineWidth = 2;
    if (p.kind === 'arrow') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-9, -4);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-9, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Particles
  for (const p of engine.particles) {
    if (p.x < cullMinX || p.x > cullMaxX || p.y < cullMinY || p.y > cullMaxY) continue;
    const alpha = Math.max(0, p.ttl / p.maxTtl);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.ring) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 6 * alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + (1 - alpha) * 86, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating damage numbers
  ctx.textAlign = 'center';
  for (const f of engine.floatTexts) {
    if (f.x < cullMinX || f.x > cullMaxX || f.y < cullMinY || f.y > cullMaxY) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.ttl / 0.72);
    ctx.font = f.big ? '900 22px Fredoka, Nunito, sans-serif' : '800 16px Fredoka, Nunito, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#17100c';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }

  // Boss lightning flash overlay
  if (engine.lightningFlash > 0.05) {
    ctx.fillStyle = `rgba(215, 165, 255, ${engine.lightningFlash * 0.25})`;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  ctx.restore();

  // Off-screen Edge Arrow Pointers (Boss, nearest Chest, Berry Bush when injured)
  if (showMinimap) {
    const boss = engine.units.find((u) => u.team === 'enemy' && u.isBoss && u.hp > 0);
    if (boss) {
      drawEdgePointer(ctx, boss.x, boss.y, camX, camY, visibleW, visibleH, scale, canvasWidth, canvasHeight, '#ff6b5e', 'BOSS');
    }
    let nearestChestDist = Infinity;
    let nearestChest: { x: number; y: number } | null = null;
    let nearestBushDist = Infinity;
    let nearestBush: { x: number; y: number } | null = null;
    for (const prop of engine.mapProps) {
      if (prop.used) continue;
      const d = Math.hypot(prop.x - engine.heroX, prop.y - engine.heroY);
      if (prop.kind === 'chest' && d < nearestChestDist) {
        nearestChestDist = d;
        nearestChest = prop;
      } else if (prop.kind === 'berry_bush' && d < nearestBushDist) {
        nearestBushDist = d;
        nearestBush = prop;
      }
    }
    if (nearestChest) {
      drawEdgePointer(ctx, nearestChest.x, nearestChest.y, camX, camY, visibleW, visibleH, scale, canvasWidth, canvasHeight, '#ffd45c', 'CHEST');
    }
    if (nearestBush && engine.heroHp < engine.heroMaxHp * 0.75) {
      drawEdgePointer(ctx, nearestBush.x, nearestBush.y, camX, camY, visibleW, visibleH, scale, canvasWidth, canvasHeight, '#5ff0a8', 'HEAL');
    }
  }

  // Live Open-Map Minimap Radar (TOP-RIGHT under utility buttons — never blocked by thumbs!)
  if (showMinimap) {
    const mmW = Math.min(126, Math.max(92, canvasWidth * 0.14));
    const mmH = mmW * (WORLD_HEIGHT / WORLD_WIDTH);
    const mmX = canvasWidth - mmW - 14;
    const mmY = 54;
    ctx.save();
    ctx.fillStyle = 'rgba(12, 16, 28, 0.78)';
    ctx.strokeStyle = 'rgba(255, 212, 92, 0.75)';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, mmX, mmY, mmW, mmH, 8);
    ctx.fill();
    ctx.stroke();
    // Camera viewport box
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(
      mmX + (camX / WORLD_WIDTH) * mmW,
      mmY + (camY / WORLD_HEIGHT) * mmH,
      Math.min(mmW, (visibleW / WORLD_WIDTH) * mmW),
      Math.min(mmH, (visibleH / WORLD_HEIGHT) * mmH),
    );
    // Map Props (Chests / Bushes / Shrines)
    for (const prop of engine.mapProps) {
      if (prop.used) continue;
      ctx.fillStyle = prop.kind === 'chest' ? '#ffd45c' : prop.kind === 'berry_bush' ? '#5ff0a8' : '#78f7ff';
      ctx.fillRect(mmX + (prop.x / WORLD_WIDTH) * mmW - 2, mmY + (prop.y / WORLD_HEIGHT) * mmH - 2, 4, 4);
    }
    // Gems
    ctx.fillStyle = '#5ce1ff';
    for (const g of engine.gems) {
      ctx.fillRect(mmX + (g.x / WORLD_WIDTH) * mmW - 1, mmY + (g.y / WORLD_HEIGHT) * mmH - 1, 2, 2);
    }
    // Allies & Enemies
    for (const u of engine.units) {
      const px = mmX + (u.x / WORLD_WIDTH) * mmW;
      const py = mmY + (u.y / WORLD_HEIGHT) * mmH;
      if (u.uid === engine.focusedEnemyUid) {
        ctx.fillStyle = '#ffe066';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(px, py, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (u.isBoss) {
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
      } else if (u.team === 'enemy') {
        ctx.fillStyle = '#ff6b5e';
        ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#47f0ce';
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Hero dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mmX + (engine.heroX / WORLD_WIDTH) * mmW, mmY + (engine.heroY / WORLD_HEIGHT) * mmH, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dynamic virtual thumbstick on screen pixels during touch drag
  if (joystick?.active) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 163, 0.5)';
    ctx.fillStyle = 'rgba(20, 26, 36, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(joystick.ox, joystick.oy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 224, 122, 0.85)';
    ctx.beginPath();
    ctx.arc(joystick.cx, joystick.cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

const PORTRAIT_URL_CACHE = new Map<string, string>();

export function renderMonsterPortraitDataUrl(defId: string, size = 96): string {
  const key = `m_${defId}_${size}`;
  const hit = PORTRAIT_URL_CACHE.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.translate(size * 0.5, size * 0.55);
  drawChibiCreature(ctx, defId, size * 0.3, 0.5, 1, 'normal', 0);
  const url = canvas.toDataURL();
  PORTRAIT_URL_CACHE.set(key, url);
  return url;
}

export function renderHeroPortraitDataUrl(skinId = 'lantern_ranger', size = 84): string {
  const key = `h_${skinId}_${size}`;
  const hit = PORTRAIT_URL_CACHE.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.translate(size * 0.48, size * 0.62);
  drawHeroRig(ctx, skinId, 0.35, false, size / 74);
  const url = canvas.toDataURL();
  PORTRAIT_URL_CACHE.set(key, url);
  return url;
}
