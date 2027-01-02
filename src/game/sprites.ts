import { EXTRA_APPEARANCES } from './rosterData';
import {
  drawCustomFighterPortrait,
  drawCustomFighterSprite,
} from './rosterRenderer';
import {
  drawSpriteSheetFighter,
  drawSpriteSheetPortrait,
  getLoadedSpriteSheet,
} from './spriteSheets';
import { FIGHTER_SPECS, FighterId, FighterState } from './types';

interface Palette {
  skinBase: string;
  skinMid: string;
  skinShadow: string;
  skinDeep: string;
  skinHighlight: string;
  hair: string;
  hairHi: string;
  clothBase: string;
  clothShade: string;
  clothLight: string;
  pantsBase: string;
  pantsShade: string;
  pantsLight: string;
  accent: string;
  accentDark: string;
  accentBright: string;
  wrapBase: string;
  wrapShade: string;
  wrapLight: string;
  rim: string;
  edge: string;
}

const PALETTES: Record<FighterId, Palette> = {
  kai: {
    skinBase: '#c68863',
    skinMid: '#aa6c49',
    skinShadow: '#6c3e26',
    skinDeep: '#452414',
    skinHighlight: '#f2c3a4',
    hair: '#111621',
    hairHi: '#334155',
    clothBase: '#182433',
    clothShade: '#0b121d',
    clothLight: '#334e68',
    pantsBase: '#1a2330',
    pantsShade: '#0d121a',
    pantsLight: '#33445c',
    accent: '#0891b2',
    accentDark: '#0e4f63',
    accentBright: '#67e8f9',
    wrapBase: '#c4c0b8',
    wrapShade: '#76726a',
    wrapLight: '#e5e2dc',
    rim: '#67e8f9',
    edge: 'rgba(10, 14, 22, 0.55)',
  },
  vex: {
    skinBase: '#d29a76',
    skinMid: '#b57b58',
    skinShadow: '#71432c',
    skinDeep: '#472617',
    skinHighlight: '#f5ccb0',
    hair: '#1f1414',
    hairHi: '#4f302e',
    clothBase: '#8c1d1d',
    clothShade: '#4a0b0b',
    clothLight: '#c53030',
    pantsBase: '#781818',
    pantsShade: '#3d0808',
    pantsLight: '#aa2626',
    accent: '#dc2626',
    accentDark: '#7f1d1d',
    accentBright: '#fca5a5',
    wrapBase: '#c8c0b4',
    wrapShade: '#756c62',
    wrapLight: '#e8e2d8',
    rim: '#7dd3fc',
    edge: 'rgba(14, 10, 14, 0.58)',
  },
  titan: {
    skinBase: '#b6805e',
    skinMid: '#966345',
    skinShadow: '#5a3723',
    skinDeep: '#361f12',
    skinHighlight: '#e5b697',
    hair: '#181513',
    hairHi: '#44403c',
    clothBase: '#26272b',
    clothShade: '#131417',
    clothLight: '#52525b',
    pantsBase: '#2c302e',
    pantsShade: '#161817',
    pantsLight: '#4e5652',
    accent: '#d97706',
    accentDark: '#78350f',
    accentBright: '#fcd34d',
    wrapBase: '#bfb29f',
    wrapShade: '#6f6253',
    wrapLight: '#e2d7c8',
    rim: '#67e8f9',
    edge: 'rgba(10, 10, 14, 0.62)',
  },
};

interface PoseParams {
  hipY: number;
  hipOffsetX: number;
  torsoLean: number;
  torsoTwist: number;
  headTilt: number;
  bodyRot: number;
  backThigh: number;
  backShin: number;
  frontThigh: number;
  frontShin: number;
  backUpperArm: number;
  backForearm: number;
  frontUpperArm: number;
  frontForearm: number;
  auraAlpha: number;
  guardShield: boolean;
  smear: 'none' | 'jab' | 'heavy_punch' | 'high_kick' | 'special_rush' | 'special_wave' | 'quake';
  smearProgress: number;
}

function computePose(f: FighterState): PoseParams {
  const t = f.animTime;
  const breath = Math.sin(t * 4.2);
  const spec = FIGHTER_SPECS[f.id];
  const baseHipY = f.id === 'titan' ? -96 : f.id === 'vex' ? -90 : -87;

  // Authentic grounded three-quarter martial arts stance:
  // Low athletic center of gravity, elbows tucked near ribs, fists guarding chin/cheek
  const pose: PoseParams = {
    hipY: baseHipY + breath * 1.4,
    hipOffsetX: 0,
    torsoLean: 0.14 + breath * 0.014,
    torsoTwist: 0.25,
    headTilt: 0.04,
    bodyRot: 0,
    backThigh: 0.44,
    backShin: -0.22,
    frontThigh: -0.46,
    frontShin: 0.36,
    backUpperArm: -0.78 + breath * 0.035,
    backForearm: -1.72,
    frontUpperArm: -0.22 - breath * 0.035,
    frontForearm: -2.02,
    auraAlpha: f.meter >= 50 ? 0.22 + Math.sin(t * 7.5) * 0.08 : 0,
    guardShield: false,
    smear: 'none',
    smearProgress: 0,
  };

  // VEX holds a classic balanced shotokan karate guard
  if (f.id === 'vex') {
    pose.torsoLean = 0.12 + breath * 0.012;
    pose.backThigh = 0.48;
    pose.backShin = -0.24;
    pose.frontThigh = -0.5;
    pose.frontShin = 0.4;
    pose.backUpperArm = -0.92 + breath * 0.03;
    pose.backForearm = -1.62;
    pose.frontUpperArm = -0.14 - breath * 0.03;
    pose.frontForearm = -1.96;
  }

  // TITAN holds a compact heavyweight boxer guard with chin tucked
  if (f.id === 'titan') {
    pose.torsoLean = 0.18 + breath * 0.01;
    pose.headTilt = 0.09;
    pose.backThigh = 0.38;
    pose.backShin = -0.18;
    pose.frontThigh = -0.42;
    pose.frontShin = 0.34;
    pose.backUpperArm = -0.74 + breath * 0.03;
    pose.backForearm = -1.78;
    pose.frontUpperArm = -0.34 - breath * 0.03;
    pose.frontForearm = -2.08;
  }

  if (f.action === 'walk_fwd' || f.action === 'walk_back') {
    const dir = f.action === 'walk_fwd' ? 1 : -1;
    const s = Math.sin(f.walkCycle * 1.4 * dir);
    const c = Math.cos(f.walkCycle * 1.4 * dir);
    pose.torsoLean = f.action === 'walk_fwd' ? 0.2 : 0.05;
    pose.hipY = baseHipY + Math.abs(c) * 3.2;
    pose.frontThigh = -0.22 - s * 0.42;
    pose.frontShin = Math.max(0.08, s * 0.35 + 0.18);
    pose.backThigh = 0.22 + s * 0.42;
    pose.backShin = Math.max(-0.42, -s * 0.35 - 0.1);
    pose.backUpperArm = -0.96 + s * 0.14;
    pose.frontUpperArm = -0.36 - s * 0.14;
  } else if (f.action === 'crouch') {
    pose.hipY = baseHipY + 34;
    pose.torsoLean = 0.38;
    pose.frontThigh = -1.08;
    pose.frontShin = 1.24;
    pose.backThigh = 0.62;
    pose.backShin = 0.56;
    pose.backUpperArm = -1.08;
    pose.backForearm = -1.62;
    pose.frontUpperArm = -0.58;
    pose.frontForearm = -1.78;
  } else if (f.action === 'block_stand' || f.action === 'block_crouch') {
    const low = f.action === 'block_crouch';
    pose.hipY = baseHipY + (low ? 32 : 5);
    pose.torsoLean = -0.05;
    pose.hipOffsetX = -4;
    pose.headTilt = 0.16;
    pose.backUpperArm = -1.36;
    pose.backForearm = -1.68;
    pose.frontUpperArm = -1.08;
    pose.frontForearm = -1.82;
    pose.guardShield = true;
    if (low) {
      pose.frontThigh = -1.05;
      pose.frontShin = 1.22;
      pose.backThigh = 0.66;
      pose.backShin = 0.48;
    }
  } else if (f.action === 'jump') {
    const rising = f.vy < 0;
    pose.hipY = baseHipY + (rising ? -4 : 6);
    pose.torsoLean = rising ? 0.2 : -0.08;
    pose.frontThigh = rising ? -0.92 : -0.52;
    pose.frontShin = rising ? 1.12 : 0.48;
    pose.backThigh = rising ? 0.24 : 0.48;
    pose.backShin = rising ? 0.52 : 0.12;
    pose.backUpperArm = rising ? -1.2 : -0.82;
    pose.frontUpperArm = rising ? -0.72 : -1.0;
  } else if (f.action === 'hitstun') {
    pose.hipY = baseHipY + 6;
    pose.hipOffsetX = -6;
    pose.torsoLean = -0.34;
    pose.headTilt = -0.44;
    pose.frontThigh = -0.34;
    pose.backThigh = 0.54;
    pose.backUpperArm = -0.42;
    pose.backForearm = -0.7;
    pose.frontUpperArm = -0.18;
    pose.frontForearm = -0.55;
  } else if (f.action === 'knockdown' || f.action === 'ko') {
    pose.bodyRot = -1.52;
    pose.hipY = -36;
    pose.torsoLean = -0.1;
    pose.frontThigh = -0.16;
    pose.frontShin = 0.22;
    pose.backThigh = 0.12;
    pose.backShin = 0.1;
    pose.frontUpperArm = -0.85;
    pose.frontForearm = -0.45;
    pose.backUpperArm = -1.2;
    pose.backForearm = -0.35;
  } else if (f.action === 'victory') {
    pose.torsoLean = -0.04;
    pose.hipY = baseHipY - 1 + Math.sin(t * 4) * 1.5;
    pose.backUpperArm = -2.2;
    pose.backForearm = -0.35;
    pose.frontUpperArm = -0.48;
    pose.frontForearm = -1.45;
    pose.auraAlpha = 0.28;
  } else if (f.activeAttack) {
    const atk = f.activeAttack;
    const total = atk.windup + atk.active + atk.recovery;
    const p = f.actionTimer;

    if (p < atk.windup) {
      const wp = p / Math.max(0.01, atk.windup);
      pose.torsoLean = -0.12 * wp;
      pose.torsoTwist = -0.45 * wp;
      pose.hipY = baseHipY + 5 * wp;
      pose.frontUpperArm = -0.16 * wp - 0.28;
      pose.frontForearm = -1.65;
      pose.backUpperArm = -1.06;
      if (atk.id === 'heavy' && f.id === 'kai') {
        pose.frontThigh = -1.45 * wp;
        pose.frontShin = 1.48 * wp;
      }
      if (atk.id === 'special') pose.auraAlpha = 0.7;
    } else if (p <= atk.windup + atk.active) {
      const ap = (p - atk.windup) / Math.max(0.01, atk.active);
      pose.smearProgress = ap;
      pose.torsoTwist = 0.72;

      if (atk.id === 'light') {
        pose.hipOffsetX = 6;
        pose.torsoLean = 0.28;
        pose.frontThigh = -0.58;
        pose.frontShin = 0.38;
        pose.backThigh = 0.56;
        pose.backUpperArm = -1.58;
        pose.backForearm = -0.06;
        pose.frontUpperArm = -0.38;
        pose.frontForearm = -1.82;
        pose.smear = 'jab';
      } else if (atk.id === 'heavy') {
        if (f.id === 'kai') {
          pose.hipOffsetX = 4;
          pose.torsoLean = -0.38;
          pose.frontThigh = -1.62;
          pose.frontShin = -0.06;
          pose.backThigh = 0.14;
          pose.backShin = 0.04;
          pose.frontUpperArm = 0.52;
          pose.frontForearm = -0.9;
          pose.backUpperArm = -0.95;
          pose.backForearm = -1.4;
          pose.smear = 'high_kick';
        } else {
          pose.hipOffsetX = 10;
          pose.torsoLean = 0.42;
          pose.frontThigh = -0.68;
          pose.frontShin = 0.42;
          pose.backThigh = 0.64;
          pose.frontUpperArm = -1.52;
          pose.frontForearm = -0.05;
          pose.backUpperArm = 0.32;
          pose.backForearm = -1.35;
          pose.smear = 'heavy_punch';
        }
      } else if (atk.id === 'special') {
        pose.auraAlpha = 0.9;
        if (f.id === 'vex') {
          pose.hipY = baseHipY + 12;
          pose.hipOffsetX = 8;
          pose.torsoLean = 0.34;
          pose.frontThigh = -0.78;
          pose.frontShin = 0.58;
          pose.backThigh = 0.68;
          pose.backUpperArm = -1.58;
          pose.backForearm = -0.04;
          pose.frontUpperArm = -1.52;
          pose.frontForearm = -0.04;
          pose.smear = 'special_wave';
        } else if (f.id === 'kai') {
          pose.hipY = baseHipY + 14;
          pose.hipOffsetX = 14;
          pose.torsoLean = 0.52;
          pose.frontThigh = -0.82;
          pose.backThigh = 0.78;
          pose.backUpperArm = -1.58 + Math.sin(ap * 28) * 0.28;
          pose.backForearm = -0.08;
          pose.frontUpperArm = -1.42 - Math.sin(ap * 28) * 0.28;
          pose.frontForearm = -0.12;
          pose.smear = 'special_rush';
        } else {
          pose.hipY = baseHipY + 26;
          pose.hipOffsetX = 12;
          pose.torsoLean = 0.66;
          pose.frontThigh = -0.86;
          pose.frontShin = 0.84;
          pose.backThigh = 0.62;
          pose.frontUpperArm = -0.58;
          pose.frontForearm = 0.05;
          pose.backUpperArm = -0.68;
          pose.backForearm = 0.08;
          pose.smear = 'quake';
        }
      }
    } else {
      const rp = (p - atk.windup - atk.active) / Math.max(0.01, total - atk.windup - atk.active);
      const decay = 1 - rp;
      pose.torsoLean = 0.28 * decay + 0.14 * rp;
      pose.backUpperArm = -1.45 * decay - 0.92 * rp;
      pose.backForearm = -0.2 * decay - 1.65 * rp;
      pose.frontUpperArm = -0.8 * decay - 0.32 * rp;
      pose.frontForearm = -0.5 * decay - 1.85 * rp;
      if (atk.id === 'special') pose.auraAlpha = 0.4 * decay;
    }
  }

  void spec;
  return pose;
}

/**
 * Draws an organic sculpted muscle/cloth limb segment with a continuous rounded
 * capsule silhouette and smooth directional linear gradient shading (no flat ball-joint circles).
 */
function drawLimb(
  ctx: CanvasRenderingContext2D,
  length: number,
  topW: number,
  botW: number,
  base: string,
  shade: string,
  highlight: string,
  rim: string,
  edge: string,
  flash: boolean,
  muscleBulge = 0.14
): void {
  const th = topW * 0.5;
  const bh = botW * 0.5;
  const midY = length * 0.38;
  const midLeft = Math.max(th, bh) * (1 + muscleBulge * 0.85);
  const midRight = Math.max(th, bh) * (1 + muscleBulge * 1.15);

  // Unified rounded capsule path (eliminates separate overlapping circles!)
  ctx.beginPath();
  ctx.arc(0, 0, th, Math.PI, 0, false);
  ctx.quadraticCurveTo(midRight, midY, bh, length);
  ctx.arc(0, length, bh, 0, Math.PI, false);
  ctx.quadraticCurveTo(-midLeft, midY, -th, 0);
  ctx.closePath();

  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    return;
  }

  // Smooth directional 3D volume gradient (cool rear shadow -> base -> warm lantern front light)
  const g = ctx.createLinearGradient(-midLeft, 0, midRight, 0);
  g.addColorStop(0, shade);
  g.addColorStop(0.36, base);
  g.addColorStop(0.76, base);
  g.addColorStop(1, highlight);
  ctx.fillStyle = g;
  ctx.fill();

  // Soft cool neon rim light along outer trailing edge only
  if (rim) {
    ctx.strokeStyle = rim;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-th + 0.6, 2);
    ctx.quadraticCurveTo(-midLeft + 0.6, midY, -bh + 0.6, length - 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Subtle tonal contour edge (low-contrast, never thick comic ink)
  ctx.strokeStyle = edge;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, th, Math.PI, 0, false);
  ctx.quadraticCurveTo(midRight, midY, bh, length);
  ctx.arc(0, length, bh, 0, Math.PI, false);
  ctx.quadraticCurveTo(-midLeft, midY, -th, 0);
  ctx.closePath();
  ctx.stroke();
}

function drawRealisticFoot(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  pal: Palette,
  isFront: boolean,
  flash: boolean
): void {
  if (id === 'kai') {
    // Bare Muay Thai foot grounded flat with sculpted arch and ankle wrap
    ctx.fillStyle = flash ? '#ffffff' : isFront ? pal.skinBase : pal.skinMid;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(4, -2);
    ctx.quadraticCurveTo(10, 1, 15.5, 4.5);
    ctx.quadraticCurveTo(16.5, 7, 13.5, 7.5);
    ctx.lineTo(-5.5, 7.5);
    ctx.quadraticCurveTo(-7.5, 5, -6, -2);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      // Sole contact shadow & subtle toe crease
      ctx.fillStyle = pal.skinShadow;
      ctx.fillRect(-5.5, 6, 19, 1.5);
      // Ankle tape wrap
      ctx.fillStyle = pal.wrapBase;
      ctx.fillRect(-5.5, -5.5, 10.5, 5.5);
      ctx.fillStyle = pal.wrapShade;
      ctx.fillRect(-5.5, -5.5, 3, 5.5);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(-5.5, -2.5, 10.5, 1.5);
    }
    return;
  }

  // Sculpted martial arts shoe (VEX) or heavy armored combat boot (TITAN)
  const bootLen = id === 'titan' ? 19.5 : 16;
  const bootH = id === 'titan' ? 9.5 : 8;
  const bodyColor = id === 'titan' ? (isFront ? '#23252a' : '#17191d') : isFront ? '#1d1e22' : '#131418';

  ctx.fillStyle = flash ? '#ffffff' : bodyColor;
  ctx.beginPath();
  ctx.moveTo(-6.5, -4);
  ctx.lineTo(5.5, -4);
  ctx.quadraticCurveTo(10, 0, bootLen - 1.5, bootH - 4.5);
  ctx.quadraticCurveTo(bootLen + 1, bootH - 2, bootLen - 1, bootH);
  ctx.lineTo(-7, bootH);
  ctx.quadraticCurveTo(-8.5, bootH - 4, -6.5, -4);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    // Rugged lug sole
    ctx.fillStyle = id === 'titan' ? '#3d3933' : '#35353a';
    ctx.fillRect(-7.5, bootH - 2.2, bootLen + 7, 2.2);
    // Warm top-ridge highlight
    ctx.fillStyle = id === 'titan' ? pal.accent : '#52525b';
    ctx.globalAlpha = id === 'titan' ? 0.72 : 0.45;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(bootLen - 2.5, bootH - 4);
    ctx.lineTo(bootLen - 6, bootH - 4);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // TITAN boot ankle buckle strap
    if (id === 'titan') {
      ctx.fillStyle = '#111214';
      ctx.fillRect(-6.5, -2.5, 11.5, 2.2);
      ctx.fillStyle = pal.accentBright;
      ctx.fillRect(1, -2.5, 3, 2.2);
    }
  }
}

function drawRealisticHead(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  pal: Palette,
  flash: boolean
): void {
  const headScale = id === 'titan' ? 1.06 : 1;
  ctx.save();
  ctx.scale(headScale, headScale);

  // Muscular compact neck & trapezius slope anchored solidly into shoulders
  ctx.fillStyle = flash ? '#ffffff' : pal.skinMid;
  ctx.beginPath();
  ctx.moveTo(-9.5, 7);
  ctx.quadraticCurveTo(-6.5, 0, -6, -6);
  ctx.lineTo(5.5, -6);
  ctx.quadraticCurveTo(6.5, 0, 8.5, 7);
  ctx.closePath();
  ctx.fill();
  if (!flash) {
    ctx.fillStyle = pal.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-9.5, 7);
    ctx.quadraticCurveTo(-6.5, 0, -6, -6);
    ctx.lineTo(-0.5, -6);
    ctx.lineTo(-2, 7);
    ctx.closePath();
    ctx.fill();
    // Sternocleidomastoid muscle tendon hint
    ctx.strokeStyle = 'rgba(68, 34, 20, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(2, 4);
    ctx.stroke();
  }

  // Sculpted organic head profile (~16px wide x 20px tall -> realistic ~1:7.8 ratio)
  ctx.beginPath();
  ctx.moveTo(-6.5, -5.5); // nape
  ctx.quadraticCurveTo(-9, -12, -8, -19.5); // back skull
  ctx.quadraticCurveTo(-5.5, -26.5, 1.5, -26.5); // crown
  ctx.quadraticCurveTo(7.5, -26, 8, -19); // forehead
  ctx.lineTo(8.3, -17.5); // brow ridge
  ctx.lineTo(10, -14.8); // nose bridge/tip
  ctx.lineTo(8.1, -13.6); // under nose
  ctx.lineTo(8.6, -12.3); // upper lip
  ctx.lineTo(8.0, -11.3); // mouth line
  ctx.lineTo(8.4, -9.3); // chin
  ctx.quadraticCurveTo(6.8, -5.5, 2.5, -5); // jaw
  ctx.quadraticCurveTo(-2.5, -4.5, -6.5, -5.5); // under jaw
  ctx.closePath();

  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    return;
  }

  // Directional face shading gradient
  const fg = ctx.createLinearGradient(-9, -16, 10, -16);
  fg.addColorStop(0, pal.skinShadow);
  fg.addColorStop(0.45, pal.skinBase);
  fg.addColorStop(0.85, pal.skinBase);
  fg.addColorStop(1, pal.skinHighlight);
  ctx.fillStyle = fg;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Jawline shadow under cheekbone
  ctx.fillStyle = pal.skinShadow;
  ctx.globalAlpha = 0.48;
  ctx.beginPath();
  ctx.moveTo(-8, -13);
  ctx.quadraticCurveTo(0, -11, 6, -10.5);
  ctx.lineTo(4, -4);
  ctx.lineTo(-9, -4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Deep realistic shadowed brow & eye socket (no cartoon white circles!)
  ctx.fillStyle = 'rgba(22, 11, 8, 0.78)';
  ctx.beginPath();
  ctx.moveTo(1.5, -18.8);
  ctx.lineTo(8.6, -18);
  ctx.lineTo(7.4, -15.8);
  ctx.lineTo(1.8, -16.6);
  ctx.closePath();
  ctx.fill();

  // Sharp focused eye glint inside shadow socket
  ctx.fillStyle = id === 'titan' ? '#fcd34d' : id === 'kai' ? '#bae6fd' : '#fecaca';
  ctx.globalAlpha = 0.85;
  ctx.fillRect(5.1, -17.3, 2, 0.9);
  ctx.globalAlpha = 1;

  // Subtle sculpted ear
  ctx.fillStyle = pal.skinShadow;
  ctx.beginPath();
  ctx.ellipse(-2.8, -15.5, 1.8, 2.8, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Determined mouth line
  ctx.strokeStyle = 'rgba(55, 25, 18, 0.72)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(5.2, -11.5);
  ctx.lineTo(8.2, -11.6);
  ctx.stroke();

  // Warm lantern cheekbone & nose highlight
  ctx.fillStyle = pal.skinHighlight;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.ellipse(5.8, -14.8, 1.8, 0.8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // TITAN heavy jawline stubble
  if (id === 'titan') {
    ctx.fillStyle = 'rgba(18, 14, 12, 0.42)';
    ctx.beginPath();
    ctx.moveTo(-1, -12.5);
    ctx.lineTo(9, -11.5);
    ctx.lineTo(7, -4.5);
    ctx.lineTo(-2, -4.5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Distinct hair / headgear silhouettes
  if (id === 'kai') {
    // Dark cropped textured MMA hair + fitted dark-cyan athletic headband
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-9, -16.5);
    ctx.quadraticCurveTo(-9.5, -26, -2.5, -28.5);
    ctx.quadraticCurveTo(5, -29.2, 9, -23.5);
    ctx.lineTo(8.2, -19.5);
    ctx.lineTo(-1.5, -19.8);
    ctx.quadraticCurveTo(-5, -17.5, -9, -16.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.hairHi;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(-3, -27.2);
    ctx.quadraticCurveTo(2.5, -27.8, 6.2, -24.2);
    ctx.lineTo(4.2, -23.8);
    ctx.lineTo(-2.5, -25.4);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Fitted cyan headband wrapped snugly around brow
    ctx.fillStyle = pal.accentDark;
    ctx.fillRect(-8.6, -21.6, 17, 2.8);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-5, -21.5, 13.4, 2.4);
    ctx.fillStyle = pal.accentBright;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(2, -21.4, 6.2, 1.0);
    ctx.globalAlpha = 1;
  } else if (id === 'vex') {
    // Swept dark karate fighter hair with fierce bangs & crimson hachimaki band
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-10.5, -15);
    ctx.quadraticCurveTo(-11.5, -25, -4, -29);
    ctx.quadraticCurveTo(5.5, -29.8, 10, -22.5);
    ctx.lineTo(7.8, -19);
    ctx.lineTo(2, -21.2);
    ctx.lineTo(-3.5, -18.5);
    ctx.lineTo(-7, -15.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.hairHi;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-4, -27.2, 8.5, 1.8);
    ctx.globalAlpha = 1;

    ctx.fillStyle = pal.accentDark;
    ctx.fillRect(-8.8, -22, 16.8, 2.5);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-4.5, -21.9, 12.5, 2.2);
  } else {
    // TITAN: rugged shaved-side heavyweight fighter + brushed steel/gold brow guard
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-9, -17);
    ctx.quadraticCurveTo(-8.5, -25.8, -1, -27.8);
    ctx.quadraticCurveTo(6, -27.6, 8.4, -22.5);
    ctx.lineTo(7.5, -19.5);
    ctx.lineTo(-2.5, -20.2);
    ctx.closePath();
    ctx.fill();

    // Rugged scarred brow plate / tactical strap
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-8.2, -23.2, 16.8, 3.4);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0.5, -22.6, 7.6, 2.0);
    ctx.fillStyle = pal.accentBright;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(2, -22.6, 5.5, 0.9);
    ctx.globalAlpha = 1;
  }

  // Subtle cool rim light along back edge of cranium
  ctx.strokeStyle = pal.rim;
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-8, -11);
  ctx.quadraticCurveTo(-9.2, -20, -4.5, -26.5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawRealisticTorso(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  pal: Palette,
  flash: boolean
): void {
  const isTitan = id === 'titan';
  const topW = isTitan ? 25 : id === 'vex' ? 20.5 : 18.5;
  const waistW = isTitan ? 16 : id === 'vex' ? 13 : 11.8;
  const h = isTitan ? 54 : id === 'vex' ? 50 : 48;

  // Sculpted V-taper shoulder-to-waist anatomical torso silhouette
  ctx.beginPath();
  ctx.moveTo(-topW, -h + 5);
  ctx.quadraticCurveTo(-topW * 1.02, -h - 2, -topW * 0.56, -h - 3);
  ctx.quadraticCurveTo(-11, -h - 4.5, -7, -h - 6.5);
  ctx.lineTo(7, -h - 6.5);
  ctx.quadraticCurveTo(11, -h - 4.5, topW * 0.58, -h - 3);
  ctx.quadraticCurveTo(topW * 1.04, -h - 2, topW * 1.02, -h + 5);
  ctx.quadraticCurveTo(topW * 0.92, -h * 0.45, waistW, 2);
  ctx.lineTo(-waistW, 2);
  ctx.quadraticCurveTo(-topW * 0.9, -h * 0.45, -topW, -h + 5);
  ctx.closePath();

  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return;
  }

  if (id === 'kai') {
    // Lean bare-chested MMA/Muay Thai torso with sculpted pecs & diagonal athletic tape
    const tg = ctx.createLinearGradient(-topW, -h * 0.5, topW, -h * 0.5);
    tg.addColorStop(0, pal.skinShadow);
    tg.addColorStop(0.38, pal.skinMid);
    tg.addColorStop(0.7, pal.skinBase);
    tg.addColorStop(1, pal.skinHighlight);
    ctx.fillStyle = tg;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Sculpted pectoral / sternum / oblique definition
    ctx.fillStyle = pal.skinHighlight;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(7.5, -h + 15, 9.5, 6.2, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(72, 34, 18, 0.46)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    // Lower pec contour
    ctx.moveTo(-4, -h + 19.5);
    ctx.quadraticCurveTo(4.5, -h + 21.5, 14, -h + 18);
    // Subtle center ab seam
    ctx.moveTo(4.5, -h + 21);
    ctx.lineTo(3.2, -5);
    // Horizontal abs
    ctx.moveTo(-1.5, -21);
    ctx.lineTo(8.5, -21.5);
    ctx.moveTo(-1.5, -13);
    ctx.lineTo(8, -13.5);
    ctx.stroke();

    // Diagonal shoulder athletic tape / kinesio strap (cleanly framed, subtle)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-11, -h - 3);
    ctx.lineTo(-5.5, -h - 3);
    ctx.lineTo(13, -h + 17);
    ctx.lineTo(8.5, -h + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(-9.5, -h - 3);
    ctx.lineTo(-7.2, -h - 3);
    ctx.lineTo(11.2, -h + 18);
    ctx.lineTo(9.4, -h + 19.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  } else if (id === 'vex') {
    // Weathered sleeveless crimson karate gi jacket with realistic V-lapels & fabric folds
    const tg = ctx.createLinearGradient(-topW, -h * 0.5, topW, -h * 0.5);
    tg.addColorStop(0, pal.clothShade);
    tg.addColorStop(0.42, pal.clothBase);
    tg.addColorStop(0.84, pal.clothBase);
    tg.addColorStop(1, pal.clothLight);
    ctx.fillStyle = tg;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Exposed muscular chest inside open gi V-collar
    const cg = ctx.createLinearGradient(-1, -h + 8, 12, -h + 8);
    cg.addColorStop(0, pal.skinShadow);
    cg.addColorStop(0.55, pal.skinBase);
    cg.addColorStop(1, pal.skinHighlight);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-2, -h - 4);
    ctx.lineTo(11.5, -h - 4);
    ctx.lineTo(6.5, -h + 28);
    ctx.lineTo(2.5, -h + 26);
    ctx.closePath();
    ctx.fill();

    // Heavy overlapping crimson gi lapels with dark fold seams
    ctx.fillStyle = pal.clothBase;
    ctx.beginPath();
    ctx.moveTo(-4, -h - 4);
    ctx.lineTo(0, -h - 4);
    ctx.lineTo(9, -2);
    ctx.lineTo(4.5, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.clothLight;
    ctx.beginPath();
    ctx.moveTo(10, -h - 4);
    ctx.lineTo(14.5, -h - 4);
    ctx.lineTo(4.5, -2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2d0505';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-0.5, -h - 3);
    ctx.lineTo(8.5, -2);
    ctx.moveTo(10.5, -h - 3);
    ctx.lineTo(1, -2);
    ctx.stroke();

    // Weathered cloth fold creases
    ctx.strokeStyle = 'rgba(255, 190, 190, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12, -h + 10);
    ctx.quadraticCurveTo(-8, -h + 24, -4, -10);
    ctx.moveTo(14, -h + 12);
    ctx.quadraticCurveTo(13, -h + 26, 9, -12);
    ctx.stroke();

    ctx.restore();
  } else {
    // TITAN: Massive muscular upper torso with matte-charcoal tactical harness & brushed-gold chest armor
    const tg = ctx.createLinearGradient(-topW, -h * 0.5, topW, -h * 0.5);
    tg.addColorStop(0, pal.skinShadow);
    tg.addColorStop(0.4, pal.skinMid);
    tg.addColorStop(0.75, pal.skinBase);
    tg.addColorStop(1, pal.skinHighlight);
    ctx.fillStyle = tg;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Matte-charcoal armored vest harness
    const vg = ctx.createLinearGradient(-topW, -h * 0.5, topW, -h * 0.5);
    vg.addColorStop(0, '#111216');
    vg.addColorStop(0.45, pal.clothBase);
    vg.addColorStop(1, '#3f3f46');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.moveTo(-topW + 1, -h + 6);
    ctx.lineTo(-10, -h - 2);
    ctx.lineTo(12, -h - 2);
    ctx.lineTo(topW - 1, -h + 6);
    ctx.lineTo(waistW + 2, -10);
    ctx.lineTo(-waistW - 2, -10);
    ctx.closePath();
    ctx.fill();

    // Brushed-gold beveled chest armor plates (split left/right pectoral armor)
    ctx.fillStyle = pal.accentDark;
    ctx.fillRect(-10, -h + 10, 29, 20);
    const ag = ctx.createLinearGradient(-8, -h + 10, 18, -h + 28);
    ag.addColorStop(0, pal.accentDark);
    ag.addColorStop(0.4, pal.accent);
    ag.addColorStop(0.85, pal.accentBright);
    ag.addColorStop(1, pal.accent);
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.moveTo(-8, -h + 11.5);
    ctx.lineTo(17.5, -h + 11.5);
    ctx.lineTo(15.5, -h + 27);
    ctx.lineTo(-6, -h + 27);
    ctx.closePath();
    ctx.fill();

    // Center armor seam & rivets
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -h + 11.5);
    ctx.lineTo(6, -h + 27);
    ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-5, -h + 22.5, 2.2, 2.2);
    ctx.fillRect(12.5, -h + 22.5, 2.2, 2.2);

    // Subtle metallic battle scratch highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-1, -h + 15);
    ctx.lineTo(10, -h + 21);
    ctx.stroke();

    ctx.restore();
  }

  // Rim light along rear torso silhouette edge only
  ctx.strokeStyle = pal.rim;
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-topW + 1, -h + 5);
  ctx.quadraticCurveTo(-topW * 0.9, -h * 0.5, -waistW + 1, -2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Low-contrast organic contour
  ctx.strokeStyle = pal.edge;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-topW, -h + 5);
  ctx.quadraticCurveTo(-topW * 1.02, -h - 2, -topW * 0.56, -h - 3);
  ctx.quadraticCurveTo(-11, -h - 4.5, -7, -h - 6.5);
  ctx.lineTo(7, -h - 6.5);
  ctx.quadraticCurveTo(11, -h - 4.5, topW * 0.58, -h - 3);
  ctx.quadraticCurveTo(topW * 1.04, -h - 2, topW * 1.02, -h + 5);
  ctx.quadraticCurveTo(topW * 0.92, -h * 0.45, waistW, 2);
  ctx.lineTo(-waistW, 2);
  ctx.quadraticCurveTo(-topW * 0.9, -h * 0.45, -topW, -h + 5);
  ctx.closePath();
  ctx.stroke();
}

/**
 * Draws the waist belt / obi / gi skirt flaps OVER the pelvis & thigh origins
 * so legs emerge naturally from underneath the clothing with zero overlapping hip circles.
 */
function drawWaistOverlay(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  pal: Palette,
  hipX: number,
  hipY: number,
  torsoLean: number,
  flash: boolean
): void {
  const isTitan = id === 'titan';
  const w = isTitan ? 18.5 : id === 'vex' ? 15.5 : 14;

  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(torsoLean * 0.45);

  if (id === 'kai') {
    // Fitted MMA fight shorts waistband with cyan trim
    ctx.fillStyle = flash ? '#ffffff' : pal.pantsShade;
    ctx.fillRect(-w, -5, w * 2, 13);
    if (!flash) {
      ctx.fillStyle = pal.accentDark;
      ctx.fillRect(-w, -6, w * 2, 5.5);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(-w * 0.3, -5.8, w * 1.3, 4.8);
      ctx.fillStyle = pal.accentBright;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(0, -5.2, w * 0.95, 1.4);
      ctx.globalAlpha = 1;
    }
  } else if (id === 'vex') {
    // Crimson gi lower skirt flaps draping over upper thighs + black frayed obi belt
    ctx.fillStyle = flash ? '#ffffff' : pal.clothBase;
    ctx.beginPath();
    ctx.moveTo(-w - 1, -2);
    ctx.lineTo(w + 1, -2);
    ctx.lineTo(w + 3.5, 18);
    ctx.lineTo(2, 16);
    ctx.lineTo(-w - 3, 18);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = pal.clothShade;
      ctx.beginPath();
      ctx.moveTo(-w - 1, -2);
      ctx.lineTo(-2, -2);
      ctx.lineTo(-4, 17);
      ctx.lineTo(-w - 3, 18);
      ctx.closePath();
      ctx.fill();
      // Center flap parting line
      ctx.strokeStyle = '#2d0606';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4, 2);
      ctx.lineTo(5, 17);
      ctx.stroke();
      // Thick tied black obi belt
      ctx.fillStyle = '#0d0e12';
      ctx.fillRect(-w - 1.5, -7.5, (w + 1.5) * 2, 8.5);
      ctx.fillStyle = '#2a2c34';
      ctx.fillRect(-w * 0.2, -6.5, w * 1.15, 2);
      // Knot on front hip
      ctx.fillStyle = '#18181f';
      ctx.fillRect(2, -7, 7, 8);
    }
  } else {
    // TITAN: Heavy tactical belt with brass buckle & thigh armor guard plate
    ctx.fillStyle = flash ? '#ffffff' : '#18181b';
    ctx.fillRect(-w - 1, -6.5, (w + 1) * 2, 10.5);
    if (!flash) {
      ctx.fillStyle = '#2f2f35';
      ctx.fillRect(-w, -5.5, w * 2, 2);
      // Heavy brushed-gold buckle
      ctx.fillStyle = pal.accentDark;
      ctx.fillRect(-1, -6, 11.5, 9.5);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(0.5, -4.5, 8.5, 6.5);
      ctx.fillStyle = pal.accentBright;
      ctx.fillRect(1.5, -4, 6.5, 1.5);
      // Side utility hip pouch
      ctx.fillStyle = '#242528';
      ctx.fillRect(-w - 2, -2, 8.5, 11);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(-w, 1, 5, 1.8);
    }
  }

  ctx.restore();
}

function drawTapedFist(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  pal: Palette,
  flash: boolean,
  scale = 1
): void {
  const s = (id === 'titan' ? 1.24 : 1) * scale;
  ctx.fillStyle = flash
    ? '#ffffff'
    : id === 'titan'
      ? '#27272a'
      : pal.wrapBase;
  ctx.beginPath();
  ctx.moveTo(-4.8 * s, 0);
  ctx.lineTo(5.2 * s, 0);
  ctx.quadraticCurveTo(6.6 * s, 4 * s, 6.0 * s, 8.2 * s);
  ctx.quadraticCurveTo(4.0 * s, 11 * s, 0, 10.6 * s);
  ctx.quadraticCurveTo(-5.2 * s, 10.5 * s, -5.4 * s, 6 * s);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    // Shaded side
    ctx.fillStyle = id === 'titan' ? '#141417' : pal.wrapShade;
    ctx.fillRect(-5 * s, 0.5 * s, 2.8 * s, 9.5 * s);
    // Accent tape strap over knuckles
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-5 * s, 4.8 * s, 10.8 * s, 2.2 * s);
    // Highlight ridge across knuckles
    ctx.fillStyle = id === 'titan' ? pal.accentBright : pal.wrapLight;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(1 * s, 1.2 * s, 4 * s, 2.2 * s);
    ctx.globalAlpha = 1;
  }
}

function drawMotionSmear(
  ctx: CanvasRenderingContext2D,
  kind: PoseParams['smear'],
  progress: number,
  pal: Palette
): void {
  if (kind === 'none' || kind === 'quake') return;
  const alpha = Math.max(0.18, Math.sin(Math.min(1, progress) * Math.PI) * 0.72);
  ctx.save();
  ctx.globalAlpha = alpha;

  if (kind === 'jab' || kind === 'heavy_punch' || kind === 'special_rush') {
    const len = kind === 'special_rush' ? 88 : kind === 'heavy_punch' ? 76 : 54;
    const thick = kind === 'special_rush' ? 24 : kind === 'heavy_punch' ? 18 : 10;
    const y = -124;
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(14, y - thick * 0.5);
    ctx.lineTo(14 + len, y);
    ctx.lineTo(14, y + thick * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(32, y - thick * 0.2);
    ctx.lineTo(22 + len, y);
    ctx.lineTo(32, y + thick * 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'high_kick') {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(8, -98, 72, -1.15, 0.35);
    ctx.stroke();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(10, -98, 76, -1.0, 0.25);
    ctx.stroke();
  } else if (kind === 'special_wave') {
    ctx.strokeStyle = pal.accentBright;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(38, -116, 36 + progress * 22, -0.9, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFighterSprite(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  options?: { isReflection?: boolean; alpha?: number; overrideX?: number; overrideY?: number; scale?: number }
): void {
  const sheet = getLoadedSpriteSheet(f.id);
  if (sheet) {
    drawSpriteSheetFighter(ctx, sheet, f, options);
    return;
  }
  if (EXTRA_APPEARANCES[f.id]) {
    drawCustomFighterSprite(ctx, f, options);
    return;
  }
  const spec = FIGHTER_SPECS[f.id];
  const pal = PALETTES[f.id];
  const pose = computePose(f);
  const flash = f.hitFlashTimer > 0 && !options?.isReflection;
  const x = options?.overrideX ?? f.x;
  const y = options?.overrideY ?? f.y;
  const baseScale = (options?.scale ?? 1) * (f.id === 'titan' ? 1.07 : f.id === 'vex' ? 1.03 : 1.0);

  // Dynamic cloth sash / obi belt tails trailing behind fighter in world space
  if (
    !options?.isReflection &&
    !options?.overrideX &&
    (f.id === 'kai' || f.id === 'vex') &&
    f.scarfTrail.length > 1
  ) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = flash ? '#ffffff' : f.id === 'kai' ? '#0e7490' : '#18181b';
    ctx.lineWidth = f.id === 'kai' ? 4 : 4.5;
    ctx.beginPath();
    ctx.moveTo(f.scarfTrail[0].x, f.scarfTrail[0].y);
    for (let i = 1; i < f.scarfTrail.length; i++) {
      ctx.lineTo(f.scarfTrail[i].x, f.scarfTrail[i].y);
    }
    ctx.stroke();

    if (!flash) {
      ctx.strokeStyle = f.id === 'kai' ? '#67e8f9' : '#7f1d1d';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Motion-blur ghost streaks during KAI Azure Rush
  if (
    !options?.isReflection &&
    !options?.overrideX &&
    f.id === 'kai' &&
    f.activeAttack?.id === 'special' &&
    f.actionTimer >= f.activeAttack.windup &&
    f.actionTimer <= f.activeAttack.windup + f.activeAttack.active
  ) {
    for (let g = 1; g <= 2; g++) {
      ctx.save();
      ctx.translate(x - f.facing * g * 32, y);
      ctx.scale(f.facing * baseScale * f.squashX, baseScale * f.squashY);
      ctx.globalAlpha = 0.22 / g;
      ctx.fillStyle = pal.accentBright;
      ctx.beginPath();
      ctx.moveTo(-16, -158);
      ctx.lineTo(22, -138);
      ctx.lineTo(14, -4);
      ctx.lineTo(-22, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(x, y);
  if (options?.isReflection) {
    ctx.scale(f.facing * baseScale * f.squashX, -baseScale * 0.54 * f.squashY);
    ctx.globalAlpha = options.alpha ?? 0.22;
  } else {
    ctx.scale(f.facing * baseScale * f.squashX, baseScale * f.squashY);
    if (options?.alpha !== undefined) ctx.globalAlpha = options.alpha;
  }

  // Subtle energy aura when meter ready or special executes
  if (!options?.isReflection && pose.auraAlpha > 0.05) {
    ctx.save();
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = pose.auraAlpha * 0.14;
    ctx.beginPath();
    ctx.ellipse(0, -88, 44, 86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Whole-body KO / knockdown sprawl rotation
  if (pose.bodyRot !== 0) {
    ctx.translate(0, -14);
    ctx.rotate(pose.bodyRot);
    ctx.translate(0, 14);
  }

  const hipX = pose.hipOffsetX;
  const hipY = pose.hipY;
  const thighLen = f.id === 'titan' ? 46 : 43;
  const shinLen = f.id === 'titan' ? 45 : 41;
  const thighW = f.id === 'titan' ? 22 : 17;
  const calfW = f.id === 'titan' ? 16.5 : 12.5;
  const upperArmLen = f.id === 'titan' ? 33 : 29;
  const foreArmLen = f.id === 'titan' ? 29 : 26;
  const armW = f.id === 'titan' ? 16 : 11.5;
  const torsoH = f.id === 'titan' ? 54 : f.id === 'vex' ? 50 : 48;
  const isBareShin = f.id === 'kai';

  // --- 1. Back Leg ---
  ctx.save();
  ctx.translate(hipX - 6, hipY + 3);
  ctx.rotate(pose.backThigh);
  drawLimb(
    ctx,
    thighLen,
    thighW,
    thighW * 0.74,
    pal.pantsShade,
    '#090b10',
    pal.pantsBase,
    pal.rim,
    pal.edge,
    flash,
    0.16
  );
  ctx.translate(0, thighLen - 2);
  ctx.rotate(pose.backShin);
  drawLimb(
    ctx,
    shinLen,
    calfW,
    calfW * 0.64,
    isBareShin ? pal.skinMid : pal.pantsShade,
    isBareShin ? pal.skinShadow : '#090b10',
    isBareShin ? pal.skinBase : pal.pantsLight,
    pal.rim,
    pal.edge,
    flash,
    0.16
  );
  // Subtle Muay Thai shin wrap on back leg
  if (isBareShin && !flash) {
    ctx.fillStyle = pal.wrapShade;
    ctx.fillRect(-calfW * 0.44, 10, calfW * 0.88, shinLen - 16);
    ctx.fillStyle = pal.accentDark;
    ctx.fillRect(-calfW * 0.42, 16, calfW * 0.84, 2);
    ctx.fillRect(-calfW * 0.36, 26, calfW * 0.72, 2);
  }
  ctx.translate(0, shinLen - 1);
  ctx.rotate(-(pose.backThigh + pose.backShin) * 0.86);
  drawRealisticFoot(ctx, f.id, pal, false, flash);
  ctx.restore();

  // --- 2. Back Arm (Lead hand guarding chin or extending jab) ---
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);
  ctx.translate(10, -torsoH + 9);
  ctx.rotate(pose.backUpperArm);
  drawLimb(
    ctx,
    upperArmLen,
    armW,
    armW * 0.82,
    pal.skinMid,
    pal.skinShadow,
    pal.skinHighlight,
    pal.rim,
    pal.edge,
    flash,
    0.18
  );
  ctx.translate(0, upperArmLen - 2);
  ctx.rotate(pose.backForearm);
  drawLimb(
    ctx,
    foreArmLen,
    armW * 0.88,
    armW * 0.64,
    pal.skinMid,
    pal.skinShadow,
    pal.skinHighlight,
    pal.rim,
    pal.edge,
    flash,
    0.18
  );
  // Forearm cotton hand wraps on KAI / wrist wraps on VEX & TITAN
  if (!flash) {
    const wrapStart = f.id === 'kai' ? foreArmLen * 0.34 : foreArmLen - 10;
    const wrapH = foreArmLen - wrapStart;
    ctx.fillStyle = pal.wrapBase;
    ctx.fillRect(-armW * 0.38, wrapStart, armW * 0.76, wrapH);
    ctx.fillStyle = pal.wrapShade;
    ctx.fillRect(-armW * 0.38, wrapStart, armW * 0.24, wrapH);
    if (f.id === 'kai') {
      ctx.fillStyle = pal.accentDark;
      ctx.fillRect(-armW * 0.38, wrapStart + 4, armW * 0.76, 1.8);
    }
  }
  ctx.translate(0, foreArmLen - 1);
  drawTapedFist(ctx, f.id, pal, flash, 0.94);
  ctx.restore();

  // --- 3. Front Leg ---
  ctx.save();
  ctx.translate(hipX + 5, hipY + 3);
  ctx.rotate(pose.frontThigh);
  drawLimb(
    ctx,
    thighLen,
    thighW * 1.04,
    thighW * 0.76,
    pal.pantsBase,
    pal.pantsShade,
    pal.pantsLight,
    '',
    pal.edge,
    flash,
    0.18
  );
  // Tactical armored kneepad for TITAN
  if (f.id === 'titan' && !flash) {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(-thighW * 0.44, thighLen - 11, thighW * 0.88, 12, 3);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-thighW * 0.32, thighLen - 8, thighW * 0.64, 3);
    ctx.fillStyle = pal.accentBright;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(-thighW * 0.28, thighLen - 8, thighW * 0.45, 1.2);
    ctx.globalAlpha = 1;
  }
  ctx.translate(0, thighLen - 2);
  ctx.rotate(pose.frontShin);
  drawLimb(
    ctx,
    shinLen,
    calfW * 1.02,
    calfW * 0.64,
    isBareShin ? pal.skinBase : pal.pantsBase,
    isBareShin ? pal.skinShadow : pal.pantsShade,
    isBareShin ? pal.skinHighlight : pal.pantsLight,
    '',
    pal.edge,
    flash,
    0.18
  );
  // KAI realistic Muay Thai shin wrap over bare athletic calf
  if (isBareShin && !flash) {
    const wg = ctx.createLinearGradient(-calfW * 0.48, 0, calfW * 0.48, 0);
    wg.addColorStop(0, pal.wrapShade);
    wg.addColorStop(0.5, pal.wrapBase);
    wg.addColorStop(1, pal.wrapLight);
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-calfW * 0.46, 9);
    ctx.lineTo(calfW * 0.46, 9);
    ctx.lineTo(calfW * 0.34, shinLen - 5);
    ctx.lineTo(-calfW * 0.34, shinLen - 5);
    ctx.closePath();
    ctx.fill();

    // Cyan athletic tape bands & fabric wrap creases
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-calfW * 0.44, 13, calfW * 0.88, 2.2);
    ctx.fillRect(-calfW * 0.4, 24, calfW * 0.8, 2.0);
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.38)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-calfW * 0.42, 19);
    ctx.lineTo(calfW * 0.42, 17);
    ctx.moveTo(-calfW * 0.38, 30);
    ctx.lineTo(calfW * 0.38, 28);
    ctx.stroke();
  }
  ctx.translate(0, shinLen - 1);
  ctx.rotate(-(pose.frontThigh + pose.frontShin) * 0.86);
  drawRealisticFoot(ctx, f.id, pal, true, flash);
  ctx.restore();

  // --- 4. Pelvis / Shorts bridge ---
  ctx.fillStyle = flash ? '#ffffff' : pal.pantsShade;
  ctx.beginPath();
  ctx.moveTo(hipX - (f.id === 'titan' ? 15 : 12), hipY - 2);
  ctx.lineTo(hipX + (f.id === 'titan' ? 15 : 12), hipY - 2);
  ctx.lineTo(hipX + (f.id === 'titan' ? 16 : 13), hipY + 11);
  ctx.lineTo(hipX - (f.id === 'titan' ? 16 : 13), hipY + 11);
  ctx.closePath();
  ctx.fill();

  // --- 5. Torso & Head ---
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);
  drawRealisticTorso(ctx, f.id, pal, flash);

  ctx.save();
  ctx.translate(2, -torsoH - 3);
  ctx.rotate(pose.headTilt);
  drawRealisticHead(ctx, f.id, pal, flash);
  ctx.restore();
  ctx.restore();

  // --- 6. Waist Overlay (obi belt / gi skirt / fight shorts waistband / TITAN belt) ---
  drawWaistOverlay(ctx, f.id, pal, hipX, hipY, pose.torsoLean, flash);

  // --- 7. Front Arm (Rear power arm coiled near ribs with realistic shoulder cap) ---
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);
  ctx.translate(-9, -torsoH + 9);

  ctx.rotate(pose.frontUpperArm);
  drawLimb(
    ctx,
    upperArmLen,
    armW * 1.06,
    armW * 0.82,
    pal.skinBase,
    pal.skinShadow,
    pal.skinHighlight,
    '',
    pal.edge,
    flash,
    0.22
  );
  // Subtle battle scar on TITAN's muscular bicep
  if (f.id === 'titan' && !flash) {
    ctx.strokeStyle = 'rgba(240, 198, 174, 0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2, 11);
    ctx.lineTo(5, 17.5);
    ctx.stroke();
  }
  ctx.translate(0, upperArmLen - 2);
  ctx.rotate(pose.frontForearm);
  drawLimb(
    ctx,
    foreArmLen,
    armW * 0.92,
    armW * 0.66,
    pal.skinBase,
    pal.skinShadow,
    pal.skinHighlight,
    '',
    pal.edge,
    flash,
    0.22
  );
  // Authentic partial forearm cotton wraps on KAI / wrist tape on VEX & TITAN
  if (!flash) {
    const wrapStart = f.id === 'kai' ? foreArmLen * 0.3 : foreArmLen - 10.5;
    const wrapH = foreArmLen - wrapStart;
    const wg = ctx.createLinearGradient(-armW * 0.44, 0, armW * 0.44, 0);
    wg.addColorStop(0, pal.wrapShade);
    wg.addColorStop(0.55, pal.wrapBase);
    wg.addColorStop(1, pal.wrapLight);
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-armW * 0.42, wrapStart);
    ctx.lineTo(armW * 0.42, wrapStart);
    ctx.lineTo(armW * 0.33, foreArmLen);
    ctx.lineTo(-armW * 0.33, foreArmLen);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(71, 85, 105, 0.38)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-armW * 0.39, wrapStart + 4.5);
    ctx.lineTo(armW * 0.39, wrapStart + 3);
    if (f.id === 'kai') {
      ctx.moveTo(-armW * 0.36, wrapStart + 10);
      ctx.lineTo(armW * 0.36, wrapStart + 8.5);
    }
    ctx.stroke();

    if (f.id === 'kai') {
      ctx.fillStyle = pal.accent;
      ctx.fillRect(-armW * 0.41, wrapStart + 5.5, armW * 0.82, 1.8);
    }
  }
  ctx.translate(0, foreArmLen - 1);
  drawTapedFist(ctx, f.id, pal, flash, 1);
  ctx.restore();

  // TITAN sculpted brushed-gold armored pauldron riding cleanly over shoulder
  if (f.id === 'titan') {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(pose.torsoLean);
    ctx.translate(-12, -torsoH + 5);
    ctx.fillStyle = flash ? '#ffffff' : '#1f2024';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.quadraticCurveTo(0, -10, 11, -5);
    ctx.lineTo(10, 6);
    ctx.quadraticCurveTo(-1, 8, -12, 5);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      const pg = ctx.createLinearGradient(-10, -7, 10, 6);
      pg.addColorStop(0, pal.accentDark);
      pg.addColorStop(0.5, pal.accent);
      pg.addColorStop(1, pal.accentBright);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(-9, -3.5);
      ctx.quadraticCurveTo(0, -7.2, 8.5, -3.5);
      ctx.lineTo(7.5, 3.5);
      ctx.quadraticCurveTo(-1, 5, -9, 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Sharp metallic guard deflection glint when blocking
  if (!options?.isReflection && pose.guardShield) {
    ctx.save();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, hipY - 26, 32, -0.8, 0.75);
    ctx.stroke();
    ctx.strokeStyle = pal.accentBright;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(20, hipY - 26, 35, -0.65, 0.65);
    ctx.stroke();
    ctx.restore();
  }

  // Directional motion-blur smear on active attacks
  if (!options?.isReflection && pose.smear !== 'none') {
    drawMotionSmear(ctx, pose.smear, pose.smearProgress, pal);
  }

  ctx.restore();
  void spec;
}

export function drawFighterPortrait(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  id: FighterId,
  animTime: number,
  facing: 1 | -1 = 1
): void {
  const sheet = getLoadedSpriteSheet(id);
  if (sheet) {
    drawSpriteSheetPortrait(ctx, width, height, sheet, id, animTime, facing);
    return;
  }
  if (EXTRA_APPEARANCES[id]) {
    drawCustomFighterPortrait(ctx, width, height, id, animTime, facing);
    return;
  }
  const spec = FIGHTER_SPECS[id];
  const pal = PALETTES[id];
  const dummy: FighterState = {
    playerIndex: 0,
    id,
    x: width * 0.5,
    y: height * 0.91,
    vx: 0,
    vy: 0,
    facing,
    hp: spec.maxHp,
    displayHp: spec.maxHp,
    maxHp: spec.maxHp,
    meter: 60,
    roundsWon: 0,
    action: 'idle',
    actionTimer: 0,
    activeAttack: null,
    attackHasHit: false,
    attackSpawnedProjectile: false,
    attackHitCount: 0,
    comboCount: 0,
    comboTimer: 0,
    hitFlashTimer: 0,
    stunTimer: 0,
    invulnTimer: 0,
    walkCycle: 0,
    animTime,
    squashX: 1,
    squashY: 1,
    grounded: true,
    bufferedAction: null,
    bufferTimer: 0,
    chainWindow: false,
    koVelocityAngle: 0,
    scarfTrail: [],
    totalDamageDealt: 0,
    maxCombo: 0,
    hitsLanded: 0,
    blocksLanded: 0,
    specialsUsed: 0,
  };

  ctx.clearRect(0, 0, width, height);

  // Gritty dramatic dojo spotlight backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0a0f1c');
  bg.addColorStop(0.55, '#12192b');
  bg.addColorStop(1, '#06080f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = `${pal.accent}22`;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.45, width * 0.36, height * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floor contact shadow ellipse
  ctx.fillStyle = 'rgba(0,0,0,0.58)';
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.91, 42, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Generous vertical framing so tallest fighter (TITAN) never crops at the top
  const fitScale = Math.min(width / 155, height / 228);
  drawFighterSprite(ctx, dummy, {
    overrideX: width * 0.5,
    overrideY: height * 0.91,
    scale: fitScale,
  });
}
