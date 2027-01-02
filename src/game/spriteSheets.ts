import { FIGHTER_SPECS, FighterId, FighterState } from './types';

export const SPRITE_SHEET_FRAMES = 6;

type BaseSheetKey =
  | 'kai'
  | 'vex'
  | 'titan'
  | 'female_mma'
  | 'female_gi'
  | 'female_armor'
  | 'male_cyber'
  | 'male_monk'
  | 'male_heavy';

const BASE_SHEET_PATHS: Record<BaseSheetKey, string> = {
  kai: './sprites/kai_sheet.png',
  vex: './sprites/vex_sheet.png',
  titan: './sprites/titan_sheet.png',
  female_mma: './sprites/female_mma_sheet.png',
  female_gi: './sprites/female_gi_sheet.png',
  female_armor: './sprites/female_armor_sheet.png',
  male_cyber: './sprites/male_cyber_sheet.png',
  male_monk: './sprites/male_monk_sheet.png',
  male_heavy: './sprites/male_heavy_sheet.png',
};

// Matches the packed cell geometry (440x640 cells, torso at x=185, feet at y=618)
const ANCHOR_X_RATIO = 185 / 440;
const BASELINE_Y_RATIO = 618 / 640;

interface FighterSpriteConfig {
  base: BaseSheetKey;
  renderHeight: number;
  /** Optional photographic color grading applied once into a cached offscreen canvas */
  tint?: {
    /** Hex tint blended selectively into neutral/clothing/armor pixels while preserving skin */
    clothColor?: string;
    clothStrength?: number;
    /** Subtle skin-tone warmth/brightness multiplier (1.0 = natural unchanged) */
    skinBrightness?: number;
    skinSaturation?: number;
    skinWarmth?: number;
    /** Overall contrast bump for gritty arcade punch */
    contrast?: number;
    /** Colored rim light painted lightly onto the fighter's silhouette edge */
    rimColor?: string;
    rimAlpha?: number;
    /** Saturation shift applied to neutral clothes/armor (0 = keep original) */
    hueTintOnly?: boolean;
  };
}

// Every single one of the 31 fighters maps to a real photorealistic 6-pose human sprite sheet.
// Original 3 keep their exact un-tinted signature sheets and heights.
const FIGHTER_SHEET_CONFIG: Record<string, FighterSpriteConfig> = {
  // --- Original 3 (untouched signature sheets) ---
  kai: { base: 'kai', renderHeight: 226 },
  vex: { base: 'vex', renderHeight: 234 },
  titan: { base: 'titan', renderHeight: 248 },

  // --- 14 Female Fighters (all using real photorealistic female human sheets) ---
  sora: {
    base: 'female_mma',
    renderHeight: 218,
    tint: { clothColor: '#0284c7', clothStrength: 0.32, rimColor: '#38bdf8', rimAlpha: 0.22 },
  },
  scarlet: {
    base: 'female_mma',
    renderHeight: 220,
    tint: { clothColor: '#be123c', clothStrength: 0.56, skinBrightness: 0.96, skinWarmth: 8, rimColor: '#fb7185', rimAlpha: 0.26 },
  },
  maya: {
    base: 'female_mma',
    renderHeight: 216,
    tint: { clothColor: '#ea580c', clothStrength: 0.55, skinBrightness: 0.78, skinWarmth: 12, contrast: 1.06, rimColor: '#fdba74', rimAlpha: 0.24 },
  },
  sera: {
    base: 'female_mma',
    renderHeight: 221,
    tint: { clothColor: '#0f766e', clothStrength: 0.58, skinBrightness: 0.92, rimColor: '#2dd4bf', rimAlpha: 0.26 },
  },

  jade: {
    base: 'female_gi',
    renderHeight: 222,
    tint: { clothColor: '#059669', clothStrength: 0.58, rimColor: '#34d399', rimAlpha: 0.24 },
  },
  hana: {
    base: 'female_gi',
    renderHeight: 219,
    tint: { clothColor: '#e11d48', clothStrength: 0.46, skinBrightness: 1.04, rimColor: '#fda4af', rimAlpha: 0.24 },
  },
  zara: {
    base: 'female_gi',
    renderHeight: 224,
    tint: { clothColor: '#b45309', clothStrength: 0.58, skinBrightness: 0.78, skinWarmth: 14, rimColor: '#fcd34d', rimAlpha: 0.25 },
  },
  lyra: {
    base: 'female_gi',
    renderHeight: 217,
    tint: { clothColor: '#0284c7', clothStrength: 0.5, skinBrightness: 1.05, rimColor: '#7dd3fc', rimAlpha: 0.26 },
  },

  valkyrie: {
    base: 'female_armor',
    renderHeight: 232,
    tint: { clothColor: '#a16207', clothStrength: 0.34, rimColor: '#fde047', rimAlpha: 0.24 },
  },
  freya: {
    base: 'female_armor',
    renderHeight: 236,
    tint: { clothColor: '#38bdf8', clothStrength: 0.36, skinBrightness: 1.04, contrast: 1.05, rimColor: '#bae6fd', rimAlpha: 0.28 },
  },
  kora: {
    base: 'female_armor',
    renderHeight: 238,
    tint: { clothColor: '#b45309', clothStrength: 0.42, skinBrightness: 0.64, skinWarmth: 10, contrast: 1.08, rimColor: '#f59e0b', rimAlpha: 0.26 },
  },
  nyx: {
    base: 'female_armor',
    renderHeight: 222,
    tint: { clothColor: '#6d28d9', clothStrength: 0.56, skinBrightness: 0.94, contrast: 1.08, rimColor: '#a78bfa', rimAlpha: 0.28 },
  },
  raven: {
    base: 'female_armor',
    renderHeight: 226,
    tint: { clothColor: '#3730a3', clothStrength: 0.56, skinBrightness: 0.88, contrast: 1.08, rimColor: '#818cf8', rimAlpha: 0.26 },
  },
  aria: {
    base: 'female_armor',
    renderHeight: 221,
    tint: { clothColor: '#db2777', clothStrength: 0.56, skinBrightness: 1.0, rimColor: '#f472b6', rimAlpha: 0.3 },
  },

  // --- 14 Male Fighters (all using real photorealistic male human sheets) ---
  axel: {
    base: 'male_cyber',
    renderHeight: 232,
    tint: { clothColor: '#ca8a04', clothStrength: 0.32, rimColor: '#fde047', rimAlpha: 0.26 },
  },
  orion: {
    base: 'male_cyber',
    renderHeight: 234,
    tint: { clothColor: '#7e22ce', clothStrength: 0.56, skinBrightness: 0.82, skinWarmth: 8, rimColor: '#c084fc', rimAlpha: 0.28 },
  },
  cyrus: {
    base: 'male_cyber',
    renderHeight: 231,
    tint: { clothColor: '#0891b2', clothStrength: 0.54, skinBrightness: 0.92, rimColor: '#22d3ee', rimAlpha: 0.28 },
  },
  dante: {
    base: 'male_cyber',
    renderHeight: 233,
    tint: { clothColor: '#b91c1c', clothStrength: 0.58, skinBrightness: 1.0, contrast: 1.06, rimColor: '#f87171', rimAlpha: 0.28 },
  },

  shen: {
    base: 'male_monk',
    renderHeight: 232,
    tint: { clothColor: '#15803d', clothStrength: 0.44, rimColor: '#4ade80', rimAlpha: 0.24 },
  },
  jin: {
    base: 'male_monk',
    renderHeight: 228,
    tint: { clothColor: '#1d4ed8', clothStrength: 0.54, skinBrightness: 0.98, rimColor: '#60a5fa', rimAlpha: 0.26 },
  },
  shiro: {
    base: 'male_monk',
    renderHeight: 230,
    tint: { clothColor: '#94a3b8', clothStrength: 0.52, skinBrightness: 1.05, contrast: 1.06, rimColor: '#bae6fd', rimAlpha: 0.28 },
  },
  ryuji: {
    base: 'vex',
    renderHeight: 234,
    tint: { clothColor: '#1d4ed8', clothStrength: 0.68, skinBrightness: 0.98, rimColor: '#60a5fa', rimAlpha: 0.24 },
  },

  brutus: {
    base: 'male_heavy',
    renderHeight: 248,
    tint: { clothColor: '#c2410c', clothStrength: 0.34, rimColor: '#fb923c', rimAlpha: 0.24 },
  },
  drake: {
    base: 'male_heavy',
    renderHeight: 250,
    tint: { clothColor: '#991b1b', clothStrength: 0.48, skinBrightness: 0.84, skinWarmth: 10, contrast: 1.08, rimColor: '#f97316', rimAlpha: 0.28 },
  },
  toro: {
    base: 'male_heavy',
    renderHeight: 252,
    tint: { clothColor: '#be123c', clothStrength: 0.52, skinBrightness: 1.08, skinWarmth: 8, rimColor: '#fda4af', rimAlpha: 0.26 },
  },
  kane: {
    base: 'titan',
    renderHeight: 246,
    tint: { clothColor: '#4d7c0f', clothStrength: 0.58, skinBrightness: 0.92, rimColor: '#a3e635', rimAlpha: 0.24 },
  },
  leon: {
    base: 'kai',
    renderHeight: 229,
    tint: { clothColor: '#64748b', clothStrength: 0.56, skinBrightness: 1.0, contrast: 1.06, rimColor: '#e2e8f0', rimAlpha: 0.26 },
  },
  malik: {
    base: 'kai',
    renderHeight: 231,
    tint: { clothColor: '#047857', clothStrength: 0.56, skinBrightness: 0.72, skinWarmth: 10, contrast: 1.06, rimColor: '#34d399', rimAlpha: 0.26 },
  },
};

export type LoadedSpriteDrawable = HTMLImageElement | HTMLCanvasElement;

type SheetStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface BaseSheetEntry {
  img: HTMLImageElement | null;
  status: SheetStatus;
}

const baseRegistry: Partial<Record<BaseSheetKey, BaseSheetEntry>> = {};
const tintedCache = new Map<string, HTMLCanvasElement>();

let flashCanvas: HTMLCanvasElement | null = null;
let flashCtx: CanvasRenderingContext2D | null = null;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Generates a cached offscreen photorealistic fighter variant by selectively tinting
 * neutral fabric/armor/wraps while preserving natural human skin warmth, highlights, and depth.
 */
function buildTintedSheet(id: string, img: HTMLImageElement, cfg: FighterSpriteConfig): LoadedSpriteDrawable {
  const tint = cfg.tint;
  if (!tint || typeof document === 'undefined') return img;

  const cached = tintedCache.get(id);
  if (cached) return cached;

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img;

  ctx.drawImage(img, 0, 0);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    return img;
  }

  const data = imageData.data;
  const clothRgb = tint.clothColor ? hexToRgb(tint.clothColor) : null;
  const clothStr = tint.clothStrength ?? 0;
  const skinBright = tint.skinBrightness ?? 1;
  const skinWarm = tint.skinWarmth ?? 0;
  const contrast = tint.contrast ?? 1;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 8) continue;

    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    // Human skin detection heuristic: warm hue (R > G > B) with moderate saturation & luminance.
    // On red-gi base (`vex`), crimson gi cloth has very high R - G, so restrict skin check cleanly.
    const rg = r - g;
    const gb = g - b;
    const isSkin =
      r > 72 &&
      rg > 6 &&
      rg < 68 &&
      gb > 4 &&
      sat > 0.16 &&
      sat < 0.68 &&
      lum > 46 &&
      lum < 238;

    if (isSkin) {
      r = r * skinBright + skinWarm;
      g = g * skinBright + skinWarm * 0.25;
      b = b * skinBright - skinWarm * 0.35;
    } else if (clothRgb && clothStr > 0) {
      // Shift neutral clothing, armor, gi fabric, and bold cloth trim toward fighter signature color
      // while keeping pure dark shadows dark and crisp highlights bright.
      const isHighlight = lum > 195 && sat < 0.12;
      const effStr = isHighlight ? clothStr * 0.32 : clothStr;
      // Multiply-overlay hybrid so fabric folds & metallic speculars remain photorealistic
      const lumNorm = lum / 255;
      const targetR = lumNorm < 0.5 ? 2 * lumNorm * clothRgb[0] : 255 - 2 * (1 - lumNorm) * (255 - clothRgb[0]);
      const targetG = lumNorm < 0.5 ? 2 * lumNorm * clothRgb[1] : 255 - 2 * (1 - lumNorm) * (255 - clothRgb[1]);
      const targetB = lumNorm < 0.5 ? 2 * lumNorm * clothRgb[2] : 255 - 2 * (1 - lumNorm) * (255 - clothRgb[2]);
      // Push saturated red gi (`vex`) strongly so cobalt/emerald variants read cleanly
      const boost = cfg.base === 'vex' && rg > 45 ? Math.min(0.92, effStr * 1.35) : effStr;
      r = r * (1 - boost) + targetR * boost;
      g = g * (1 - boost) + targetG * boost;
      b = b * (1 - boost) + targetB * boost;
    }

    if (contrast !== 1) {
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }

  ctx.putImageData(imageData, 0, 0);

  // Subtle colored arcade rim-light edge sheen matching the fighter's signature energy color
  if (tint.rimColor && (tint.rimAlpha ?? 0) > 0) {
    const rimCanvas = document.createElement('canvas');
    rimCanvas.width = w;
    rimCanvas.height = h;
    const rctx = rimCanvas.getContext('2d');
    if (rctx) {
      rctx.drawImage(canvas, 0, 0);
      rctx.globalCompositeOperation = 'source-in';
      rctx.fillStyle = tint.rimColor;
      rctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = tint.rimAlpha ?? 0.22;
      // Offset left/top softly so the fighter catches neon dojo rim light
      ctx.drawImage(rimCanvas, -3, -2);
      ctx.restore();
    }
  }

  tintedCache.set(id, canvas);
  return canvas;
}

function ensureBaseLoading(base: BaseSheetKey): void {
  let entry = baseRegistry[base];
  if (!entry) {
    entry = { img: null, status: 'idle' };
    baseRegistry[base] = entry;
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
    entry!.img = img;
    entry!.status = img.naturalWidth > 0 ? 'loaded' : 'error';
  };
  img.onerror = () => {
    entry!.img = null;
    entry!.status = 'error';
  };
  img.src = BASE_SHEET_PATHS[base];
}

export function preloadFighterSpriteSheets(): void {
  ensureBaseLoading('kai');
  ensureBaseLoading('vex');
  ensureBaseLoading('titan');
  ensureBaseLoading('female_mma');
  ensureBaseLoading('female_gi');
  ensureBaseLoading('female_armor');
  ensureBaseLoading('male_cyber');
  ensureBaseLoading('male_monk');
  ensureBaseLoading('male_heavy');
}

export function getFighterSpriteSheetPath(id: FighterId): string | null {
  const cfg = FIGHTER_SHEET_CONFIG[id];
  return cfg ? BASE_SHEET_PATHS[cfg.base] : null;
}

export function getLoadedSpriteSheet(id: FighterId): LoadedSpriteDrawable | null {
  const cfg = FIGHTER_SHEET_CONFIG[id];
  if (!cfg) return null;
  const entry = baseRegistry[cfg.base];
  if (!entry || entry.status === 'idle') {
    ensureBaseLoading(cfg.base);
    return null;
  }
  if (entry.status === 'loaded' && entry.img && entry.img.complete && entry.img.naturalWidth > 0) {
    return cfg.tint ? buildTintedSheet(id, entry.img, cfg) : entry.img;
  }
  return null;
}

function getSourceDims(drawable: LoadedSpriteDrawable): { w: number; h: number } {
  if (drawable instanceof HTMLImageElement) {
    return { w: drawable.naturalWidth, h: drawable.naturalHeight };
  }
  return { w: drawable.width, h: drawable.height };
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

function getFighterAccentColors(id: FighterId): { color: string; bright: string } {
  const spec = FIGHTER_SPECS[id];
  if (spec) return { color: spec.accent, bright: spec.accentLight };
  return { color: '#06b6d4', bright: '#67e8f9' };
}

export function drawSpriteSheetFighter(
  ctx: CanvasRenderingContext2D,
  img: LoadedSpriteDrawable,
  f: FighterState,
  options?: { isReflection?: boolean; alpha?: number; overrideX?: number; overrideY?: number; scale?: number }
): void {
  const frameIndex = getFighterFrameIndex(f);
  const { w: natW, h: natH } = getSourceDims(img);
  const fw = natW / SPRITE_SHEET_FRAMES;
  const fh = natH;
  const sx = frameIndex * fw;
  const sy = 0;

  const isReflection = Boolean(options?.isReflection);
  const x = options?.overrideX ?? f.x;
  const y = options?.overrideY ?? f.y;
  const extraScale = options?.scale ?? 1;
  const accent = getFighterAccentColors(f.id);
  const cfg = FIGHTER_SHEET_CONFIG[f.id];

  const drawH = (cfg?.renderHeight ?? 228) * extraScale;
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
      tilt = -0.07;
      offsetX = -5;
    } else if (p <= atk.windup + atk.active) {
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
  img: LoadedSpriteDrawable,
  id: FighterId,
  animTime: number,
  facing: 1 | -1 = 1
): void {
  const { w: natW, h: natH } = getSourceDims(img);
  const fw = natW / SPRITE_SHEET_FRAMES;
  const fh = natH;
  const accent = getFighterAccentColors(id);
  const cfg = FIGHTER_SHEET_CONFIG[id];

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
  const sizeRatio = cfg ? (cfg.renderHeight / 230) : 1;
  const targetH = height * Math.min(1.12, Math.max(1.0, 1.04 * sizeRatio));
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
