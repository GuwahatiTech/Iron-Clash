import { EXTRA_APPEARANCES, FighterAppearance } from './rosterData';
import { FIGHTER_SPECS, FighterId, FighterState } from './types';

interface SkinRamp {
  base: string;
  mid: string;
  shadow: string;
  hi: string;
}

const SKIN_RAMPS: Record<FighterAppearance['skinTone'], SkinRamp> = {
  fair: { base: '#e4b394', mid: '#c99474', shadow: '#8a5840', hi: '#fae0ce' },
  warm: { base: '#d29a76', mid: '#b57b58', shadow: '#71432c', hi: '#f5ccb0' },
  tan: { base: '#c4875e', mid: '#a66b45', shadow: '#663a21', hi: '#eab998' },
  olive: { base: '#be9169', mid: '#9e724d', shadow: '#614127', hi: '#e3be9a' },
  brown: { base: '#8f5b3c', mid: '#73452b', shadow: '#442615', hi: '#bc8461' },
  deep: { base: '#5f3c29', mid: '#482c1d', shadow: '#28170e', hi: '#8a5d42' },
};

interface Pose {
  hipY: number;
  hipOffsetX: number;
  torsoLean: number;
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
  smear: 'none' | 'jab' | 'heavy_punch' | 'high_kick' | 'special_rush' | 'special_wave' | 'quake';
  smearProgress: number;
  guardShield: boolean;
}

function getPose(f: FighterState, app: FighterAppearance): Pose {
  const spec = FIGHTER_SPECS[f.id];
  const t = f.animTime;
  const breath = Math.sin(t * 4.4);
  const baseHipY = app.build === 'heavy' ? -96 : app.gender === 'female' ? -86 : -90;

  const p: Pose = {
    hipY: baseHipY + breath * 1.4,
    hipOffsetX: 0,
    torsoLean: (app.build === 'heavy' ? 0.16 : 0.12) + breath * 0.012,
    headTilt: 0.04,
    bodyRot: 0,
    backThigh: app.gender === 'female' ? 0.42 : 0.46,
    backShin: -0.22,
    frontThigh: app.gender === 'female' ? -0.44 : -0.48,
    frontShin: 0.36,
    backUpperArm: -0.8 + breath * 0.035,
    backForearm: -1.72,
    frontUpperArm: -0.24 - breath * 0.035,
    frontForearm: -2.02,
    smear: 'none',
    smearProgress: 0,
    guardShield: false,
  };

  if (f.action === 'walk_fwd' || f.action === 'walk_back') {
    const dir = f.action === 'walk_fwd' ? 1 : -1;
    const s = Math.sin(f.walkCycle * 1.4 * dir);
    const c = Math.cos(f.walkCycle * 1.4 * dir);
    p.torsoLean = f.action === 'walk_fwd' ? 0.2 : 0.05;
    p.hipY = baseHipY + Math.abs(c) * 3.2;
    p.frontThigh = -0.22 - s * 0.42;
    p.frontShin = Math.max(0.08, s * 0.35 + 0.18);
    p.backThigh = 0.22 + s * 0.42;
    p.backShin = Math.max(-0.42, -s * 0.35 - 0.1);
  } else if (f.action === 'crouch') {
    p.hipY = baseHipY + 34;
    p.torsoLean = 0.38;
    p.frontThigh = -1.08;
    p.frontShin = 1.24;
    p.backThigh = 0.62;
    p.backShin = 0.56;
    p.backUpperArm = -1.08;
    p.backForearm = -1.62;
    p.frontUpperArm = -0.58;
    p.frontForearm = -1.78;
  } else if (f.action === 'block_stand' || f.action === 'block_crouch') {
    const low = f.action === 'block_crouch';
    p.hipY = baseHipY + (low ? 32 : 5);
    p.torsoLean = -0.05;
    p.hipOffsetX = -4;
    p.headTilt = 0.14;
    p.backUpperArm = -1.36;
    p.backForearm = -1.68;
    p.frontUpperArm = -1.08;
    p.frontForearm = -1.82;
    p.guardShield = true;
    if (low) {
      p.frontThigh = -1.05;
      p.frontShin = 1.22;
      p.backThigh = 0.66;
      p.backShin = 0.48;
    }
  } else if (f.action === 'jump') {
    const rising = f.vy < 0;
    p.hipY = baseHipY + (rising ? -4 : 6);
    p.torsoLean = rising ? 0.2 : -0.08;
    p.frontThigh = rising ? -0.92 : -0.52;
    p.frontShin = rising ? 1.12 : 0.48;
    p.backThigh = rising ? 0.24 : 0.48;
    p.backShin = rising ? 0.52 : 0.12;
  } else if (f.action === 'hitstun') {
    p.hipY = baseHipY + 6;
    p.hipOffsetX = -6;
    p.torsoLean = -0.34;
    p.headTilt = -0.44;
    p.backUpperArm = -0.42;
    p.backForearm = -0.7;
    p.frontUpperArm = -0.18;
    p.frontForearm = -0.55;
  } else if (f.action === 'knockdown' || f.action === 'ko') {
    p.bodyRot = -1.52;
    p.hipY = -36;
    p.torsoLean = -0.1;
    p.frontUpperArm = -0.85;
    p.frontForearm = -0.45;
    p.backUpperArm = -1.2;
    p.backForearm = -0.35;
  } else if (f.action === 'victory') {
    p.torsoLean = -0.04;
    p.backUpperArm = -2.25;
    p.backForearm = -0.3;
    p.frontUpperArm = -0.45;
    p.frontForearm = -1.45;
  } else if (f.activeAttack) {
    const atk = f.activeAttack;
    const pr = f.actionTimer;
    if (pr < atk.windup) {
      const wp = pr / Math.max(0.01, atk.windup);
      p.torsoLean = -0.12 * wp;
      p.hipY = baseHipY + 5 * wp;
      p.frontUpperArm = -0.18 * wp - 0.28;
      p.frontForearm = -1.65;
      p.backUpperArm = -1.06;
    } else if (pr <= atk.windup + atk.active) {
      const ap = (pr - atk.windup) / Math.max(0.01, atk.active);
      p.smearProgress = ap;
      if (atk.id === 'light') {
        p.hipOffsetX = 6;
        p.torsoLean = 0.26;
        p.backUpperArm = -1.58;
        p.backForearm = -0.06;
        p.smear = 'jab';
      } else if (atk.id === 'heavy') {
        if (spec.specialStyle === 'rush' || app.gender === 'female') {
          p.hipOffsetX = 4;
          p.torsoLean = -0.36;
          p.frontThigh = -1.58;
          p.frontShin = -0.06;
          p.backThigh = 0.14;
          p.backShin = 0.04;
          p.frontUpperArm = 0.52;
          p.frontForearm = -0.9;
          p.smear = 'high_kick';
        } else {
          p.hipOffsetX = 10;
          p.torsoLean = 0.42;
          p.frontUpperArm = -1.52;
          p.frontForearm = -0.05;
          p.backUpperArm = 0.32;
          p.smear = 'heavy_punch';
        }
      } else {
        if (spec.specialStyle === 'projectile') {
          p.hipY = baseHipY + 12;
          p.hipOffsetX = 8;
          p.torsoLean = 0.34;
          p.backUpperArm = -1.58;
          p.backForearm = -0.04;
          p.frontUpperArm = -1.52;
          p.frontForearm = -0.04;
          p.smear = 'special_wave';
        } else if (spec.specialStyle === 'rush') {
          p.hipY = baseHipY + 14;
          p.hipOffsetX = 14;
          p.torsoLean = 0.52;
          p.backUpperArm = -1.58 + Math.sin(ap * 28) * 0.28;
          p.backForearm = -0.08;
          p.frontUpperArm = -1.42 - Math.sin(ap * 28) * 0.28;
          p.frontForearm = -0.12;
          p.smear = 'special_rush';
        } else {
          p.hipY = baseHipY + 26;
          p.hipOffsetX = 12;
          p.torsoLean = 0.66;
          p.frontUpperArm = -0.58;
          p.frontForearm = 0.05;
          p.backUpperArm = -0.68;
          p.backForearm = 0.08;
          p.smear = 'quake';
        }
      }
    } else {
      p.torsoLean = 0.16;
      p.backUpperArm = -1.1;
      p.backForearm = -1.4;
      p.frontUpperArm = -0.4;
      p.frontForearm = -1.8;
    }
  }
  return p;
}

function drawCapsule(
  ctx: CanvasRenderingContext2D,
  length: number,
  topW: number,
  botW: number,
  base: string,
  shade: string,
  hi: string,
  rim: string,
  flash: boolean,
  bulge = 0.14
): void {
  const th = topW * 0.5;
  const bh = botW * 0.5;
  const midY = length * 0.38;
  const ml = Math.max(th, bh) * (1 + bulge * 0.85);
  const mr = Math.max(th, bh) * (1 + bulge * 1.15);

  ctx.beginPath();
  ctx.arc(0, 0, th, Math.PI, 0, false);
  ctx.quadraticCurveTo(mr, midY, bh, length);
  ctx.arc(0, length, bh, 0, Math.PI, false);
  ctx.quadraticCurveTo(-ml, midY, -th, 0);
  ctx.closePath();

  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return;
  }

  const g = ctx.createLinearGradient(-ml, 0, mr, 0);
  g.addColorStop(0, shade);
  g.addColorStop(0.38, base);
  g.addColorStop(0.78, base);
  g.addColorStop(1, hi);
  ctx.fillStyle = g;
  ctx.fill();

  if (rim) {
    ctx.strokeStyle = rim;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-th + 0.6, 2);
    ctx.quadraticCurveTo(-ml + 0.6, midY, -bh + 0.6, length - 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = 'rgba(10, 12, 20, 0.52)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

function drawFoot(
  ctx: CanvasRenderingContext2D,
  app: FighterAppearance,
  skin: SkinRamp,
  isFront: boolean,
  flash: boolean
): void {
  if (app.bootStyle === 'bare') {
    ctx.fillStyle = flash ? '#ffffff' : isFront ? skin.base : skin.mid;
    ctx.beginPath();
    ctx.moveTo(-5.5, -2);
    ctx.lineTo(4, -2);
    ctx.quadraticCurveTo(10, 1, 15, 4.5);
    ctx.quadraticCurveTo(16, 7, 13, 7.5);
    ctx.lineTo(-5.5, 7.5);
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = app.wrapBase;
      ctx.fillRect(-5, -5, 10, 5);
      ctx.fillStyle = app.accent;
      ctx.fillRect(-5, -2.2, 10, 1.4);
    }
    return;
  }
  const len = app.build === 'heavy' ? 19 : 15.5;
  const h = app.build === 'heavy' ? 9.5 : 8;
  ctx.fillStyle = flash ? '#ffffff' : app.bootStyle === 'wrap' ? '#1c1d21' : isFront ? '#22242a' : '#14161b';
  ctx.beginPath();
  ctx.moveTo(-6, -3.5);
  ctx.lineTo(5.5, -3.5);
  ctx.quadraticCurveTo(10, 0, len - 1, h - 4);
  ctx.lineTo(len, h);
  ctx.lineTo(-6.5, h);
  ctx.closePath();
  ctx.fill();
  if (!flash) {
    ctx.fillStyle = app.accent;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(3, 1.5, len - 6, 1.8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(-6.5, h - 2, len + 6.5, 2);
  }
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  app: FighterAppearance,
  skin: SkinRamp,
  animTime: number,
  flash: boolean
): void {
  const isF = app.gender === 'female';
  const neckW = isF ? 5.0 : 6.2;
  const headScale = isF ? 0.94 : app.build === 'heavy' ? 1.04 : 1.0;

  ctx.save();
  ctx.scale(headScale, headScale);

  // Flowing back hair layers rendered behind head/neck
  if (!flash) {
    const sway = Math.sin(animTime * 4.5) * 2.5;
    if (app.hairStyle === 'ponytail') {
      ctx.fillStyle = app.hairColor;
      ctx.beginPath();
      ctx.moveTo(-7, -21);
      ctx.quadraticCurveTo(-18, -19 + sway, -24, -4 + sway);
      ctx.quadraticCurveTo(-17, -2 + sway, -12, -13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = app.accent;
      ctx.fillRect(-9.5, -22, 4, 4);
    } else if (app.hairStyle === 'twintails') {
      ctx.fillStyle = app.hairColor;
      ctx.beginPath();
      ctx.moveTo(-6, -22);
      ctx.quadraticCurveTo(-20, -16 + sway, -22, 4 + sway);
      ctx.lineTo(-14, 0 + sway);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = app.accent;
      ctx.fillRect(-9, -23, 3.5, 3.5);
    } else if (app.hairStyle === 'long' || app.hairStyle === 'braids') {
      ctx.fillStyle = app.hairColor;
      ctx.beginPath();
      ctx.moveTo(-6, -22);
      ctx.quadraticCurveTo(-14, -10, -16 + sway * 0.6, 12);
      ctx.lineTo(-8 + sway * 0.4, 10);
      ctx.lineTo(-3, -10);
      ctx.closePath();
      ctx.fill();
      if (app.hairStyle === 'braids') {
        ctx.fillStyle = app.accent;
        ctx.fillRect(-13 + sway * 0.4, -2, 5, 2.2);
        ctx.fillRect(-14 + sway * 0.5, 5, 5, 2.2);
      }
    } else if (app.hairStyle === 'bun') {
      ctx.fillStyle = app.hairColor;
      ctx.beginPath();
      ctx.arc(-10, -23, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = app.accent;
      ctx.fillRect(-8, -24, 3, 5);
    }
  }

  // Neck
  ctx.fillStyle = flash ? '#ffffff' : skin.mid;
  ctx.beginPath();
  ctx.moveTo(-neckW - 2.5, 7);
  ctx.quadraticCurveTo(-neckW, 0, -neckW + 0.5, -6);
  ctx.lineTo(neckW - 0.5, -6);
  ctx.quadraticCurveTo(neckW, 0, neckW + 1.8, 7);
  ctx.closePath();
  ctx.fill();

  // Head profile (sleeker jaw for female, stronger angular jaw for male)
  ctx.beginPath();
  ctx.moveTo(-6.2, -5.5);
  ctx.quadraticCurveTo(-8.8, -12, -7.8, -19.5);
  ctx.quadraticCurveTo(-5.2, -26.5, 1.5, -26.5);
  ctx.quadraticCurveTo(7.5, -26, 7.8, -19);
  ctx.lineTo(isF ? 9.2 : 9.8, -14.8);
  ctx.lineTo(7.8, -13.5);
  ctx.lineTo(8.1, -11.4);
  ctx.lineTo(isF ? 7.4 : 8.2, -9.2);
  ctx.quadraticCurveTo(6.2, isF ? -5.8 : -5.2, 2.2, -5);
  ctx.quadraticCurveTo(-2.5, -4.5, -6.2, -5.5);
  ctx.closePath();

  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    return;
  }

  const fg = ctx.createLinearGradient(-8.5, -16, 10, -16);
  fg.addColorStop(0, skin.shadow);
  fg.addColorStop(0.45, skin.base);
  fg.addColorStop(1, skin.hi);
  ctx.fillStyle = fg;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Focused shadowed eye socket
  ctx.fillStyle = 'rgba(20, 10, 10, 0.78)';
  ctx.beginPath();
  ctx.moveTo(1.5, -18.6);
  ctx.lineTo(8.4, -18);
  ctx.lineTo(7.2, isF ? -15.6 : -16);
  ctx.lineTo(1.8, -16.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = app.accentBright;
  ctx.fillRect(5, -17.3, 2, 1);

  if (isF) {
    // Subtle fierce lip & cheek contour
    ctx.fillStyle = 'rgba(155, 50, 65, 0.55)';
    ctx.fillRect(5.2, -11.6, 2.8, 1.3);
  } else {
    ctx.strokeStyle = 'rgba(55, 25, 18, 0.65)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(5.2, -11.5);
    ctx.lineTo(8, -11.5);
    ctx.stroke();
  }

  if (app.hasScar) {
    ctx.strokeStyle = 'rgba(255, 220, 200, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(3.5, -21);
    ctx.lineTo(5.2, -13);
    ctx.stroke();
  }
  ctx.restore();

  // Top hair crown silhouette
  ctx.fillStyle = app.hairColor;
  if (app.hairStyle === 'mohawk') {
    ctx.beginPath();
    ctx.moveTo(-4, -24);
    ctx.lineTo(-2, -33);
    ctx.lineTo(5, -31);
    ctx.lineTo(7.5, -23);
    ctx.lineTo(-3, -22);
    ctx.closePath();
    ctx.fill();
  } else if (app.hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-9, -18);
    ctx.lineTo(-11, -26);
    ctx.lineTo(-6, -31);
    ctx.lineTo(-1, -28);
    ctx.lineTo(4, -31.5);
    ctx.lineTo(9, -24);
    ctx.lineTo(7.5, -19.5);
    ctx.lineTo(-2, -20);
    ctx.closePath();
    ctx.fill();
  } else if (app.hairStyle === 'bob') {
    ctx.beginPath();
    ctx.moveTo(-9.5, -10);
    ctx.quadraticCurveTo(-11, -26, -2, -28.5);
    ctx.quadraticCurveTo(6.5, -29, 9, -21.5);
    ctx.lineTo(6.5, -19);
    ctx.lineTo(1, -21);
    ctx.lineTo(-4, -10);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-9, -17);
    ctx.quadraticCurveTo(-9.5, -26.5, -2, -28.5);
    ctx.quadraticCurveTo(6, -28.8, 9, -22.5);
    ctx.lineTo(7.6, -19.4);
    ctx.lineTo(-1.5, -20);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = app.hairHighlight;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(-3, -27, 7, 1.8);
  ctx.globalAlpha = 1;

  if (app.hairStyle === 'visor') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-8, -21, 17, 4.4);
    ctx.fillStyle = app.accent;
    ctx.fillRect(0.5, -20, 8.2, 2.5);
    ctx.fillStyle = app.accentBright;
    ctx.fillRect(3, -19.8, 5, 1);
  } else if (app.hasHeadband) {
    ctx.fillStyle = app.accent;
    ctx.fillRect(-8.5, -21.8, 16.8, 2.6);
    ctx.fillStyle = app.accentBright;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(1.5, -21.7, 6.4, 1);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawTorso(
  ctx: CanvasRenderingContext2D,
  app: FighterAppearance,
  skin: SkinRamp,
  flash: boolean
): void {
  const isF = app.gender === 'female';
  const topW = app.build === 'heavy' ? 25 : isF ? 16 : app.build === 'muscular' ? 21 : 18.5;
  const waistW = app.build === 'heavy' ? 16 : isF ? 9.5 : 12;
  const h = app.build === 'heavy' ? 54 : isF ? 46 : 50;

  ctx.beginPath();
  ctx.moveTo(-topW, -h + 5);
  ctx.quadraticCurveTo(-topW * 1.02, -h - 2, -topW * 0.56, -h - 3);
  ctx.lineTo(-7, -h - 6.5);
  ctx.lineTo(7, -h - 6.5);
  ctx.lineTo(topW * 0.58, -h - 3);
  ctx.quadraticCurveTo(topW * 1.04, -h - 2, topW * 1.02, -h + 5);
  ctx.quadraticCurveTo(topW * 0.88, -h * 0.45, waistW, 2);
  ctx.lineTo(-waistW, 2);
  ctx.quadraticCurveTo(-topW * 0.86, -h * 0.45, -topW, -h + 5);
  ctx.closePath();

  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return;
  }

  const tg = ctx.createLinearGradient(-topW, 0, topW, 0);
  if (app.outfit === 'mma') {
    tg.addColorStop(0, skin.shadow);
    tg.addColorStop(0.45, skin.base);
    tg.addColorStop(1, skin.hi);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (isF) {
      // Athletic fitted Muay Thai sports top with accent trim
      ctx.fillStyle = app.clothBase;
      ctx.fillRect(-topW - 2, -h - 4, topW * 2 + 4, 24);
      ctx.fillStyle = app.accent;
      ctx.fillRect(-topW - 2, -h + 17, topW * 2 + 4, 3);
    } else {
      ctx.strokeStyle = 'rgba(65, 32, 18, 0.4)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-4, -h + 19);
      ctx.lineTo(13, -h + 18);
      ctx.moveTo(4, -h + 19);
      ctx.lineTo(3, -6);
      ctx.stroke();
    }
    ctx.restore();
  } else if (app.outfit === 'gi') {
    tg.addColorStop(0, app.clothShade);
    tg.addColorStop(0.48, app.clothBase);
    tg.addColorStop(1, app.clothLight);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // V-neck chest + overlapping gi lapels
    ctx.fillStyle = skin.base;
    ctx.beginPath();
    ctx.moveTo(-2, -h - 4);
    ctx.lineTo(10, -h - 4);
    ctx.lineTo(5, -h + 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = app.clothShade;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-1, -h - 2);
    ctx.lineTo(7, -4);
    ctx.moveTo(10, -h - 2);
    ctx.lineTo(2, -4);
    ctx.stroke();
    ctx.restore();
  } else if (app.outfit === 'armor') {
    tg.addColorStop(0, app.clothShade);
    tg.addColorStop(0.5, app.clothBase);
    tg.addColorStop(1, app.clothLight);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = app.accent;
    ctx.beginPath();
    ctx.moveTo(-topW * 0.42, -h + 10);
    ctx.lineTo(topW * 0.72, -h + 10);
    ctx.lineTo(topW * 0.62, -h + 26);
    ctx.lineTo(-topW * 0.34, -h + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = app.accentBright;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-topW * 0.3, -h + 11.5, topW * 0.85, 3);
    ctx.globalAlpha = 1;
    ctx.restore();
  } else if (app.outfit === 'cyber') {
    tg.addColorStop(0, app.clothShade);
    tg.addColorStop(0.5, app.clothBase);
    tg.addColorStop(1, app.clothLight);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = app.accentBright;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -h + 6);
    ctx.lineTo(5, -h + 20);
    ctx.lineTo(4, -2);
    ctx.moveTo(11, -h + 8);
    ctx.lineTo(5, -h + 20);
    ctx.stroke();
    ctx.restore();
  } else {
    // Street / Monk tuned vest
    tg.addColorStop(0, app.clothShade);
    tg.addColorStop(0.5, app.clothBase);
    tg.addColorStop(1, app.clothLight);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = app.accent;
    ctx.fillRect(-topW, -h + 16, topW * 2, 3.2);
    ctx.fillStyle = skin.base;
    ctx.beginPath();
    ctx.moveTo(-1, -h - 4);
    ctx.lineTo(9, -h - 4);
    ctx.lineTo(4, -h + 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Cool neon rim highlight along rear edge
  ctx.strokeStyle = app.rim;
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-topW + 1, -h + 5);
  ctx.quadraticCurveTo(-topW * 0.88, -h * 0.5, -waistW + 1, -2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawCustomFighterSprite(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  options?: { isReflection?: boolean; alpha?: number; overrideX?: number; overrideY?: number; scale?: number }
): void {
  const app = EXTRA_APPEARANCES[f.id];
  if (!app) return;
  const skin = SKIN_RAMPS[app.skinTone];
  const pose = getPose(f, app);
  const flash = f.hitFlashTimer > 0 && !options?.isReflection;
  const x = options?.overrideX ?? f.x;
  const y = options?.overrideY ?? f.y;
  const baseScale =
    (options?.scale ?? 1) * (app.build === 'heavy' ? 1.08 : app.gender === 'female' ? 0.96 : 1.02);

  // Flowing cloth sash / scarf trail
  if (!options?.isReflection && !options?.overrideX && app.hasScarf && f.scarfTrail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = flash ? '#ffffff' : app.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(f.scarfTrail[0].x, f.scarfTrail[0].y);
    for (let i = 1; i < f.scarfTrail.length; i++) {
      ctx.lineTo(f.scarfTrail[i].x, f.scarfTrail[i].y);
    }
    ctx.stroke();
    ctx.restore();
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

  if (pose.bodyRot !== 0) {
    ctx.translate(0, -14);
    ctx.rotate(pose.bodyRot);
    ctx.translate(0, 14);
  }

  const isF = app.gender === 'female';
  const hipX = pose.hipOffsetX;
  const hipY = pose.hipY;
  const thighLen = app.build === 'heavy' ? 46 : isF ? 43 : 44;
  const shinLen = app.build === 'heavy' ? 45 : 42;
  const thighW = app.build === 'heavy' ? 22 : isF ? 15.5 : 17.5;
  const calfW = app.build === 'heavy' ? 16.5 : isF ? 11.2 : 12.8;
  const upperArmLen = app.build === 'heavy' ? 33 : isF ? 27 : 29;
  const foreArmLen = app.build === 'heavy' ? 29 : isF ? 24 : 26;
  const armW = app.build === 'heavy' ? 16 : isF ? 9.6 : 12;
  const torsoH = app.build === 'heavy' ? 54 : isF ? 46 : 50;
  const hipW = app.build === 'heavy' ? 18 : isF ? 14 : 15;

  // Back leg
  ctx.save();
  ctx.translate(hipX - 5.5, hipY + 3);
  ctx.rotate(pose.backThigh);
  drawCapsule(ctx, thighLen, thighW, thighW * 0.72, app.pantsShade, '#090b10', app.pantsBase, app.rim, flash, 0.16);
  ctx.translate(0, thighLen - 2);
  ctx.rotate(pose.backShin);
  drawCapsule(
    ctx, shinLen, calfW, calfW * 0.62,
    app.outfit === 'mma' ? skin.mid : app.pantsShade,
    app.outfit === 'mma' ? skin.shadow : '#090b10',
    app.outfit === 'mma' ? skin.base : app.pantsLight,
    app.rim, flash, 0.16
  );
  ctx.translate(0, shinLen - 1);
  ctx.rotate(-(pose.backThigh + pose.backShin) * 0.86);
  drawFoot(ctx, app, skin, false, flash);
  ctx.restore();

  // Back arm
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);
  ctx.translate(isF ? 8 : 10, -torsoH + 9);
  ctx.rotate(pose.backUpperArm);
  drawCapsule(ctx, upperArmLen, armW, armW * 0.8, skin.mid, skin.shadow, skin.hi, app.rim, flash, 0.16);
  ctx.translate(0, upperArmLen - 2);
  ctx.rotate(pose.backForearm);
  drawCapsule(ctx, foreArmLen, armW * 0.88, armW * 0.64, skin.mid, skin.shadow, skin.hi, app.rim, flash, 0.16);
  if (!flash) {
    ctx.fillStyle = app.wrapBase;
    ctx.fillRect(-armW * 0.36, foreArmLen - 9, armW * 0.72, 10);
    ctx.fillStyle = app.accent;
    ctx.fillRect(-armW * 0.36, foreArmLen - 5, armW * 0.72, 2);
  }
  ctx.restore();

  // Front leg
  ctx.save();
  ctx.translate(hipX + 5, hipY + 3);
  ctx.rotate(pose.frontThigh);
  drawCapsule(ctx, thighLen, thighW * 1.04, thighW * 0.76, app.pantsBase, app.pantsShade, app.pantsLight, '', flash, 0.18);
  ctx.translate(0, thighLen - 2);
  ctx.rotate(pose.frontShin);
  drawCapsule(
    ctx, shinLen, calfW * 1.02, calfW * 0.64,
    app.outfit === 'mma' ? skin.base : app.pantsBase,
    app.outfit === 'mma' ? skin.shadow : app.pantsShade,
    app.outfit === 'mma' ? skin.hi : app.pantsLight,
    '', flash, 0.18
  );
  if (app.outfit === 'mma' && !flash) {
    ctx.fillStyle = app.wrapBase;
    ctx.fillRect(-calfW * 0.42, 10, calfW * 0.84, shinLen - 16);
    ctx.fillStyle = app.accent;
    ctx.fillRect(-calfW * 0.4, 15, calfW * 0.8, 2.2);
  }
  ctx.translate(0, shinLen - 1);
  ctx.rotate(-(pose.frontThigh + pose.frontShin) * 0.86);
  drawFoot(ctx, app, skin, true, flash);
  ctx.restore();

  // Pelvis / Shorts bridge
  ctx.fillStyle = flash ? '#ffffff' : app.pantsShade;
  ctx.fillRect(hipX - hipW + 2, hipY - 3, (hipW - 2) * 2, 14);

  // Torso & Head
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);
  drawTorso(ctx, app, skin, flash);
  ctx.save();
  ctx.translate(2, -torsoH - 3);
  ctx.rotate(pose.headTilt);
  drawHead(ctx, app, skin, f.animTime, flash);
  ctx.restore();
  ctx.restore();

  // Waist belt / gi skirt overlay
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean * 0.4);
  if (app.outfit === 'gi') {
    ctx.fillStyle = flash ? '#ffffff' : app.clothBase;
    ctx.beginPath();
    ctx.moveTo(-hipW, -2);
    ctx.lineTo(hipW, -2);
    ctx.lineTo(hipW + 3, 16);
    ctx.lineTo(-hipW - 3, 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = flash ? '#ffffff' : '#111318';
  ctx.fillRect(-hipW, -6, hipW * 2, 7.5);
  if (!flash) {
    ctx.fillStyle = app.accent;
    ctx.fillRect(-hipW * 0.25, -5.5, hipW * 1.15, 5.5);
  }
  ctx.restore();

  // Front arm
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);
  ctx.translate(isF ? -7 : -9, -torsoH + 9);
  ctx.rotate(pose.frontUpperArm);
  drawCapsule(ctx, upperArmLen, armW * 1.06, armW * 0.8, skin.base, skin.shadow, skin.hi, '', flash, 0.2);
  ctx.translate(0, upperArmLen - 2);
  ctx.rotate(pose.frontForearm);
  drawCapsule(ctx, foreArmLen, armW * 0.92, armW * 0.64, skin.base, skin.shadow, skin.hi, '', flash, 0.2);
  if (!flash) {
    ctx.fillStyle = app.wrapBase;
    ctx.fillRect(-armW * 0.4, foreArmLen - 11, armW * 0.8, 12);
    ctx.fillStyle = app.accent;
    ctx.fillRect(-armW * 0.4, foreArmLen - 6, armW * 0.8, 2.2);
    // Fist
    ctx.beginPath();
    ctx.arc(0, foreArmLen + 3, armW * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = app.wrapBase;
    ctx.fill();
  }
  ctx.restore();

  // Armored pauldron for armor builds
  if (app.outfit === 'armor') {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(pose.torsoLean);
    ctx.translate(-10, -torsoH + 5);
    ctx.fillStyle = flash ? '#ffffff' : app.clothBase;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 6.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.fillStyle = app.accent;
      ctx.beginPath();
      ctx.ellipse(0, -1, 8, 3.8, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Guard glint
  if (!options?.isReflection && pose.guardShield) {
    ctx.strokeStyle = app.accentBright;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(16, hipY - 24, 32, -0.8, 0.75);
    ctx.stroke();
  }

  // Motion smear
  if (!options?.isReflection && pose.smear !== 'none') {
    ctx.save();
    ctx.globalAlpha = Math.max(0.2, Math.sin(Math.min(1, pose.smearProgress) * Math.PI) * 0.65);
    if (pose.smear === 'high_kick') {
      ctx.strokeStyle = app.accent;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(8, -98, 68, -1.1, 0.3);
      ctx.stroke();
    } else if (pose.smear === 'special_wave') {
      ctx.strokeStyle = app.accentBright;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(36, -112, 34 + pose.smearProgress * 22, -0.85, 0.85);
      ctx.stroke();
    } else if (pose.smear !== 'quake') {
      const len = pose.smear === 'special_rush' ? 84 : pose.smear === 'heavy_punch' ? 72 : 50;
      ctx.fillStyle = app.accent;
      ctx.beginPath();
      ctx.moveTo(14, -132);
      ctx.lineTo(14 + len, -122);
      ctx.lineTo(14, -112);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawCustomFighterPortrait(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  id: FighterId,
  animTime: number,
  facing: 1 | -1 = 1
): void {
  const app = EXTRA_APPEARANCES[id];
  const spec = FIGHTER_SPECS[id];
  if (!app || !spec) return;

  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0a0f1c');
  bg.addColorStop(0.55, '#12192b');
  bg.addColorStop(1, '#06080f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = `${app.accent}24`;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.45, width * 0.38, height * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.58)';
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.91, 40, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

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

  const fitScale = Math.min(width / 155, height / 228);
  drawCustomFighterSprite(ctx, dummy, {
    overrideX: width * 0.5,
    overrideY: height * 0.91,
    scale: fitScale,
  });
}
