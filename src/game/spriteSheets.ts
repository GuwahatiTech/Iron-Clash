import { FighterId, FighterState } from './types';

export const SPRITE_SHEET_FRAMES = 6;
const BUNDLED_SPRITE_SHEETS = new Set(['kai', 'vex', 'titan']);
const SPRITE_PATHS: Record<string, string> = {
  kai: './sprites/kai_sheet.png',
  vex: './sprites/vex_sheet.png',
  titan: './sprites/titan_sheet.png',
};

// Matches the packed cell geometry (440x640 cells, torso at x=185, feet at y=618)
const ANCHOR_X_RATIO = 185 / 440;
const BASELINE_Y_RATIO = 618 / 640;

// Visual full-cell height in virtual 1280x720 arena coordinates so each fighter
// keeps authentic relative stature and aligns directly with existing hurtboxes.
const FIGHTER_RENDER_HEIGHT: Record<string, number> = {
  kai: 226,
  vex: 234,
  titan: 248,
};

const FIGHTER_ACCENT: Record<string, { color: string; bright: string }> = {
  kai: { color: '#06b6d4', bright: '#67e8f9' },
  vex: { color: '#dc2626', bright: '#fca5a5' },
  titan: { color: '#d97706', bright: '#fcd34d' },
};

type SheetStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface SheetEntry {
  img: HTMLImageElement | null;
  status: SheetStatus;
}

const registry: Record<string, SheetEntry> = {
  kai: { img: null, status: 'idle' },
  vex: { img: null, status: 'idle' },
  titan: { img: null, status: 'idle' },
};

let flashCanvas: HTMLCanvasElement | null = null;
let flashCtx: CanvasRenderingContext2D | null = null;

function ensureLoading(id: FighterId): void {
  if (!BUNDLED_SPRITE_SHEETS.has(id)) return;
  let entry = registry[id];
  if (!entry) {
    entry = { img: null, status: 'idle' };
    registry[id] = entry;
  }
  if (entry.status !== 'idle') return;
  if (typeof Image === 'undefined') {
    entry.status = 'error';
    return;
  }
  entry.status = 'loading';
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    entry.img = img;
    entry.status = img.naturalWidth > 0 ? 'loaded' : 'error';
  };
  img.onerror = () => {
    entry.img = null;
    entry.status = 'error';
  };
  img.src = SPRITE_PATHS[id];
}

export function preloadFighterSpriteSheets(): void {
  ensureLoading('kai');
  ensureLoading('vex');
  ensureLoading('titan');
}

export function getLoadedSpriteSheet(id: FighterId): HTMLImageElement | null {
  if (!BUNDLED_SPRITE_SHEETS.has(id)) return null;
  const entry = registry[id];
  if (!entry || entry.status === 'idle') {
    ensureLoading(id);
    return null;
  }
  if (entry.status === 'loaded' && entry.img && entry.img.complete && entry.img.naturalWidth > 0) {
    return entry.img;
  }
  return null;
}

/**
 * Cleanly maps the fighter's state machine to one of the 6 equal horizontal frames:
 *   0 = idle / walk / crouch / victory
 *   1 = light attack
 *   2 = heavy attack
 *   3 = special attack
 *   4 = jump / block
 *   5 = hitstun / KO
 */
export function getFighterFrameIndex(f: FighterState): number {
  if (f.action === 'hitstun' || f.action === 'knockdown' || f.action === 'ko') {
    return 5;
  }
  if (f.activeAttack) {
    if (f.activeAttack.id === 'light') return 1;
    if (f.activeAttack.id === 'heavy') return 2;
    if (f.activeAttack.id === 'special') return 3;
  }
  if (f.action === 'jump' || f.action === 'block_stand' || f.action === 'block_crouch') {
    return 4;
  }
  return 0;
}

function getScratchFlashCanvas(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!flashCanvas) {
    flashCanvas = document.createElement('canvas');
    flashCtx = flashCanvas.getContext('2d');
  }
  if (!flashCtx) return null;
  if (flashCanvas.width !== w || flashCanvas.height !== h) {
    flashCanvas.width = w;
    flashCanvas.height = h;
  }
  return flashCtx;
}

export function drawSpriteSheetFighter(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  f: FighterState,
  options?: { isReflection?: boolean; alpha?: number; overrideX?: number; overrideY?: number; scale?: number }
): void {
  const frameIndex = getFighterFrameIndex(f);
  const fw = img.naturalWidth / SPRITE_SHEET_FRAMES;
  const fh = img.naturalHeight;
  const sx = frameIndex * fw;
  const sy = 0;

  const isReflection = Boolean(options?.isReflection);
  const x = options?.overrideX ?? f.x;
  const y = options?.overrideY ?? f.y;
  const extraScale = options?.scale ?? 1;
  const accent = FIGHTER_ACCENT[f.id];

  const drawH = FIGHTER_RENDER_HEIGHT[f.id] * extraScale;
  const drawW = drawH * (fw / fh);
  const anchorX = drawW * ANCHOR_X_RATIO;
  const anchorY = drawH * BASELINE_Y_RATIO;

  // --- Subtle procedural animation polish on top of static frame ---
  const t = f.animTime;
  let bobY = 0;
  let tilt = 0;
  let poseScaleX = 1;
  let poseScaleY = 1;
  let offsetX = 0;

  if (f.action === 'idle') {
    const breath = Math.sin(t * 4.4);
    bobY = breath * 1.4;
    poseScaleY = 1 + breath * 0.014;
    poseScaleX = 1 - breath * 0.008;
  } else if (f.action === 'walk_fwd' || f.action === 'walk_back') {
    const dir = f.action === 'walk_fwd' ? 1 : -1;
    bobY = -Math.abs(Math.sin(f.walkCycle * 2.2)) * 5;
    tilt = dir * 0.065;
  } else if (f.action === 'crouch') {
    poseScaleY = 0.78;
    poseScaleX = 1.09;
    bobY = 3;
  } else if (f.action === 'block_stand') {
    tilt = -0.05;
    offsetX = -4;
  } else if (f.action === 'block_crouch') {
    poseScaleY = 0.76;
    poseScaleX = 1.1;
    tilt = -0.06;
    offsetX = -4;
  } else if (f.action === 'jump') {
    const rising = f.vy < 0;
    tilt = rising ? 0.09 : -0.05;
    poseScaleY = rising ? 1.05 : 0.98;
  } else if (f.action === 'hitstun') {
    tilt = -0.08;
    offsetX = -6;
  } else if (f.action === 'knockdown' || f.action === 'ko') {
    tilt = -1.44;
    bobY = -22;
  } else if (f.action === 'victory') {
    bobY = Math.sin(t * 4) * 2;
    poseScaleY = 1.02 + Math.sin(t * 4) * 0.015;
  } else if (f.activeAttack) {
    const atk = f.activeAttack;
    const p = f.actionTimer;
    if (p < atk.windup) {
      // Coil back slightly during windup
      tilt = -0.07;
      offsetX = -5;
    } else if (p <= atk.windup + atk.active) {
      // Explosive lunge forward on active frames
      tilt = atk.id === 'special' ? 0.09 : atk.id === 'heavy' ? 0.07 : 0.04;
      offsetX = atk.id === 'special' ? 14 : atk.id === 'heavy' ? 10 : 6;
    } else {
      tilt = 0.02;
    }
  }

  // --- Motion-blur ghost afterimages on active heavy & special attacks ---
  const showGhost =
    !isReflection &&
    !options?.overrideX &&
    f.activeAttack &&
    (f.activeAttack.id === 'heavy' || f.activeAttack.id === 'special') &&
    f.actionTimer >= f.activeAttack.windup * 0.7 &&
    f.actionTimer <= f.activeAttack.windup + f.activeAttack.active + 0.08;

  if (showGhost && f.activeAttack) {
    const ghostCount = f.activeAttack.id === 'special' ? 3 : 2;
    const spacing = f.activeAttack.id === 'special' ? 30 : 20;
    const tw = Math.max(1, Math.round(fw * 0.5));
    const th = Math.max(1, Math.round(fh * 0.5));
    const sctx = getScratchFlashCanvas(tw, th);
    if (sctx && flashCanvas) {
      sctx.clearRect(0, 0, tw, th);
      sctx.globalCompositeOperation = 'source-over';
      sctx.drawImage(img, sx, sy, fw, fh, 0, 0, tw, th);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = f.activeAttack.id === 'special' ? accent.bright : accent.color;
      sctx.fillRect(0, 0, tw, th);
      sctx.globalCompositeOperation = 'source-over';

      for (let g = ghostCount; g >= 1; g--) {
        ctx.save();
        ctx.translate(x - f.facing * g * spacing, y + bobY);
        ctx.scale(f.facing * f.squashX * poseScaleX, f.squashY * poseScaleY);
        ctx.rotate(tilt);
        ctx.globalAlpha = (f.activeAttack.id === 'special' ? 0.34 : 0.22) / g;
        ctx.drawImage(flashCanvas, 0, 0, tw, th, -anchorX, -anchorY, drawW, drawH);
        ctx.restore();
      }
    }
  }

  ctx.save();
  ctx.translate(x, y);

  if (isReflection) {
    // Wet-floor reflection: vertically flipped low-opacity copy anchored at feet
    ctx.scale(f.facing * f.squashX * poseScaleX, -0.52 * f.squashY * poseScaleY);
    ctx.globalAlpha = options?.alpha ?? 0.22;
    ctx.translate(offsetX, 0);
    ctx.rotate(tilt);
    ctx.drawImage(img, sx, sy, fw, fh, -anchorX, -anchorY, drawW, drawH);
    ctx.restore();
    return;
  }

  if (options?.alpha !== undefined) ctx.globalAlpha = options.alpha;

  // Subtle grounded aura glow when special meter >= 50 or executing special
  const showAura = f.meter >= 50 || f.activeAttack?.id === 'special';
  if (showAura) {
    ctx.save();
    ctx.fillStyle = accent.color;
    ctx.globalAlpha = f.activeAttack?.id === 'special' ? 0.22 : 0.08 + Math.sin(t * 7) * 0.03;
    ctx.beginPath();
    ctx.ellipse(0, -drawH * 0.42, drawW * 0.32, drawH * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(0, bobY);
  ctx.scale(f.facing * f.squashX * poseScaleX, f.squashY * poseScaleY);
  ctx.translate(offsetX, 0);
  ctx.rotate(tilt);

  // Draw crisp photorealistic sprite frame
  ctx.drawImage(img, sx, sy, fw, fh, -anchorX, -anchorY, drawW, drawH);

  // Hit-flash tint silhouette overlay on impact
  if (f.hitFlashTimer > 0) {
    const tw = Math.max(1, Math.round(fw * 0.5));
    const th = Math.max(1, Math.round(fh * 0.5));
    const sctx = getScratchFlashCanvas(tw, th);
    if (sctx && flashCanvas) {
      sctx.clearRect(0, 0, tw, th);
      sctx.globalCompositeOperation = 'source-over';
      sctx.drawImage(img, sx, sy, fw, fh, 0, 0, tw, th);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = '#fffbeb';
      sctx.fillRect(0, 0, tw, th);
      sctx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(flashCanvas, 0, 0, tw, th, -anchorX, -anchorY, drawW, drawH);
      ctx.restore();
    }
  }

  // Metallic guard deflection arc when blocking
  if (f.action === 'block_stand' || f.action === 'block_crouch') {
    ctx.save();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(22, -drawH * 0.58, 36, -0.82, 0.78);
    ctx.stroke();
    ctx.strokeStyle = accent.bright;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(26, -drawH * 0.58, 39, -0.68, 0.68);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawSpriteSheetPortrait(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  img: HTMLImageElement,
  id: FighterId,
  animTime: number,
  facing: 1 | -1 = 1
): void {
  const fw = img.naturalWidth / SPRITE_SHEET_FRAMES;
  const fh = img.naturalHeight;
  const accent = FIGHTER_ACCENT[id];

  ctx.clearRect(0, 0, width, height);

  // Gritty dramatic dojo spotlight backdrop matching fighter accent
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#090e1a');
  bg.addColorStop(0.55, '#12192b');
  bg.addColorStop(1, '#06080f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = `${accent.color}28`;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.45, width * 0.38, height * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floor contact shadow ellipse
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.94, 46, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crop cleanly around idle pose (frame 0) with breathing bob and full headroom
  const targetH = height * (id === 'titan' ? 1.04 : id === 'vex' ? 1.09 : 1.07);
  const drawW = targetH * (fw / fh);
  const anchorX = drawW * ANCHOR_X_RATIO;
  const anchorY = targetH * BASELINE_Y_RATIO;
  const breath = Math.sin(animTime * 4.2);

  ctx.save();
  ctx.translate(width * 0.5, height * 0.94 + breath * 1.4);
  ctx.scale(facing, 1 + breath * 0.012);
  ctx.drawImage(img, 0, 0, fw, fh, -anchorX, -anchorY, drawW, targetH);
  ctx.restore();
}
