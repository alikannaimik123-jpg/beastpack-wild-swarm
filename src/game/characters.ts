import { getMonsterDef } from './monsters';
import { getHeroSkin } from './skins';
import { getCustomSprite } from './sprites';
import type { SimUnit } from './types';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw a cel-shaded rounded oval/circle body: base + bottom-right shadow + top-left shine + bold outline. */
function celCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  outline: string,
  lw: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.clip();

  // Bottom-right shadow crescent
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.26, cy + ry * 0.34, rx * 1.05, ry * 0.92, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Top-left warm specular highlight
  ctx.fillStyle = 'rgba(255, 255, 240, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.3, cy - ry * 0.36, rx * 0.38, ry * 0.24, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = outline;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Tiny animated stubby cartoon feet. */
function drawFeet(
  ctx: CanvasRenderingContext2D,
  r: number,
  time: number,
  color: string,
  outline: string,
  lw: number,
  spread = 0.42,
) {
  const step = Math.sin(time * 12) * r * 0.2;
  ctx.fillStyle = color;
  ctx.strokeStyle = outline;
  ctx.lineWidth = lw * 0.9;
  ctx.beginPath();
  ctx.ellipse(-r * spread + step, r * 0.72, r * 0.26, r * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(r * spread - step, r * 0.72, r * 0.26, r * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/** Expressive eyes with optional angry/determined eyebrows & cute blush. */
function drawExpressiveEyes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  mood: 'cute' | 'fierce' | 'zen' | 'glow',
  irisColor = '#ffffff',
  blush = false,
) {
  const sep = r * 1.45;
  if (blush) {
    ctx.fillStyle = 'rgba(255, 130, 140, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - sep * 1.25, y + r * 0.95, r * 0.65, r * 0.36, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sep * 1.35, y + r * 0.95, r * 0.65, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (mood === 'zen') {
    ctx.strokeStyle = '#1f140d';
    ctx.lineWidth = Math.max(1.8, r * 0.62);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x - sep, y, r * 0.9, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + sep, y, r * 0.9, 0.15, Math.PI - 0.15);
    ctx.stroke();
    return;
  }
  if (mood === 'glow') {
    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.ellipse(x - sep, y, r * 1.05, r * 0.72, 0.18, 0, Math.PI * 2);
    ctx.ellipse(x + sep, y, r * 1.05, r * 0.72, -0.18, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = '#19120e';
  ctx.beginPath();
  ctx.arc(x - sep, y, r, 0, Math.PI * 2);
  ctx.arc(x + sep, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(x - sep * 0.9 - r * 0.22, y - r * 0.28, r * 0.4, 0, Math.PI * 2);
  ctx.arc(x + sep * 0.9 - r * 0.16, y - r * 0.28, r * 0.4, 0, Math.PI * 2);
  ctx.fill();

  if (mood === 'fierce') {
    ctx.strokeStyle = '#19120e';
    ctx.lineWidth = Math.max(1.8, r * 0.65);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - sep - r * 0.9, y - r * 1.15);
    ctx.lineTo(x - sep + r * 0.95, y - r * 0.45);
    ctx.moveTo(x + sep + r * 0.9, y - r * 1.15);
    ctx.lineTo(x + sep - r * 0.95, y - r * 0.45);
    ctx.stroke();
  }
}

/** True Evolution flair layered behind/around ★2 & ★3 beasts! */
function drawEvolutionBackdrop(ctx: CanvasRenderingContext2D, r: number, stars: 1 | 2 | 3, time: number) {
  if (stars < 3) return;
  // Radiant golden champion halo behind head!
  ctx.save();
  ctx.rotate(time * 0.9);
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.72)';
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.setLineDash([r * 0.35, r * 0.25]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawEvolutionCrownAndScarf(ctx: CanvasRenderingContext2D, r: number, stars: 1 | 2 | 3, lw: number) {
  if (stars === 1) return;
  const cy = -r * 1.12;
  ctx.fillStyle = stars === 3 ? '#ffe066' : '#cfe8ff';
  ctx.strokeStyle = '#241806';
  ctx.lineWidth = Math.max(1.8, lw * 0.75);
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, cy + r * 0.25);
  ctx.lineTo(-r * 0.32, cy - r * 0.28);
  ctx.lineTo(0, cy + r * 0.04);
  ctx.lineTo(r * 0.32, cy - r * 0.28);
  ctx.lineTo(r * 0.42, cy + r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (stars === 3) {
    ctx.fillStyle = '#ff5c77';
    ctx.beginPath();
    ctx.arc(0, cy + r * 0.1, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawChibiCreature(
  ctx: CanvasRenderingContext2D,
  defId: string,
  r: number,
  time: number,
  stars: 1 | 2 | 3 = 1,
  state: SimUnit['state'] = 'normal',
  attackAnim = 0,
  enraged = false,
) {
  const def = getMonsterDef(defId);
  const c = def.bodyColor;
  const a = def.accentColor;
  const out = def.outlineColor;
  const lw = Math.max(2.3, r * 0.13);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Evolution halo for ★3
  drawEvolutionBackdrop(ctx, r, stars, time);

  // Check optional custom hand-painted PNG sprite override first!
  const sprite = getCustomSprite(defId);
  if (sprite) {
    const size = r * 2.55;
    ctx.drawImage(sprite, -size / 2, -size / 2 - r * 0.12, size, size);
    drawEvolutionCrownAndScarf(ctx, r, stars, lw);
    return;
  }

  // Shared special motion states
  if (state === 'rolling') {
    ctx.save();
    ctx.rotate(time * 18);
    celCircle(ctx, 0, 0, r * 1.04, r * 1.04, c, out, lw);
    ctx.fillStyle = a;
    ctx.strokeStyle = out;
    ctx.lineWidth = lw * 0.85;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang - 0.22) * r * 0.88, Math.sin(ang - 0.22) * r * 0.88);
      ctx.lineTo(Math.cos(ang) * r * 1.4, Math.sin(ang) * r * 1.4);
      ctx.lineTo(Math.cos(ang + 0.22) * r * 0.88, Math.sin(ang + 0.22) * r * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (state === 'burrowed') {
    ctx.fillStyle = '#6e4c2e';
    ctx.strokeStyle = out;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.3, r * 0.96, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a67b51';
    ctx.beginPath();
    ctx.arc(-r * 0.35, r * 0.18, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.28, r * 0.22, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const swing = attackAnim * 0.95;

  switch (defId) {
    case 'pebble_knight': {
      // Fluttering cape at ★2+
      if (stars >= 2) {
        ctx.fillStyle = stars === 3 ? '#f5b841' : '#3a75c4';
        ctx.strokeStyle = out;
        ctx.lineWidth = lw * 0.85;
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, -r * 0.1);
        ctx.lineTo(-r * 1.25, r * 0.55 + Math.sin(time * 10) * r * 0.1);
        ctx.lineTo(-r * 0.45, r * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      drawFeet(ctx, r, time, '#4f5866', out, lw);
      // Swinging Broadsword behind/side!
      ctx.save();
      ctx.translate(r * 0.15, -r * 0.15);
      ctx.rotate(-0.55 + swing * 1.8);
      ctx.fillStyle = stars === 3 ? '#fff099' : '#e6f0f7';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.15);
      ctx.lineTo(0, -r * 1.45);
      ctx.lineTo(r * 0.24, -r * 1.15);
      ctx.lineTo(r * 0.16, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = a;
      ctx.fillRect(-r * 0.28, -r * 0.22, r * 0.56, r * 0.18);
      ctx.strokeRect(-r * 0.28, -r * 0.22, r * 0.56, r * 0.18);
      ctx.restore();

      // Armored torso & helm
      celCircle(ctx, 0, r * 0.18, r * 0.78, r * 0.64, '#6e7c8c', out, lw);
      celCircle(ctx, 0, -r * 0.18, r * 0.76, r * 0.68, c, out, lw);
      // Crested plume
      ctx.fillStyle = stars === 3 ? '#ff6242' : a;
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.82);
      ctx.quadraticCurveTo(-r * 0.1, -r * 1.5, r * 0.48, -r * 0.96);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.65, -r * 0.22, -r * 0.82);
      ctx.fill();
      ctx.stroke();
      // Visor + fierce glow eyes
      ctx.fillStyle = '#1b222e';
      roundRect(ctx, -r * 0.06, -r * 0.34, r * 0.76, r * 0.36, 4);
      ctx.fill();
      ctx.fillStyle = stars === 3 ? '#ffe86b' : '#78f7ff';
      ctx.beginPath();
      ctx.arc(r * 0.2, -r * 0.16, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.5, -r * 0.16, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Bossed Tower Shield
      ctx.fillStyle = stars === 3 ? '#e8a92b' : '#4a7ec7';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      roundRect(ctx, r * 0.26, -r * 0.08, r * 0.68, r * 0.88, r * 0.22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.arc(r * 0.6, r * 0.36, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'twig_archer': {
      drawFeet(ctx, r, time, '#5e4228', out, lw, 0.35);
      // Quiver on back
      ctx.fillStyle = '#7c4d29';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.8;
      ctx.save();
      ctx.rotate(-0.4);
      roundRect(ctx, -r * 0.92, -r * 0.45, r * 0.4, r * 0.78, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Cloaked body
      celCircle(ctx, 0, r * 0.12, r * 0.76, r * 0.74, c, out, lw);
      // Pointy green hood
      ctx.fillStyle = stars === 3 ? '#f0a92b' : '#3d7d2e';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.96, -r * 0.12);
      ctx.quadraticCurveTo(-r * 0.45, -r * 1.48, r * 0.78, -r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.24, r * 0.06, r * 0.13, 'fierce', '#fff', false);
      // Drawn wooden bow + arrow!
      ctx.save();
      ctx.translate(r * 0.45, r * 0.1);
      ctx.strokeStyle = '#6e4522';
      ctx.lineWidth = lw * 1.05;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, -1.12, 1.12);
      ctx.stroke();
      ctx.strokeStyle = '#f2e8c9';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(-1.12) * r * 0.72, Math.sin(-1.12) * r * 0.72);
      ctx.lineTo(-r * 0.22 - swing * r * 0.22, 0);
      ctx.lineTo(Math.cos(1.12) * r * 0.72, Math.sin(1.12) * r * 0.72);
      ctx.stroke();
      // Nocked glowing arrow
      ctx.strokeStyle = a;
      ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.moveTo(-r * 0.2 - swing * r * 0.2, 0);
      ctx.lineTo(r * 0.85, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'bramble_slime': {
      // Bouncy glossy gelatin dome + twin leaves + rosy cheeks
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-r * 0.98, r * 0.56);
      ctx.bezierCurveTo(-r * 1.05, -r * 0.9, r * 1.05, -r * 0.9, r * 0.98, r * 0.56);
      ctx.quadraticCurveTo(0, r * 0.92, -r * 0.98, r * 0.56);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.36, -r * 0.28, r * 0.3, r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();
      // Twin sprout leaves
      ctx.fillStyle = '#8ef558';
      ctx.beginPath();
      ctx.ellipse(-r * 0.18, -r * 0.95, r * 0.28, r * 0.14, 0.5, 0, Math.PI * 2);
      ctx.ellipse(r * 0.24, -r * 0.98, r * 0.32, r * 0.15, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.1, r * 0.12, r * 0.15, 'cute', '#fff', true);
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.arc(r * 0.1, r * 0.34, r * 0.18, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'spark_moth': {
      const flap = Math.sin(time * 24) * r * 0.28;
      // Glowing patterned wings
      for (const dir of [-1, 1]) {
        ctx.fillStyle = stars === 3 ? '#ffe87a' : a;
        ctx.strokeStyle = out;
        ctx.lineWidth = lw * 0.9;
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.76, -r * 0.12 + flap, r * 0.7, r * 0.44, dir * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.arc(dir * r * 0.82, -r * 0.15 + flap, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      celCircle(ctx, 0, 0, r * 0.54, r * 0.76, c, out, lw);
      // Fluffy neck ruff
      ctx.fillStyle = '#fff7cc';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.25, r * 0.58, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Antennae
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.75;
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.7); ctx.lineTo(-r * 0.45, -r * 1.18);
      ctx.moveTo(r * 0.2, -r * 0.7); ctx.lineTo(r * 0.45, -r * 1.18);
      ctx.stroke();
      drawExpressiveEyes(ctx, 0, -r * 0.12, r * 0.14, 'cute', '#fff', true);
      break;
    }

    case 'honey_badger': {
      drawFeet(ctx, r, time, '#3b2c20', out, lw);
      celCircle(ctx, 0, r * 0.05, r * 0.96, r * 0.78, c, out, lw);
      // White head stripe
      ctx.fillStyle = a;
      roundRect(ctx, -r * 0.65, -r * 0.68, r * 1.3, r * 0.34, 6);
      ctx.fill();
      // Little round ears
      celCircle(ctx, -r * 0.55, -r * 0.62, r * 0.24, r * 0.24, '#594230', out, lw * 0.8);
      celCircle(ctx, r * 0.45, -r * 0.62, r * 0.24, r * 0.24, '#594230', out, lw * 0.8);
      // Claws
      ctx.strokeStyle = '#fff8e0';
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, r * 0.1 + swing * 6); ctx.lineTo(r * 1.15, -r * 0.05);
      ctx.moveTo(r * 0.65, r * 0.25 + swing * 6); ctx.lineTo(r * 1.2, r * 0.22);
      ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.28, -r * 0.06, r * 0.13, 'fierce');
      break;
    }

    case 'cinder_pup': {
      drawFeet(ctx, r, time, '#8f2c16', out, lw);
      // Animated flame tail
      const tf = Math.sin(time * 18) * r * 0.12;
      ctx.fillStyle = a;
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, r * 0.1);
      ctx.quadraticCurveTo(-r * 1.4, -r * 0.1 + tf, -r * 1.1, -r * 0.72 + tf);
      ctx.quadraticCurveTo(-r * 0.6, -r * 0.45, -r * 0.7, r * 0.1);
      ctx.fill();
      ctx.stroke();
      celCircle(ctx, 0, r * 0.06, r * 0.9, r * 0.78, c, out, lw);
      // Big pointy ears
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.5); ctx.lineTo(-r * 0.7, -r * 1.25); ctx.lineTo(-r * 0.05, -r * 0.68);
      ctx.moveTo(r * 0.12, -r * 0.66); ctx.lineTo(r * 0.52, -r * 1.25); ctx.lineTo(r * 0.62, -r * 0.45);
      ctx.fill();
      ctx.stroke();
      // Cream muzzle + nose
      ctx.fillStyle = '#ffe5b8';
      ctx.beginPath(); ctx.ellipse(r * 0.35, r * 0.24, r * 0.42, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#29120b';
      ctx.beginPath(); ctx.arc(r * 0.6, r * 0.16, r * 0.1, 0, Math.PI * 2); ctx.fill();
      drawExpressiveEyes(ctx, r * 0.26, -r * 0.14, r * 0.14, 'cute', '#fff', true);
      break;
    }

    case 'frost_penguin': {
      drawFeet(ctx, r, time, '#ffbc38', out, lw, 0.36);
      celCircle(ctx, 0, r * 0.05, r * 0.85, r * 0.96, c, out, lw);
      ctx.fillStyle = a;
      ctx.beginPath(); ctx.ellipse(r * 0.16, r * 0.22, r * 0.54, r * 0.66, 0, 0, Math.PI * 2); ctx.fill();
      // Fluttering scarf tail
      ctx.fillStyle = stars === 3 ? '#ffd45c' : '#e85b4c';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, 0);
      ctx.lineTo(-r * 1.32, r * 0.18 + Math.sin(time * 12) * r * 0.12);
      ctx.lineTo(-r * 1.15, r * 0.42 + Math.sin(time * 12) * r * 0.12);
      ctx.lineTo(-r * 0.5, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, -r * 0.72, -r * 0.06, r * 1.44, r * 0.3, 5);
      ctx.fill();
      ctx.stroke();
      // Cute orange beak + brow
      ctx.fillStyle = '#ffbc38';
      ctx.beginPath();
      ctx.moveTo(r * 0.66, -r * 0.26); ctx.lineTo(r * 1.18, -r * 0.1); ctx.lineTo(r * 0.66, r * 0.06);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.26, -r * 0.34, r * 0.13, 'fierce');
      break;
    }

    case 'moss_shaman': {
      drawFeet(ctx, r, time, '#2c5e47', out, lw);
      celCircle(ctx, 0, r * 0.12, r * 0.82, r * 0.88, c, out, lw);
      // Leafy mask/hood
      ctx.fillStyle = '#276e53';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, -r * 0.3, r * 0.72, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Wooden antlers
      ctx.strokeStyle = '#6e4522';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.7); ctx.lineTo(-r * 0.72, -r * 1.3);
      ctx.moveTo(r * 0.35, -r * 0.7); ctx.lineTo(r * 0.72, -r * 1.3);
      ctx.stroke();
      // Glowing heal staff
      ctx.strokeStyle = '#5c3c22';
      ctx.lineWidth = lw * 1.05;
      ctx.beginPath();
      ctx.moveTo(r * 0.88, r * 0.75);
      ctx.lineTo(r * 0.88, -r * 0.92);
      ctx.stroke();
      celCircle(ctx, r * 0.88, -r * 1.0, r * 0.34, r * 0.34, a, out, lw * 0.85);
      drawExpressiveEyes(ctx, r * 0.14, -r * 0.06, r * 0.14, 'cute', '#d6ffea', true);
      break;
    }

    case 'armadillo_ram': {
      drawFeet(ctx, r, time, '#6e3a28', out, lw, 0.48);
      // Plated spiked shell dome
      ctx.fillStyle = c;
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, r * 0.12, r * 0.98, Math.PI, 0, false);
      ctx.lineTo(r * 0.98, r * 0.56);
      ctx.lineTo(-r * 0.98, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = a;
      for (const ang of [-2.45, -1.92, -1.42, -0.92]) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang - 0.19) * r * 0.86, Math.sin(ang - 0.19) * r * 0.86);
        ctx.lineTo(Math.cos(ang) * r * 1.38, Math.sin(ang) * r * 1.38);
        ctx.lineTo(Math.cos(ang + 0.19) * r * 0.86, Math.sin(ang + 0.19) * r * 0.86);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      drawExpressiveEyes(ctx, r * 0.42, r * 0.28, r * 0.13, 'fierce');
      break;
    }

    case 'barrel_imp': {
      // Exhaust flame while riding rocket!
      if (state === 'rocket') {
        ctx.fillStyle = '#ffe878';
        ctx.beginPath();
        ctx.moveTo(-r * 0.95, r * 0.08);
        ctx.lineTo(-r * 2.1, -r * 0.35);
        ctx.lineTo(-r * 1.75, r * 0.08);
        ctx.lineTo(-r * 2.1, r * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      // Red/brass-banded firework barrel
      ctx.fillStyle = '#8c4c23';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      roundRect(ctx, -r * 0.98, -r * 0.38, r * 1.96, r * 0.96, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9a543';
      ctx.fillRect(-r * 0.55, -r * 0.38, r * 0.22, r * 0.96);
      ctx.fillRect(r * 0.33, -r * 0.38, r * 0.22, r * 0.96);
      // Mischievous Imp riding on top with goggles & grin!
      celCircle(ctx, 0, -r * 0.46, r * 0.62, r * 0.56, c, out, lw);
      // Pointy ears
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, -r * 0.52); ctx.lineTo(-r * 0.95, -r * 0.78); ctx.lineTo(-r * 0.45, -r * 0.26);
      ctx.fill(); ctx.stroke();
      // Aviator goggles
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.arc(r * 0.08, -r * 0.5, r * 0.24, 0, Math.PI * 2);
      ctx.arc(r * 0.48, -r * 0.5, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1d120a';
      ctx.beginPath();
      ctx.arc(r * 0.14, -r * 0.5, r * 0.09, 0, Math.PI * 2);
      ctx.arc(r * 0.52, -r * 0.5, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      // Big cheeky grin
      ctx.strokeStyle = out;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(r * 0.24, -r * 0.26, r * 0.2, 0.1, Math.PI - 0.1); ctx.stroke();
      break;
    }

    case 'bullfrog_brute': {
      drawFeet(ctx, r, time, '#3f6e27', out, lw, 0.52);
      celCircle(ctx, 0, r * 0.14, r * 1.05, r * 0.8, c, out, lw);
      // Puffing golden vocal sac!
      const puff = 1 + Math.sin(time * 7) * 0.08 + swing * 0.25;
      celCircle(ctx, r * 0.32, r * 0.44, r * 0.58 * puff, r * 0.38 * puff, a, out, lw * 0.9);
      // Big raised goofy eyes
      celCircle(ctx, -r * 0.24, -r * 0.62, r * 0.34, r * 0.34, c, out, lw * 0.9);
      celCircle(ctx, r * 0.46, -r * 0.62, r * 0.34, r * 0.34, c, out, lw * 0.9);
      ctx.fillStyle = '#ffe86b';
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.62, r * 0.18, 0, Math.PI * 2);
      ctx.arc(r * 0.48, -r * 0.62, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b130e';
      ctx.fillRect(-r * 0.26, -r * 0.66, r * 0.1, r * 0.08);
      ctx.fillRect(r * 0.44, -r * 0.66, r * 0.1, r * 0.08);
      break;
    }

    case 'burrow_wyrm': {
      // Segmented plated earth serpent!
      celCircle(ctx, -r * 0.52, r * 0.34, r * 0.48, r * 0.46, '#7a5538', out, lw);
      celCircle(ctx, -r * 0.15, r * 0.12, r * 0.58, r * 0.56, '#8f6544', out, lw);
      celCircle(ctx, r * 0.18, -r * 0.2, r * 0.68, r * 0.72, c, out, lw);
      // Golden crest plates
      ctx.fillStyle = a;
      ctx.strokeStyle = out;
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.88); ctx.lineTo(r * 0.34, -r * 1.38); ctx.lineTo(r * 0.66, -r * 0.72);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.36, -r * 0.26, r * 0.15, 'fierce', '#fff0b3');
      break;
    }

    case 'storm_owl': {
      const flap = Math.sin(time * 16) * r * 0.22;
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#384691';
        ctx.strokeStyle = out;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.78, flap, r * 0.62, r * 0.36, dir * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      celCircle(ctx, 0, 0, r * 0.86, r * 0.84, c, out, lw);
      // Ear tufts
      ctx.fillStyle = '#2d3b7d';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.68); ctx.lineTo(-r * 0.75, -r * 1.25); ctx.lineTo(-r * 0.1, -r * 0.8);
      ctx.moveTo(r * 0.45, -r * 0.68); ctx.lineTo(r * 0.75, -r * 1.25); ctx.lineTo(r * 0.1, -r * 0.8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.14, r * 0.24, 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.14, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18142b';
      ctx.beginPath();
      ctx.arc(-r * 0.18, -r * 0.14, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.35, -r * 0.14, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'glacier_yeti': {
      drawFeet(ctx, r, time, '#9ec4d6', out, lw, 0.5);
      celCircle(ctx, 0, r * 0.05, r * 1.0, r * 0.94, c, out, lw);
      // Ice horns & shaggy shoulders
      ctx.fillStyle = a;
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.7); ctx.lineTo(-r * 1.0, -r * 1.3); ctx.lineTo(-r * 0.25, -r * 0.85);
      ctx.moveTo(r * 0.6, -r * 0.7); ctx.lineTo(r * 1.0, -r * 1.3); ctx.lineTo(r * 0.25, -r * 0.85);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a3b52';
      roundRect(ctx, -r * 0.45, -r * 0.34, r * 0.94, r * 0.46, 8);
      ctx.fill();
      drawExpressiveEyes(ctx, r * 0.04, -r * 0.1, r * 0.15, 'glow', '#7ef7ff');
      break;
    }

    case 'sun_drake': {
      const flap = Math.sin(time * 13) * r * 0.26;
      ctx.fillStyle = '#cf4c1c';
      ctx.strokeStyle = out;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.1);
      ctx.lineTo(-r * 1.55, -r * 0.8 + flap);
      ctx.lineTo(-r * 1.05, r * 0.42 + flap);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      celCircle(ctx, 0, 0, r * 0.88, r * 0.84, c, out, lw);
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.75); ctx.lineTo(r * 0.56, -r * 1.42); ctx.lineTo(r * 0.62, -r * 0.52);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.28, -r * 0.16, r * 0.16, 'fierce', '#fff9d6');
      break;
    }

    case 'star_hydra': {
      for (const [ox, oy] of [[-r * 0.56, -r * 0.54], [r * 0.02, -r * 0.84], [r * 0.6, -r * 0.46]]) {
        ctx.strokeStyle = out;
        ctx.lineWidth = r * 0.52;
        ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.quadraticCurveTo(ox * 0.6, oy * 0.4, ox, oy); ctx.stroke();
        ctx.strokeStyle = c;
        ctx.lineWidth = r * 0.36;
        ctx.stroke();
        celCircle(ctx, ox, oy, r * 0.36, r * 0.34, c, out, lw * 0.85);
        ctx.fillStyle = a;
        ctx.beginPath(); ctx.arc(ox + r * 0.12, oy - r * 0.04, r * 0.12, 0, Math.PI * 2); ctx.fill();
      }
      celCircle(ctx, 0, r * 0.36, r * 0.78, r * 0.54, c, out, lw);
      break;
    }

    // --- 3 SIGNATURE MASCOT BEASTS ---
    case 'capybara_monk': {
      drawFeet(ctx, r, time, '#694729', out, lw, 0.46);
      // Warm steam wisps around shoulders
      ctx.strokeStyle = 'rgba(255, 250, 224, 0.65)';
      ctx.lineWidth = 2.4;
      const sy = Math.sin(time * 4) * 3;
      ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.3 + sy); ctx.quadraticCurveTo(-r * 1.1, -r * 0.7 + sy, -r * 0.85, -r * 1.0 + sy); ctx.stroke();
      // Chubby round body + prayer bead necklace
      celCircle(ctx, 0, r * 0.08, r * 1.02, r * 0.84, c, out, lw);
      ctx.fillStyle = '#c4966a';
      ctx.beginPath(); ctx.ellipse(r * 0.42, r * 0.22, r * 0.52, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
      // Beads
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffe082' : '#d98a36';
        ctx.beginPath(); ctx.arc(i * r * 0.24, r * 0.42 + Math.abs(i) * -r * 0.06, r * 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = out; ctx.lineWidth = 1.4; ctx.stroke();
      }
      // Cute tiny ears
      celCircle(ctx, -r * 0.45, -r * 0.68, r * 0.22, r * 0.2, '#7d5432', out, lw * 0.8);
      // Iconic orange yuzu fruit balanced peacefully on head!
      celCircle(ctx, r * 0.04, -r * 0.92, r * 0.32, r * 0.27, a, out, lw * 0.8);
      ctx.fillStyle = '#5ec44b';
      ctx.beginPath(); ctx.ellipse(r * 0.22, -r * 1.18, r * 0.16, r * 0.08, -0.5, 0, Math.PI * 2); ctx.fill();
      // Unbothered zen closed eyes + tiny nose
      drawExpressiveEyes(ctx, r * 0.18, -r * 0.14, r * 0.14, 'zen', '#fff', true);
      ctx.fillStyle = '#3b2412';
      ctx.beginPath(); ctx.ellipse(r * 0.72, r * 0.12, r * 0.12, r * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'clockwork_crab': {
      // Brass jointed legs
      ctx.strokeStyle = out; ctx.lineWidth = lw * 1.2;
      for (const i of [-0.35, 0.05, 0.45]) {
        const w = Math.sin(time * 14 + i * 10) * r * 0.08;
        ctx.beginPath(); ctx.moveTo(-r * 0.6, r * i); ctx.lineTo(-r * 1.18, r * (i + 0.3) + w); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r * 0.6, r * i); ctx.lineTo(r * 1.18, r * (i + 0.3) - w); ctx.stroke();
      }
      // Twin electric snipping pincers
      const snip = Math.abs(Math.sin(time * 7)) * 0.32 + swing * 0.4;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * r * 0.9, -r * 0.32);
        ctx.rotate(dir * (0.2 - snip));
        celCircle(ctx, dir * r * 0.18, -r * 0.15, r * 0.38, r * 0.3, c, out, lw * 0.85);
        ctx.fillStyle = a;
        ctx.beginPath(); ctx.arc(dir * r * 0.25, -r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // Brass dome carapace + glowing core gear
      celCircle(ctx, 0, r * 0.1, r * 0.94, r * 0.72, c, out, lw);
      celCircle(ctx, 0, r * 0.08, r * 0.34, r * 0.34, a, out, lw * 0.75);
      // Stalked eyes
      drawExpressiveEyes(ctx, 0, -r * 0.52, r * 0.16, 'cute', '#d6ffff');
      break;
    }

    case 'volcano_snail': {
      // Soft glowing orange slug foot
      ctx.fillStyle = c; ctx.strokeStyle = out; ctx.lineWidth = lw;
      roundRect(ctx, -r * 1.05, r * 0.28, r * 2.1, r * 0.54, r * 0.26);
      ctx.fill(); ctx.stroke();
      // Mini-volcano rock shell erupting lava!
      ctx.fillStyle = '#5c4138';
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, r * 0.36);
      ctx.lineTo(-r * 0.45, -r * 0.96);
      ctx.lineTo(r * 0.22, -r * 0.96);
      ctx.lineTo(r * 0.65, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing lava crater & dripping magma!
      ctx.fillStyle = a;
      ctx.beginPath(); ctx.ellipse(-r * 0.12, -r * 0.96, r * 0.34, r * 0.16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ff6b35'; ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, -r * 0.85); ctx.lineTo(-r * 0.35, -r * 0.15);
      ctx.moveTo(r * 0.05, -r * 0.82); ctx.lineTo(r * 0.22, 0);
      ctx.stroke();
      // Cute stalked snail head peeking right
      celCircle(ctx, r * 0.72, r * 0.06, r * 0.44, r * 0.44, c, out, lw);
      ctx.strokeStyle = out; ctx.lineWidth = lw * 0.7;
      ctx.beginPath(); ctx.moveTo(r * 0.68, -r * 0.3); ctx.lineTo(r * 0.62, -r * 0.74); ctx.moveTo(r * 0.92, -r * 0.28); ctx.lineTo(r * 1.02, -r * 0.7); ctx.stroke();
      ctx.fillStyle = '#1b120e';
      ctx.beginPath(); ctx.arc(r * 0.62, -r * 0.76, r * 0.11, 0, Math.PI * 2); ctx.arc(r * 1.02, -r * 0.72, r * 0.11, 0, Math.PI * 2); ctx.fill();
      break;
    }

    // --- ENEMIES & BOSSES ---
    case 'bone_skirmisher': {
      drawFeet(ctx, r, time, '#d4c9b4', out, lw, 0.35);
      // Ribcage body + rusty blade
      ctx.fillStyle = '#3b332f'; ctx.strokeStyle = out; ctx.lineWidth = lw * 0.8;
      roundRect(ctx, -r * 0.48, r * 0.12, r * 0.96, r * 0.56, 5); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(r * 0.55, r * 0.2); ctx.rotate(-0.4 + swing * 1.6);
      ctx.fillStyle = '#c4cdd4'; ctx.fillRect(0, -r * 0.95, r * 0.22, r * 0.95); ctx.strokeRect(0, -r * 0.95, r * 0.22, r * 0.95);
      ctx.restore();
      celCircle(ctx, 0, -r * 0.18, r * 0.74, r * 0.68, c, out, lw);
      drawExpressiveEyes(ctx, r * 0.18, -r * 0.18, r * 0.17, 'glow', a);
      break;
    }

    case 'raider_axe': {
      drawFeet(ctx, r, time, '#4f241c', out, lw, 0.45);
      // Battle axe
      ctx.save(); ctx.translate(r * 0.4, r * 0.05); ctx.rotate(-0.6 + swing * 1.7);
      ctx.fillStyle = '#5e3c22'; ctx.fillRect(-r * 0.1, -r * 1.15, r * 0.2, r * 1.2);
      ctx.fillStyle = '#d4dee6'; ctx.strokeStyle = out; ctx.lineWidth = lw * 0.85;
      ctx.beginPath(); ctx.moveTo(0, -r * 1.05); ctx.quadraticCurveTo(r * 0.75, -r * 0.9, r * 0.58, -r * 0.42); ctx.lineTo(0, -r * 0.65); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      celCircle(ctx, 0, r * 0.06, r * 0.92, r * 0.86, c, out, lw);
      // Curved Viking horns
      ctx.fillStyle = a; ctx.strokeStyle = out; ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.5); ctx.lineTo(-r * 0.98, -r * 1.2); ctx.lineTo(-r * 0.18, -r * 0.72);
      ctx.moveTo(r * 0.55, -r * 0.5); ctx.lineTo(r * 0.98, -r * 1.2); ctx.lineTo(r * 0.18, -r * 0.72);
      ctx.fill(); ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.2, -r * 0.08, r * 0.14, 'fierce', '#ffe8a3');
      break;
    }

    case 'crypt_bowman': {
      // Hooded cloak with dark glowing eyes & bone bow (NO MORE bare triangle!)
      drawFeet(ctx, r, time, '#322b3d', out, lw, 0.34);
      ctx.fillStyle = c; ctx.strokeStyle = out; ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.78);
      ctx.quadraticCurveTo(-r * 0.92, -r * 0.88, 0, -r * 1.05);
      ctx.quadraticCurveTo(r * 0.88, -r * 0.88, r * 0.78, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Deep shadow cowl opening
      ctx.fillStyle = '#181124';
      ctx.beginPath(); ctx.ellipse(r * 0.18, -r * 0.18, r * 0.44, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      drawExpressiveEyes(ctx, r * 0.22, -r * 0.2, r * 0.12, 'glow', a);
      // Bone bow
      ctx.strokeStyle = '#e8dec8'; ctx.lineWidth = lw * 0.9;
      ctx.beginPath(); ctx.arc(r * 0.56, r * 0.12, r * 0.58, -1.05, 1.05); ctx.stroke();
      break;
    }

    case 'venom_spider': {
      ctx.strokeStyle = out; ctx.lineWidth = lw * 1.1;
      for (const i of [-0.3, 0.05, 0.4]) {
        const l = Math.sin(time * 22 + i * 15) * r * 0.12;
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, i * r); ctx.lineTo(-r * 1.24, (i + 0.3) * r + l);
        ctx.moveTo(r * 0.4, i * r); ctx.lineTo(r * 1.24, (i + 0.3) * r - l);
        ctx.stroke();
      }
      celCircle(ctx, 0, 0, r * 0.88, r * 0.68, c, out, lw);
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.arc(r * 0.15, -r * 0.14, r * 0.16, 0, Math.PI * 2);
      ctx.arc(r * 0.5, -r * 0.08, r * 0.13, 0, Math.PI * 2);
      ctx.arc(r * 0.32, r * 0.14, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'frost_wolf': {
      drawFeet(ctx, r, time, '#3b586b', out, lw, 0.5);
      // Bushy tail
      ctx.fillStyle = a; ctx.strokeStyle = out; ctx.lineWidth = lw * 0.85;
      ctx.beginPath(); ctx.ellipse(-r * 0.95, 0, r * 0.4, r * 0.24, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      celCircle(ctx, 0, r * 0.05, r * 0.96, r * 0.72, c, out, lw);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, -r * 0.42); ctx.lineTo(-r * 0.55, -r * 1.22); ctx.lineTo(0, -r * 0.58);
      ctx.moveTo(r * 0.18, -r * 0.52); ctx.lineTo(r * 0.52, -r * 1.22); ctx.lineTo(r * 0.65, -r * 0.34);
      ctx.fill(); ctx.stroke();
      drawExpressiveEyes(ctx, r * 0.32, -r * 0.08, r * 0.13, 'fierce', '#ccf5ff');
      break;
    }

    case 'obsidian_brute': {
      // Towering Magma Colossus (Phase 2 Enrage turns molten cracks white-gold!)
      const magma = enraged ? '#fff08a' : a;
      const coreGlow = enraged ? 'rgba(255, 232, 120, 0.55)' : 'rgba(255, 118, 40, 0.38)';
      const slamLift = swing * r * 0.55;

      // Ambient magma glow behind chest
      const cg = ctx.createRadialGradient(0, -r * 0.05, r * 0.1, 0, -r * 0.05, r * 1.45);
      cg.addColorStop(0, coreGlow);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 1.45, 0, Math.PI * 2); ctx.fill();

      // Heavy stomping stone boots
      const step = Math.sin(time * 8) * r * 0.12;
      ctx.fillStyle = '#2d2529'; ctx.strokeStyle = out; ctx.lineWidth = lw;
      roundRect(ctx, -r * 0.62, r * 0.55 + step, r * 0.46, r * 0.38, 7); ctx.fill(); ctx.stroke();
      roundRect(ctx, r * 0.16, r * 0.55 - step, r * 0.46, r * 0.38, 7); ctx.fill(); ctx.stroke();

      // Connected muscular arms + HUGE spiked magma gauntlets!
      for (const dir of [-1, 1]) {
        const lift = dir === 1 ? slamLift : slamLift * 0.6;
        ctx.strokeStyle = out; ctx.lineWidth = lw * 2.2;
        ctx.beginPath(); ctx.moveTo(dir * r * 0.55, -r * 0.32); ctx.lineTo(dir * r * 1.05, r * 0.18 - lift); ctx.stroke();
        ctx.strokeStyle = '#3d3136'; ctx.lineWidth = lw * 1.3;
        ctx.stroke();

        // Gauntlet fist
        celCircle(ctx, dir * r * 1.06, r * 0.25 - lift, r * 0.38, r * 0.42, '#40343a', out, lw);
        ctx.fillStyle = magma;
        ctx.beginPath();
        ctx.arc(dir * r * 1.06, r * 0.2 - lift, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        // Knuckle spikes
        ctx.fillStyle = '#6e6066'; ctx.strokeStyle = out; ctx.lineWidth = lw * 0.7;
        for (const ox of [-0.18, 0.18]) {
          ctx.beginPath();
          ctx.moveTo(dir * r * 1.06 + ox * r - r * 0.08, r * 0.52 - lift);
          ctx.lineTo(dir * r * 1.06 + ox * r, r * 0.78 - lift);
          ctx.lineTo(dir * r * 1.06 + ox * r + r * 0.08, r * 0.52 - lift);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }

      // Broad hunched obsidian torso
      ctx.fillStyle = c; ctx.strokeStyle = out; ctx.lineWidth = lw * 1.15;
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, -r * 0.42);
      ctx.lineTo(-r * 0.58, -r * 0.86);
      ctx.lineTo(r * 0.58, -r * 0.86);
      ctx.lineTo(r * 0.88, -r * 0.42);
      ctx.lineTo(r * 0.72, r * 0.58);
      ctx.lineTo(-r * 0.72, r * 0.58);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Jagged boulder shoulder pauldrons with magma vents!
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#3c3138'; ctx.strokeStyle = out; ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.42, -r * 0.74);
        ctx.lineTo(dir * r * 0.86, -r * 1.08);
        ctx.lineTo(dir * r * 1.16, -r * 0.62);
        ctx.lineTo(dir * r * 0.82, -r * 0.34);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = magma;
        ctx.beginPath(); ctx.arc(dir * r * 0.8, -r * 0.68, r * 0.11, 0, Math.PI * 2); ctx.fill();
      }

      // Pulsing molten furnace ribcage core
      const pulse = 1 + Math.sin(time * (enraged ? 14 : 6)) * 0.14;
      ctx.fillStyle = magma;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.16 * pulse);
      ctx.lineTo(r * 0.34 * pulse, r * 0.16);
      ctx.lineTo(0, r * 0.46 * pulse);
      ctx.lineTo(-r * 0.34 * pulse, r * 0.16);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = magma; ctx.lineWidth = lw * 0.72;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, -r * 0.08); ctx.lineTo(-r * 0.25, r * 0.12);
      ctx.moveTo(r * 0.52, -r * 0.08); ctx.lineTo(r * 0.25, r * 0.12);
      ctx.moveTo(-r * 0.42, r * 0.4); ctx.lineTo(-r * 0.2, r * 0.28);
      ctx.moveTo(r * 0.42, r * 0.4); ctx.lineTo(r * 0.2, r * 0.28);
      ctx.stroke();

      // Heavy iron jawplate + blazing eyes + crown crest
      ctx.fillStyle = '#292026'; ctx.strokeStyle = out; ctx.lineWidth = lw;
      roundRect(ctx, -r * 0.46, -r * 0.78, r * 0.92, r * 0.48, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = magma;
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, -r * 0.86); ctx.lineTo(0, -r * 1.18); ctx.lineTo(r * 0.14, -r * 0.86);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawExpressiveEyes(ctx, 0.02 * r, -r * 0.54, r * 0.14, 'glow', enraged ? '#ffffff' : '#ffe169');
      break;
    }

    case 'storm_lich': {
      ctx.fillStyle = c; ctx.strokeStyle = out; ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, r * 0.92);
      ctx.quadraticCurveTo(-r * 0.72, -r * 1.0, 0, -r * 1.18);
      ctx.quadraticCurveTo(r * 0.72, -r * 1.0, r * 0.88, r * 0.92);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#140e24';
      ctx.beginPath(); ctx.ellipse(r * 0.12, -r * 0.24, r * 0.48, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      drawExpressiveEyes(ctx, r * 0.12, -r * 0.26, r * 0.14, 'glow', a);
      // Floating crackling orb
      celCircle(ctx, r * 0.92, -r * 0.35 + Math.sin(time * 9) * 4, r * 0.28, r * 0.28, a, out, lw * 0.7);
      break;
    }

    case 'eclipse_dragon': {
      // Final Boss: Multi-part Cosmic Dragon ("The Star-Eater")
      const flap = Math.sin(time * (enraged ? 11 : 7)) * r * 0.22;
      const tailWag = Math.sin(time * 5) * r * 0.18;
      const auraCol = enraged ? '#ff40a6' : a;

      // Rotating Dark Eclipse Halo & gold rune ring behind shoulders!
      ctx.save();
      ctx.translate(0, -r * 0.2);
      ctx.rotate(time * (enraged ? 2.1 : 0.7));
      const haloGrad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.5);
      haloGrad.addColorStop(0, enraged ? 'rgba(255, 82, 184, 0.52)' : 'rgba(170, 82, 255, 0.36)');
      haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = enraged ? '#ffdf6b' : 'rgba(255, 212, 92, 0.65)';
      ctx.lineWidth = lw * 0.85;
      ctx.setLineDash([r * 0.32, r * 0.24]);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Sweeping spiked serpentine tail
      ctx.strokeStyle = out; ctx.lineWidth = r * 0.38;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, r * 0.5);
      ctx.quadraticCurveTo(-r * 1.2, r * 0.88 + tailWag, -r * 1.65, r * 0.38 + tailWag);
      ctx.stroke();
      ctx.strokeStyle = c; ctx.lineWidth = r * 0.24;
      ctx.stroke();
      ctx.fillStyle = auraCol; ctx.strokeStyle = out; ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.moveTo(-r * 1.65, r * 0.38 + tailWag);
      ctx.lineTo(-r * 1.98, r * 0.22 + tailWag);
      ctx.lineTo(-r * 1.72, r * 0.6 + tailWag);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Massive layered bone-ridged cosmic wings dotted with twinkling stars!
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#3b1552'; ctx.strokeStyle = out; ctx.lineWidth = lw * 1.05;
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.2, -r * 0.08);
        ctx.lineTo(dir * r * 1.1, -r * 0.98 + flap);
        ctx.lineTo(dir * r * 1.88, -r * 0.68 + flap * 1.3);
        ctx.lineTo(dir * r * 1.48, r * 0.02 + flap);
        ctx.lineTo(dir * r * 1.28, r * 0.45 + flap * 0.8);
        ctx.lineTo(dir * r * 0.76, r * 0.22 + flap * 0.4);
        ctx.lineTo(dir * r * 0.35, r * 0.32);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Wing inner nebula membrane & bone ribs
        ctx.strokeStyle = enraged ? '#ff78cb' : '#8c42bd'; ctx.lineWidth = lw * 0.7;
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.28, -r * 0.05); ctx.lineTo(dir * r * 1.48, r * 0.02 + flap);
        ctx.moveTo(dir * r * 0.28, -r * 0.05); ctx.lineTo(dir * r * 1.28, r * 0.45 + flap * 0.8);
        ctx.stroke();
        // Tiny glinting stars inside wings
        ctx.fillStyle = '#fff5bd';
        ctx.beginPath();
        ctx.arc(dir * r * 1.12, -r * 0.42 + flap * 0.9, r * 0.06, 0, Math.PI * 2);
        ctx.arc(dir * r * 1.42, -r * 0.28 + flap, r * 0.05, 0, Math.PI * 2);
        ctx.arc(dir * r * 0.92, r * 0.04 + flap * 0.5, r * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }

      // Armored torso & violet belly plates
      celCircle(ctx, 0, r * 0.2, r * 0.86, r * 0.76, c, out, lw * 1.1);
      ctx.fillStyle = '#5c3c7d';
      ctx.beginPath(); ctx.ellipse(0, r * 0.38, r * 0.5, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      // Clawed feet
      drawFeet(ctx, r, time, '#231333', out, lw, 0.46);
      // Glowing magenta constellation chest core
      const cp = 1 + Math.sin(time * (enraged ? 15 : 6)) * 0.14;
      celCircle(ctx, 0, r * 0.3, r * 0.24 * cp, r * 0.24 * cp, auraCol, out, lw * 0.7);
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath(); ctx.arc(0, r * 0.3, r * 0.09 * cp, 0, Math.PI * 2); ctx.fill();

      // Curved dragon neck + snouted horned head with fangs!
      ctx.strokeStyle = out; ctx.lineWidth = r * 0.62;
      ctx.beginPath(); ctx.moveTo(0, -r * 0.2); ctx.quadraticCurveTo(r * 0.12, -r * 0.65, r * 0.08, -r * 0.84); ctx.stroke();
      ctx.strokeStyle = c; ctx.lineWidth = r * 0.44;
      ctx.stroke();

      // Sweeping great horns
      ctx.fillStyle = enraged ? '#ffdf6b' : auraCol; ctx.strokeStyle = out; ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.94); ctx.lineTo(-r * 0.88, -r * 1.62); ctx.lineTo(r * 0.02, -r * 1.06);
      ctx.moveTo(r * 0.28, -r * 0.94); ctx.lineTo(r * 0.92, -r * 1.56); ctx.lineTo(r * 0.42, -r * 0.78);
      ctx.fill(); ctx.stroke();

      // Snouted head & jaw
      celCircle(ctx, r * 0.1, -r * 0.82, r * 0.56, r * 0.4, c, out, lw);
      ctx.fillStyle = '#14081c';
      roundRect(ctx, r * 0.18, -r * 0.72, r * 0.48, r * 0.2, 4); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(r * 0.28, -r * 0.72); ctx.lineTo(r * 0.34, -r * 0.56); ctx.lineTo(r * 0.4, -r * 0.72);
      ctx.moveTo(r * 0.48, -r * 0.72); ctx.lineTo(r * 0.54, -r * 0.56); ctx.lineTo(r * 0.6, -r * 0.72);
      ctx.fill();
      drawExpressiveEyes(ctx, r * 0.14, -r * 0.9, r * 0.14, 'glow', enraged ? '#ffffff' : '#ffdf6b');
      break;
    }

    default: {
      celCircle(ctx, 0, 0, r * 0.9, r * 0.9, c, out, lw);
      break;
    }
  }

  // Evolution crown on ★2 & ★3!
  drawEvolutionCrownAndScarf(ctx, r, stars, lw);
}

/**
 * Layered chibi Pack Leader / Beastmaster Hero supporting 8 distinct skins.
 */
export function drawHeroRig(
  ctx: CanvasRenderingContext2D,
  skinId: string,
  time: number,
  isMoving: boolean,
  scale = 1,
  castAnim = 0,
) {
  const skin = getHeroSkin(skinId);
  const out = '#19120e';
  const r = 21 * scale;
  const lw = Math.max(2.6, r * 0.13);
  const walk = isMoving ? Math.sin(time * 14) * r * 0.22 : Math.sin(time * 4) * r * 0.04;
  const flutter = Math.sin(time * (isMoving ? 14 : 6)) * r * 0.14;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Flowing multi-point cape behind torso
  ctx.fillStyle = skin.capeColor;
  ctx.strokeStyle = out;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, -r * 0.22);
  ctx.quadraticCurveTo(-r * 1.15, r * 0.18 + flutter, -r * 1.28, r * 0.72 + flutter);
  ctx.lineTo(-r * 0.65, r * 0.6 + flutter * 0.5);
  ctx.lineTo(-r * 0.42, r * 0.8 + flutter * 0.3);
  ctx.lineTo(r * 0.1, r * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Animated striding boots
  ctx.fillStyle = skin.trimColor;
  ctx.beginPath(); ctx.ellipse(-r * 0.36 + walk, r * 0.82, r * 0.28, r * 0.17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(r * 0.32 - walk, r * 0.82, r * 0.28, r * 0.17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Tunic body with stitched belt, buckle & potion pouch
  celCircle(ctx, 0, r * 0.26, r * 0.72, r * 0.62, skin.tunicColor, out, lw);
  ctx.fillStyle = skin.trimColor;
  roundRect(ctx, -r * 0.68, r * 0.32, r * 1.36, r * 0.22, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe07d';
  roundRect(ctx, -r * 0.16, r * 0.28, r * 0.32, r * 0.3, 4); ctx.fill(); ctx.stroke();
  // Hip potion pouch
  celCircle(ctx, -r * 0.48, r * 0.48, r * 0.2, r * 0.22, skin.glowColor, out, lw * 0.75);

  // Cute expressive chibi head
  celCircle(ctx, r * 0.04, -r * 0.28, r * 0.64, r * 0.58, '#f5d2b0', out, lw);
  drawExpressiveEyes(
    ctx,
    r * 0.2,
    -r * 0.22,
    r * 0.13,
    skin.hat === 'eclipse' ? 'glow' : 'cute',
    skin.hat === 'eclipse' ? skin.trimColor : '#ffffff',
    skin.hat !== 'eclipse',
  );

  // Unique headgear per Hero Skin!
  ctx.fillStyle = skin.hatColor;
  ctx.strokeStyle = out;
  ctx.lineWidth = lw;
  switch (skin.hat) {
    case 'ranger':
      // Wide-brimmed adventurer hat + crimson feather plume
      ctx.beginPath(); ctx.ellipse(0, -r * 0.64, r * 0.96, r * 0.24, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.56, -r * 0.66); ctx.lineTo(-r * 0.18, -r * 1.44); ctx.lineTo(r * 0.58, -r * 0.68); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.capeColor;
      ctx.beginPath(); ctx.ellipse(-r * 0.55, -r * 1.0, r * 0.36, r * 0.13, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'druid':
      // Leafy cowl + wooden deer antlers
      ctx.beginPath(); ctx.arc(0, -r * 0.42, r * 0.74, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#6e4522'; ctx.lineWidth = lw * 1.05;
      ctx.beginPath(); ctx.moveTo(-r * 0.38, -r * 0.9); ctx.lineTo(-r * 0.8, -r * 1.56); ctx.moveTo(-r * 0.58, -r * 1.24); ctx.lineTo(-r * 0.34, -r * 1.44);
      ctx.moveTo(r * 0.38, -r * 0.9); ctx.lineTo(r * 0.8, -r * 1.56); ctx.moveTo(r * 0.58, -r * 1.24); ctx.lineTo(r * 0.34, -r * 1.44); ctx.stroke();
      break;
    case 'frost':
      // Cozy fur-trimmed parka hood
      ctx.beginPath(); ctx.arc(0, -r * 0.36, r * 0.76, Math.PI * 0.92, Math.PI * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.trimColor;
      ctx.beginPath(); ctx.ellipse(0, -r * 0.6, r * 0.78, r * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'sun':
      // Radiant golden sun-ray crown
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, -r * 0.64);
      ctx.lineTo(-r * 0.58, -r * 1.24); ctx.lineTo(-r * 0.26, -r * 0.88);
      ctx.lineTo(0, -r * 1.46); ctx.lineTo(r * 0.26, -r * 0.88);
      ctx.lineTo(r * 0.58, -r * 1.24); ctx.lineTo(r * 0.66, -r * 0.64);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'wizard':
      // Tall curved starlight hat + brim
      ctx.beginPath(); ctx.ellipse(0, -r * 0.64, r * 1.0, r * 0.24, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.68); ctx.quadraticCurveTo(-r * 0.4, -r * 1.5, -r * 0.9, -r * 1.52); ctx.quadraticCurveTo(0, -r * 1.45, r * 0.54, -r * 0.68); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.trimColor;
      ctx.beginPath(); ctx.arc(r * 0.14, -r * 1.02, r * 0.14, 0, Math.PI * 2); ctx.fill();
      break;
    case 'smith':
      // Horned bronze forge helm
      ctx.beginPath(); ctx.arc(0, -r * 0.45, r * 0.72, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.trimColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.68); ctx.lineTo(-r * 1.06, -r * 1.25); ctx.lineTo(-r * 0.36, -r * 0.84);
      ctx.moveTo(r * 0.65, -r * 0.68); ctx.lineTo(r * 1.06, -r * 1.25); ctx.lineTo(r * 0.36, -r * 0.84);
      ctx.fill(); ctx.stroke();
      break;
    case 'kasa':
      // Wide woven bamboo kasa hat + pink blossom
      ctx.beginPath();
      ctx.moveTo(-r * 1.28, -r * 0.48); ctx.lineTo(0, -r * 1.28); ctx.lineTo(r * 1.28, -r * 0.48);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      celCircle(ctx, r * 0.55, -r * 0.72, r * 0.22, r * 0.2, skin.glowColor, out, lw * 0.7);
      break;
    case 'eclipse':
      // Shadowy pointed void cowl
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, r * 0.05); ctx.quadraticCurveTo(-r * 0.9, -r * 1.12, 0, -r * 1.38); ctx.quadraticCurveTo(r * 0.9, -r * 1.12, r * 0.82, r * 0.05);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0e0717';
      ctx.beginPath(); ctx.ellipse(r * 0.16, -r * 0.24, r * 0.44, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      drawExpressiveEyes(ctx, r * 0.18, -r * 0.24, r * 0.13, 'glow', skin.trimColor);
      break;
    case 'pirate':
      // Bold tricorn hat + golden skull emblem
      ctx.beginPath();
      ctx.moveTo(-r * 1.08, -r * 0.56);
      ctx.quadraticCurveTo(-r * 0.65, -r * 1.12, 0, -r * 0.98);
      ctx.quadraticCurveTo(r * 0.65, -r * 1.12, r * 1.08, -r * 0.56);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.trimColor;
      ctx.beginPath(); ctx.arc(0, -r * 0.78, r * 0.16, 0, Math.PI * 2); ctx.fill();
      break;
    case 'valkyrie':
      // Gleaming silver-gold winged helm
      ctx.beginPath(); ctx.arc(0, -r * 0.46, r * 0.72, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.62, -r * 0.62);
        ctx.lineTo(dir * r * 1.28, -r * 1.22);
        ctx.lineTo(dir * r * 1.08, -r * 0.52);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = skin.trimColor;
      ctx.fillRect(-r * 0.12, -r * 1.06, r * 0.24, r * 0.55);
      break;
    case 'mushroom':
      // Cozy oversized polka-dot toadstool cap!
      ctx.beginPath();
      ctx.moveTo(-r * 1.18, -r * 0.46);
      ctx.quadraticCurveTo(0, -r * 1.56, r * 1.18, -r * 0.46);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.trimColor;
      ctx.beginPath();
      ctx.arc(-r * 0.44, -r * 0.76, r * 0.17, 0, Math.PI * 2);
      ctx.arc(r * 0.24, -r * 0.96, r * 0.19, 0, Math.PI * 2);
      ctx.arc(r * 0.68, -r * 0.68, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'kitsune':
      // White fox shrine mask with crimson ear tips!
      ctx.fillStyle = skin.hatColor;
      ctx.beginPath(); ctx.moveTo(-r * 0.65, -r * 0.55); ctx.lineTo(-r * 0.85, -r * 1.42); ctx.lineTo(-r * 0.18, -r * 0.82); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.18, -r * 0.82); ctx.lineTo(r * 0.85, -r * 1.42); ctx.lineTo(r * 0.65, -r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.trimColor;
      ctx.beginPath(); ctx.moveTo(-r * 0.68, -r * 0.98); ctx.lineTo(-r * 0.85, -r * 1.42); ctx.lineTo(-r * 0.44, -r * 1.06); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.44, -r * 1.06); ctx.lineTo(r * 0.85, -r * 1.42); ctx.lineTo(r * 0.68, -r * 0.98); ctx.closePath(); ctx.fill();
      break;
  }

  // Real wooden staff + hanging glowing lantern / themed topper (with cast recoil!)
  ctx.save();
  ctx.translate(r * 0.82, r * 0.1);
  ctx.rotate(castAnim * 0.48);
  ctx.translate(-r * 0.82, -r * 0.1);
  ctx.strokeStyle = '#5c3c22';
  ctx.lineWidth = lw * 1.15;
  ctx.beginPath();
  ctx.moveTo(r * 0.86, r * 0.86);
  ctx.lineTo(r * 0.98, -r * 0.98);
  ctx.stroke();

  const orbX = r * 1.02;
  const orbY = -r * 0.84 + Math.sin(time * 6) * r * 0.06;
  const lg = ctx.createRadialGradient(orbX, orbY, r * 0.05, orbX, orbY, r * (0.75 + castAnim * 0.35));
  lg.addColorStop(0, skin.glowColor);
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(orbX, orbY, r * (0.75 + castAnim * 0.35), 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = out;
  ctx.lineWidth = lw * 0.8;
  ctx.fillStyle = skin.glowColor;
  if (skin.hat === 'smith') {
    roundRect(ctx, orbX - r * 0.3, orbY - r * 0.24, r * 0.6, r * 0.44, 5); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(orbX, orbY, r * (0.28 + castAnim * 0.09), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffef0';
    ctx.beginPath(); ctx.arc(orbX - r * 0.07, orbY - r * 0.07, r * 0.09, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}
