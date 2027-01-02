import {
  AIDifficulty,
  EMPTY_INPUT,
  FIGHTER_SPECS,
  MatchState,
  PlayerInput,
  SPECIAL_METER_COST,
} from './types';

export type AIStateName =
  | 'approach'
  | 'retreat'
  | 'block'
  | 'dodge_projectile'
  | 'poke'
  | 'combo_heavy'
  | 'special'
  | 'wait';

export interface AIDifficultyProfile {
  blockChance: number;
  projectileDodgeChance: number;
  projectileReactRange: number;
  comboCancelChance: number;
  specialAggression: number;
  waitChance: number;
  decisionIntervalMin: number;
  decisionIntervalSpan: number;
  jumpInChance: number;
  approachAttackBonus: number;
}

export const AI_PROFILES: Record<AIDifficulty, AIDifficultyProfile> = {
  easy: {
    blockChance: 0.16,
    projectileDodgeChance: 0.25,
    projectileReactRange: 250,
    comboCancelChance: 0.22,
    specialAggression: 0.12,
    waitChance: 0.34,
    decisionIntervalMin: 0.42,
    decisionIntervalSpan: 0.35,
    jumpInChance: 0.005,
    approachAttackBonus: 0,
  },
  normal: {
    blockChance: 0.46,
    projectileDodgeChance: 0.62,
    projectileReactRange: 340,
    comboCancelChance: 0.65,
    specialAggression: 0.26,
    waitChance: 0.16,
    decisionIntervalMin: 0.26,
    decisionIntervalSpan: 0.26,
    jumpInChance: 0.014,
    approachAttackBonus: 0.08,
  },
  hard: {
    blockChance: 0.74,
    projectileDodgeChance: 0.86,
    projectileReactRange: 420,
    comboCancelChance: 0.9,
    specialAggression: 0.42,
    waitChance: 0.05,
    decisionIntervalMin: 0.14,
    decisionIntervalSpan: 0.15,
    jumpInChance: 0.025,
    approachAttackBonus: 0.18,
  },
};

export interface AIController {
  mode: AIStateName;
  difficulty: AIDifficulty;
  timer: number;
  seed: number;
  lastLightPress: boolean;
  lastHeavyPress: boolean;
  lastSpecialPress: boolean;
}

export function createAIController(seed = 4242, difficulty: AIDifficulty = 'normal'): AIController {
  return {
    mode: 'approach',
    difficulty,
    timer: difficulty === 'hard' ? 0.14 : difficulty === 'easy' ? 0.45 : 0.25,
    seed: seed >>> 0,
    lastLightPress: false,
    lastHeavyPress: false,
    lastSpecialPress: false,
  };
}

function rand(ai: AIController): number {
  let t = (ai.seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function computeAIInput(
  state: MatchState,
  ai: AIController,
  aiIndex: 0 | 1,
  dt: number
): PlayerInput {
  if (state.phase !== 'fighting') {
    return { ...EMPTY_INPUT };
  }

  const profile = AI_PROFILES[ai.difficulty];
  const me = state.fighters[aiIndex];
  const opp = state.fighters[aiIndex === 0 ? 1 : 0];
  const dx = opp.x - me.x;
  const dist = Math.abs(dx);
  const towardLeft = dx < 0;
  const towardRight = dx > 0;
  const hasMeter = me.meter >= SPECIAL_METER_COST;
  const oppAttacking = opp.activeAttack !== null;

  ai.timer -= dt;

  // Immediate reactive check: incoming enemy projectile
  const threatProj = state.projectiles.find((p) => {
    if (p.owner === aiIndex) return false;
    const rel = p.x - me.x;
    const headingTowardMe = (p.vx > 0 && rel < 0) || (p.vx < 0 && rel > 0);
    return headingTowardMe && Math.abs(rel) < profile.projectileReactRange;
  });

  if (threatProj && ai.mode !== 'dodge_projectile' && ai.mode !== 'block') {
    const reacts = ai.difficulty === 'easy' ? rand(ai) < 0.35 : true;
    if (reacts) {
      ai.mode = rand(ai) < profile.projectileDodgeChance ? 'dodge_projectile' : 'block';
      ai.timer = ai.mode === 'dodge_projectile' ? 0.34 : 0.42;
    }
  } else if (oppAttacking && dist < 215 && ai.mode !== 'block' && ai.timer < 0.16) {
    if (rand(ai) < profile.blockChance) {
      ai.mode = 'block';
      ai.timer = ai.difficulty === 'hard' ? 0.28 : 0.36;
    }
  }

  // On Hard mode, immediately chain-cancel light hits into heavy/special
  if (
    ai.difficulty === 'hard' &&
    me.action === 'light' &&
    me.attackHasHit &&
    ai.mode !== 'combo_heavy' &&
    ai.mode !== 'special'
  ) {
    ai.mode = hasMeter && rand(ai) < 0.45 ? 'special' : 'combo_heavy';
    ai.timer = 0.26;
  }

  // State transitions when current decision timer expires
  if (ai.timer <= 0) {
    const r = rand(ai);
    const meSpec = FIGHTER_SPECS[me.id];
    const isRush = meSpec.specialStyle === 'rush';
    const isProj = meSpec.specialStyle === 'projectile';
    const isQuake = meSpec.specialStyle === 'quake';
    const span = profile.decisionIntervalMin + r * profile.decisionIntervalSpan;

    if (dist > 340) {
      if (isProj && hasMeter && r < profile.specialAggression + 0.16) {
        ai.mode = 'special';
        ai.timer = 0.38;
      } else if (isRush && hasMeter && r < profile.specialAggression + 0.08 && dist < 500) {
        ai.mode = 'special';
        ai.timer = 0.4;
      } else if (r < profile.waitChance * 0.8) {
        ai.mode = 'wait';
        ai.timer = span;
      } else {
        ai.mode = 'approach';
        ai.timer = span + 0.14;
      }
    } else if (dist > 175) {
      if (hasMeter && r < profile.specialAggression + (isProj ? 0.1 : 0)) {
        ai.mode = 'special';
        ai.timer = 0.38;
      } else if (r < 0.56 + profile.approachAttackBonus) {
        ai.mode = 'approach';
        ai.timer = span;
      } else if (r < 0.8 - profile.waitChance * 0.3) {
        ai.mode = 'retreat';
        ai.timer = span * 0.85;
      } else {
        ai.mode = 'wait';
        ai.timer = span * 0.9;
      }
    } else {
      // Close combat range
      if (me.action === 'light' && me.attackHasHit && r < profile.comboCancelChance) {
        ai.mode = hasMeter && r < profile.specialAggression + 0.15 ? 'special' : 'combo_heavy';
        ai.timer = 0.3;
      } else if (oppAttacking && r < profile.blockChance) {
        ai.mode = 'block';
        ai.timer = 0.3;
      } else if (hasMeter && r < profile.specialAggression + (isQuake ? 0.12 : 0)) {
        ai.mode = 'special';
        ai.timer = 0.38;
      } else if (r < (isRush ? 0.58 : 0.44) + profile.approachAttackBonus) {
        ai.mode = 'poke';
        ai.timer = span * 0.78;
      } else if (r < 0.74 + profile.approachAttackBonus * 0.6) {
        ai.mode = 'combo_heavy';
        ai.timer = span;
      } else if (r < 0.74 + profile.waitChance) {
        ai.mode = 'wait';
        ai.timer = span;
      } else {
        ai.mode = 'retreat';
        ai.timer = span * 0.8;
      }
    }
  }

  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let light = false;
  let heavy = false;
  let special = false;

  switch (ai.mode) {
    case 'approach':
      left = towardLeft;
      right = towardRight;
      if (dist > 220 && dist < 380 && me.grounded && rand(ai) < profile.jumpInChance) {
        up = true;
      }
      break;
    case 'retreat':
      left = !towardLeft;
      right = !towardRight;
      break;
    case 'block':
      left = !towardLeft;
      right = !towardRight;
      down = dist < 190 && opp.activeAttack?.hitLevel === 'low';
      break;
    case 'dodge_projectile':
      if (me.grounded) {
        up = true;
      }
      left = towardLeft;
      right = towardRight;
      break;
    case 'poke':
      if (dist < FIGHTER_SPECS[me.id].attacks.light.width + 64) {
        light = true;
      } else {
        left = towardLeft;
        right = towardRight;
      }
      break;
    case 'combo_heavy':
      if (dist < FIGHTER_SPECS[me.id].attacks.heavy.width + 78) {
        heavy = true;
      } else {
        left = towardLeft;
        right = towardRight;
      }
      break;
    case 'special':
      if (hasMeter) {
        special = true;
      } else {
        ai.mode = 'approach';
        ai.timer = 0.2;
      }
      break;
    case 'wait':
    default:
      break;
  }

  const lightPressed = light && !ai.lastLightPress;
  const heavyPressed = heavy && !ai.lastHeavyPress;
  const specialPressed = special && !ai.lastSpecialPress;

  ai.lastLightPress = light;
  ai.lastHeavyPress = heavy;
  ai.lastSpecialPress = special;

  return {
    left,
    right,
    up,
    down,
    light,
    heavy,
    special,
    upPressed: up,
    lightPressed,
    heavyPressed,
    specialPressed,
  };
}
