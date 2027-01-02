import { EXTRA_FIGHTER_BLUEPRINTS, FighterGender, SpecialStyle, buildExtraFighterSpecs } from './rosterData';

export type FighterId = string;
export type { FighterGender, SpecialStyle };

export type GameMode = '1p' | '2p' | 'career' | 'tournament' | 'death';

export type AIDifficulty = 'easy' | 'normal' | 'hard';

export type AppScreen =
  | 'title'
  | 'select'
  | 'career_hub'
  | 'tournament_bracket'
  | 'playing'
  | 'paused'
  | 'gameover';

export type MatchPhase = 'intro' | 'fighting' | 'round_end' | 'match_end';

export type FighterAction =
  | 'idle'
  | 'walk_fwd'
  | 'walk_back'
  | 'crouch'
  | 'jump'
  | 'block_stand'
  | 'block_crouch'
  | 'light'
  | 'heavy'
  | 'special'
  | 'hitstun'
  | 'knockdown'
  | 'ko'
  | 'victory';

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AttackSpec {
  id: 'light' | 'heavy' | 'special';
  label: string;
  windup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  meterGainAttacker: number;
  meterGainDefender: number;
  meterCost: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitstun: number;
  blockstun: number;
  hitLevel: 'high' | 'mid' | 'low';
  rangeX: number;
  offsetY: number;
  width: number;
  height: number;
  lungeSpeed: number;
  shake: number;
}

export interface FighterSpec {
  id: FighterId;
  name: string;
  gender: FighterGender;
  archetype: string;
  specialStyle: SpecialStyle;
  specialName: string;
  specialSummary: string;
  accent: string;
  accentLight: string;
  accentDark: string;
  secondary: string;
  maxHp: number;
  walkSpeed: number;
  backWalkSpeed: number;
  jumpVelocity: number;
  gravity: number;
  bodyWidth: number;
  standHeight: number;
  crouchHeight: number;
  scale: number;
  stats: {
    speed: number;
    power: number;
    range: number;
    defense: number;
  };
  attacks: {
    light: AttackSpec;
    heavy: AttackSpec;
    special: AttackSpec;
  };
}

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const GROUND_Y = 602;
export const STAGE_LEFT = 76;
export const STAGE_RIGHT = 1204;
export const ROUND_DURATION = 99;
export const ROUNDS_TO_WIN = 2;
export const MAX_METER = 100;
export const SPECIAL_METER_COST = 50;

export const FIGHTER_ROSTER: readonly FighterId[] = [
  'kai',
  'vex',
  'titan',
  ...EXTRA_FIGHTER_BLUEPRINTS.map((bp) => bp.id),
];

const BASE_FIGHTER_SPECS: Record<string, FighterSpec> = {
  kai: {
    id: 'kai',
    name: 'KAI',
    gender: 'male',
    archetype: 'Rushdown',
    specialStyle: 'rush',
    specialName: 'Azure Rush',
    specialSummary: 'Blazing dash flurry',
    accent: '#06b6d4',
    accentLight: '#67e8f9',
    accentDark: '#0e7490',
    secondary: '#1e293b',
    maxHp: 960,
    walkSpeed: 405,
    backWalkSpeed: 315,
    jumpVelocity: -840,
    gravity: 2300,
    bodyWidth: 74,
    standHeight: 162,
    crouchHeight: 108,
    scale: 1,
    stats: { speed: 5, power: 3, range: 3, defense: 3 },
    attacks: {
      light: {
        id: 'light',
        label: 'SNAP JAB',
        windup: 0.055,
        active: 0.09,
        recovery: 0.125,
        damage: 48,
        chipDamage: 6,
        meterGainAttacker: 10,
        meterGainDefender: 7,
        meterCost: 0,
        knockbackX: 165,
        knockbackY: 0,
        hitstop: 0.032,
        hitstun: 0.25,
        blockstun: 0.14,
        hitLevel: 'mid',
        rangeX: 40,
        offsetY: 42,
        width: 82,
        height: 36,
        lungeSpeed: 120,
        shake: 0.18,
      },
      heavy: {
        id: 'heavy',
        label: 'CYCLONE KICK',
        windup: 0.11,
        active: 0.12,
        recovery: 0.21,
        damage: 108,
        chipDamage: 16,
        meterGainAttacker: 16,
        meterGainDefender: 11,
        meterCost: 0,
        knockbackX: 390,
        knockbackY: -220,
        hitstop: 0.062,
        hitstun: 0.42,
        blockstun: 0.22,
        hitLevel: 'mid',
        rangeX: 46,
        offsetY: 36,
        width: 102,
        height: 46,
        lungeSpeed: 210,
        shake: 0.45,
      },
      special: {
        id: 'special',
        label: 'AZURE RUSH',
        windup: 0.09,
        active: 0.28,
        recovery: 0.24,
        damage: 165,
        chipDamage: 28,
        meterGainAttacker: 0,
        meterGainDefender: 16,
        meterCost: SPECIAL_METER_COST,
        knockbackX: 520,
        knockbackY: -330,
        hitstop: 0.075,
        hitstun: 0.56,
        blockstun: 0.28,
        hitLevel: 'mid',
        rangeX: 32,
        offsetY: 32,
        width: 110,
        height: 70,
        lungeSpeed: 760,
        shake: 0.72,
      },
    },
  },
  vex: {
    id: 'vex',
    name: 'VEX',
    gender: 'male',
    archetype: 'Balanced',
    specialStyle: 'projectile',
    specialName: 'Crimson Surge',
    specialSummary: 'Energy wave projectile',
    accent: '#ef4444',
    accentLight: '#fca5a5',
    accentDark: '#991b1b',
    secondary: '#18181b',
    maxHp: 1000,
    walkSpeed: 335,
    backWalkSpeed: 265,
    jumpVelocity: -805,
    gravity: 2250,
    bodyWidth: 78,
    standHeight: 168,
    crouchHeight: 112,
    scale: 1.03,
    stats: { speed: 4, power: 4, range: 5, defense: 4 },
    attacks: {
      light: {
        id: 'light',
        label: 'IRON PALM',
        windup: 0.068,
        active: 0.095,
        recovery: 0.145,
        damage: 56,
        chipDamage: 8,
        meterGainAttacker: 10,
        meterGainDefender: 7,
        meterCost: 0,
        knockbackX: 190,
        knockbackY: 0,
        hitstop: 0.036,
        hitstun: 0.27,
        blockstun: 0.15,
        hitLevel: 'mid',
        rangeX: 44,
        offsetY: 46,
        width: 88,
        height: 36,
        lungeSpeed: 90,
        shake: 0.2,
      },
      heavy: {
        id: 'heavy',
        label: 'SCARLET BREAK',
        windup: 0.135,
        active: 0.125,
        recovery: 0.23,
        damage: 126,
        chipDamage: 20,
        meterGainAttacker: 17,
        meterGainDefender: 12,
        meterCost: 0,
        knockbackX: 420,
        knockbackY: -260,
        hitstop: 0.068,
        hitstun: 0.45,
        blockstun: 0.24,
        hitLevel: 'mid',
        rangeX: 52,
        offsetY: 38,
        width: 108,
        height: 48,
        lungeSpeed: 150,
        shake: 0.52,
      },
      special: {
        id: 'special',
        label: 'CRIMSON SURGE',
        windup: 0.15,
        active: 0.14,
        recovery: 0.26,
        damage: 155,
        chipDamage: 26,
        meterGainAttacker: 0,
        meterGainDefender: 14,
        meterCost: SPECIAL_METER_COST,
        knockbackX: 440,
        knockbackY: -180,
        hitstop: 0.07,
        hitstun: 0.46,
        blockstun: 0.24,
        hitLevel: 'mid',
        rangeX: 56,
        offsetY: 44,
        width: 60,
        height: 60,
        lungeSpeed: -60,
        shake: 0.55,
      },
    },
  },
  titan: {
    id: 'titan',
    name: 'TITAN',
    gender: 'male',
    archetype: 'Heavy',
    specialStyle: 'quake',
    specialName: 'Aegis Quake',
    specialSummary: 'Shockwave armor slam',
    accent: '#f59e0b',
    accentLight: '#fde68a',
    accentDark: '#b45309',
    secondary: '#27272a',
    maxHp: 1180,
    walkSpeed: 245,
    backWalkSpeed: 205,
    jumpVelocity: -735,
    gravity: 2400,
    bodyWidth: 96,
    standHeight: 184,
    crouchHeight: 126,
    scale: 1.14,
    stats: { speed: 2, power: 5, range: 4, defense: 5 },
    attacks: {
      light: {
        id: 'light',
        label: 'GAUNTLET HOOK',
        windup: 0.09,
        active: 0.11,
        recovery: 0.18,
        damage: 78,
        chipDamage: 12,
        meterGainAttacker: 11,
        meterGainDefender: 8,
        meterCost: 0,
        knockbackX: 250,
        knockbackY: 0,
        hitstop: 0.048,
        hitstun: 0.3,
        blockstun: 0.18,
        hitLevel: 'mid',
        rangeX: 48,
        offsetY: 50,
        width: 102,
        height: 44,
        lungeSpeed: 70,
        shake: 0.3,
      },
      heavy: {
        id: 'heavy',
        label: 'ANVIL CRUSHER',
        windup: 0.185,
        active: 0.14,
        recovery: 0.28,
        damage: 168,
        chipDamage: 28,
        meterGainAttacker: 20,
        meterGainDefender: 14,
        meterCost: 0,
        knockbackX: 580,
        knockbackY: -360,
        hitstop: 0.082,
        hitstun: 0.56,
        blockstun: 0.28,
        hitLevel: 'mid',
        rangeX: 56,
        offsetY: 42,
        width: 128,
        height: 58,
        lungeSpeed: 130,
        shake: 0.72,
      },
      special: {
        id: 'special',
        label: 'AEGIS QUAKE',
        windup: 0.18,
        active: 0.2,
        recovery: 0.3,
        damage: 210,
        chipDamage: 36,
        meterGainAttacker: 0,
        meterGainDefender: 18,
        meterCost: SPECIAL_METER_COST,
        knockbackX: 640,
        knockbackY: -470,
        hitstop: 0.092,
        hitstun: 0.68,
        blockstun: 0.32,
        hitLevel: 'low',
        rangeX: 20,
        offsetY: 100,
        width: 225,
        height: 92,
        lungeSpeed: 110,
        shake: 0.92,
      },
    },
  },
};

export const FIGHTER_SPECS: Record<FighterId, FighterSpec> = {
  ...BASE_FIGHTER_SPECS,
  ...buildExtraFighterSpecs(),
};

export interface PlayerInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  light: boolean;
  heavy: boolean;
  special: boolean;
  // Edge triggers (single-frame press intents)
  upPressed?: boolean;
  lightPressed?: boolean;
  heavyPressed?: boolean;
  specialPressed?: boolean;
}

export const EMPTY_INPUT: PlayerInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  light: false,
  heavy: false,
  special: false,
};

export interface FighterState {
  playerIndex: 0 | 1;
  id: FighterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  displayHp: number;
  maxHp: number;
  meter: number;
  roundsWon: number;
  action: FighterAction;
  actionTimer: number;
  activeAttack: AttackSpec | null;
  attackHasHit: boolean;
  attackSpawnedProjectile: boolean;
  attackHitCount: number;
  comboCount: number;
  comboTimer: number;
  hitFlashTimer: number;
  stunTimer: number;
  invulnTimer: number;
  walkCycle: number;
  animTime: number;
  squashX: number;
  squashY: number;
  grounded: boolean;
  bufferedAction: 'light' | 'heavy' | 'special' | 'jump' | null;
  bufferTimer: number;
  chainWindow: boolean;
  koVelocityAngle: number;
  scarfTrail: Array<{ x: number; y: number }>;
  // Match stats
  totalDamageDealt: number;
  maxCombo: number;
  hitsLanded: number;
  blocksLanded: number;
  specialsUsed: number;
}

export interface Projectile {
  id: number;
  owner: 0 | 1;
  fighterId: FighterId;
  x: number;
  y: number;
  vx: number;
  radius: number;
  damage: number;
  chipDamage: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitstun: number;
  blockstun: number;
  life: number;
  maxLife: number;
  color: string;
  colorLight: string;
  active: boolean;
}

export type GameEventType =
  | 'round_start'
  | 'fight'
  | 'hit'
  | 'heavy_hit'
  | 'block'
  | 'special'
  | 'projectile_spawn'
  | 'shockwave'
  | 'jump'
  | 'land'
  | 'ko'
  | 'time_over'
  | 'victory';

export interface GameEvent {
  type: GameEventType;
  x?: number;
  y?: number;
  value?: number;
  text?: string;
  color?: string;
  playerIndex?: 0 | 1;
  intensity?: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface MatchModifiers {
  roundsToWin?: number;
  p1HpOverride?: number;
  p1MaxHpMult?: number;
  p1DamageMult?: number;
  p1SpeedMult?: number;
  p1MeterGainMult?: number;
  p2MaxHpMult?: number;
  p2DamageMult?: number;
  modeLabel?: string;
}

export interface MatchStats {
  winnerIndex: 0 | 1;
  winnerId: FighterId;
  loserId: FighterId;
  mode: GameMode;
  roundsP1: number;
  roundsP2: number;
  damageP1: number;
  damageP2: number;
  maxComboP1: number;
  maxComboP2: number;
  specialsP1: number;
  specialsP2: number;
  totalTime: number;
  score: number;
  perfectRound: boolean;
}

export interface MatchState {
  mode: GameMode;
  aiDifficulty: AIDifficulty;
  roundsToWin: number;
  modeLabel: string;
  modifiers: MatchModifiers;
  round: number;
  phase: MatchPhase;
  phaseTimer: number;
  roundTimer: number;
  timeScale: number;
  koZoom: number;
  koFocusX: number;
  koFocusY: number;
  hitstopTimer: number;
  shakeTrauma: number;
  shakeX: number;
  shakeY: number;
  flashAlpha: number;
  flashColor: string;
  winnerIndex: 0 | 1 | null;
  roundWinnerIndex: 0 | 1 | null;
  roundBannerText: string;
  roundBannerSub: string;
  fighters: [FighterState, FighterState];
  projectiles: Projectile[];
  floatingTexts: FloatingText[];
  nextEntityId: number;
  elapsed: number;
  perfectAchieved: boolean;
  matchStats: MatchStats | null;
  rngState: number;
}

export type CareerUpgradeKey = 'strike' | 'vitality' | 'agility';

export interface SavedCareerData {
  playerId: FighterId;
  boutIndex: number; // 0..9 (10 total bouts; 10 = champion complete)
  opponents: FighterId[];
  credits: number;
  wins: number;
  losses: number;
  upgrades: Record<CareerUpgradeKey, number>;
  champion: boolean;
}

export interface PlayerProgress {
  winStreak: number;
  bestStreak: number;
  highScore: number;
  totalWins: number;
  totalMatches: number;
  totalKOs: number;
  tournamentsWon: number;
  bestDeathWave: number;
  careerTitlesWon: number;
  savedCareer: SavedCareerData | null;
  muted: boolean;
  crtEnabled: boolean;
}
