import {
  AIDifficulty,
  CareerUpgradeKey,
  FIGHTER_ROSTER,
  FighterId,
  MatchModifiers,
  MatchStats,
  SavedCareerData,
} from './types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickUniqueOpponents(excludeId: FighterId, count: number, seed: number): FighterId[] {
  const pool = FIGHTER_ROSTER.filter((id) => id !== excludeId);
  const rand = mulberry32(seed);
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

// ============================================================
// CAREER MODE — 10-Bout Championship Ladder with Upgrades
// ============================================================

export const CAREER_TOTAL_BOUTS = 10;
export const CAREER_UPGRADE_MAX_LEVEL = 5;

export const CAREER_UPGRADE_META: Record<
  CareerUpgradeKey,
  { label: string; statHint: string }
> = {
  strike: { label: 'STRIKE', statHint: '+6% ATK / LV' },
  vitality: { label: 'VITALITY', statHint: '+8% HP / LV' },
  agility: { label: 'AGILITY', statHint: '+5% SPD & METER / LV' },
};

export function createCareerState(playerId: FighterId, seed = Date.now()): SavedCareerData {
  // Always place one iconic boss at Bout 10 (Titan, Vex, or Valkyrie if player chose Titan)
  const bossCandidates: FighterId[] = ['titan', 'valkyrie', 'brutus', 'vex', 'kai'];
  const bossId = bossCandidates.find((id) => id !== playerId) ?? 'titan';
  const randOpponents = pickUniqueOpponents(playerId, CAREER_TOTAL_BOUTS + 2, seed).filter(
    (id) => id !== bossId
  );
  const opponents = [...randOpponents.slice(0, CAREER_TOTAL_BOUTS - 1), bossId];

  return {
    playerId,
    boutIndex: 0,
    opponents,
    credits: 0,
    wins: 0,
    losses: 0,
    upgrades: { strike: 0, vitality: 0, agility: 0 },
    champion: false,
  };
}

export function getCareerUpgradeCost(currentLevel: number): number {
  if (currentLevel >= CAREER_UPGRADE_MAX_LEVEL) return Infinity;
  return 100 + currentLevel * 90;
}

export function purchaseCareerUpgrade(
  career: SavedCareerData,
  key: CareerUpgradeKey
): SavedCareerData | null {
  const lvl = career.upgrades[key];
  const cost = getCareerUpgradeCost(lvl);
  if (lvl >= CAREER_UPGRADE_MAX_LEVEL || career.credits < cost) {
    return null;
  }
  return {
    ...career,
    credits: career.credits - cost,
    upgrades: {
      ...career.upgrades,
      [key]: lvl + 1,
    },
  };
}

export function getCareerOpponentId(career: SavedCareerData): FighterId {
  const idx = Math.min(career.boutIndex, career.opponents.length - 1);
  return career.opponents[idx];
}

export function getCareerDifficulty(boutIndex: number): AIDifficulty {
  if (boutIndex <= 2) return 'easy';
  if (boutIndex <= 6) return 'normal';
  return 'hard';
}

export function getCareerModifiers(career: SavedCareerData): MatchModifiers {
  const boutNum = Math.min(career.boutIndex + 1, CAREER_TOTAL_BOUTS);
  const isBoss = career.boutIndex >= CAREER_TOTAL_BOUTS - 1;
  return {
    roundsToWin: 2,
    p1DamageMult: 1 + career.upgrades.strike * 0.06,
    p1MaxHpMult: 1 + career.upgrades.vitality * 0.08,
    p1SpeedMult: 1 + career.upgrades.agility * 0.05,
    p1MeterGainMult: 1 + career.upgrades.agility * 0.06,
    p2MaxHpMult: isBoss ? 1.18 : 0.94 + career.boutIndex * 0.025,
    p2DamageMult: isBoss ? 1.12 : 0.92 + career.boutIndex * 0.02,
    modeLabel: isBoss ? 'TITLE BOUT' : `BOUT ${boutNum}/${CAREER_TOTAL_BOUTS}`,
  };
}

export function advanceCareerAfterMatch(
  career: SavedCareerData,
  p1Won: boolean,
  stats: MatchStats
): { career: SavedCareerData; creditsEarned: number } {
  if (!p1Won) {
    // Consolation purse so players can still train up if stuck on a tough rank
    const consolation = 40;
    return {
      career: {
        ...career,
        credits: career.credits + consolation,
        losses: career.losses + 1,
      },
      creditsEarned: consolation,
    };
  }

  const perfectBonus = stats.perfectRound ? 60 : 0;
  const comboBonus = Math.min(80, stats.maxComboP1 * 12);
  const creditsEarned = 110 + career.boutIndex * 25 + perfectBonus + comboBonus;
  const nextBout = career.boutIndex + 1;
  const champion = nextBout >= CAREER_TOTAL_BOUTS;

  return {
    career: {
      ...career,
      boutIndex: Math.min(nextBout, CAREER_TOTAL_BOUTS),
      credits: career.credits + creditsEarned,
      wins: career.wins + 1,
      champion: career.champion || champion,
    },
    creditsEarned,
  };
}

// ============================================================
// TOURNAMENT MODE — 8-Fighter Single-Elimination Bracket
// ============================================================

export type TournamentRound = 'quarterfinal' | 'semifinal' | 'final';

export interface TournamentMatch {
  id: string;
  round: TournamentRound;
  a: FighterId | null;
  b: FighterId | null;
  winner: FighterId | null;
  isPlayerMatch: boolean;
}

export interface TournamentState {
  playerId: FighterId;
  baseDifficulty: AIDifficulty;
  quarterfinals: [TournamentMatch, TournamentMatch, TournamentMatch, TournamentMatch];
  semifinals: [TournamentMatch, TournamentMatch];
  final: TournamentMatch;
  stage: 0 | 1 | 2; // 0=QF, 1=SF, 2=Final
  status: 'active' | 'champion' | 'eliminated';
  seed: number;
}

export function createTournamentState(
  playerId: FighterId,
  baseDifficulty: AIDifficulty = 'normal',
  seed = Date.now()
): TournamentState {
  const opps = pickUniqueOpponents(playerId, 7, seed);
  // Seed player into Quarterfinal 0 Slot A so bracket flows cleanly left-to-right
  const quarterfinals: [TournamentMatch, TournamentMatch, TournamentMatch, TournamentMatch] = [
    { id: 'qf0', round: 'quarterfinal', a: playerId, b: opps[0], winner: null, isPlayerMatch: true },
    { id: 'qf1', round: 'quarterfinal', a: opps[1], b: opps[2], winner: null, isPlayerMatch: false },
    { id: 'qf2', round: 'quarterfinal', a: opps[3], b: opps[4], winner: null, isPlayerMatch: false },
    { id: 'qf3', round: 'quarterfinal', a: opps[5], b: opps[6], winner: null, isPlayerMatch: false },
  ];
  const semifinals: [TournamentMatch, TournamentMatch] = [
    { id: 'sf0', round: 'semifinal', a: null, b: null, winner: null, isPlayerMatch: false },
    { id: 'sf1', round: 'semifinal', a: null, b: null, winner: null, isPlayerMatch: false },
  ];
  const final: TournamentMatch = {
    id: 'f0',
    round: 'final',
    a: null,
    b: null,
    winner: null,
    isPlayerMatch: false,
  };

  return {
    playerId,
    baseDifficulty,
    quarterfinals,
    semifinals,
    final,
    stage: 0,
    status: 'active',
    seed: seed >>> 0,
  };
}

export function getCurrentTournamentMatch(t: TournamentState): TournamentMatch | null {
  if (t.status !== 'active') return null;
  if (t.stage === 0) return t.quarterfinals.find((m) => m.isPlayerMatch && !m.winner) ?? null;
  if (t.stage === 1) return t.semifinals.find((m) => m.isPlayerMatch && !m.winner) ?? null;
  return !t.final.winner && t.final.isPlayerMatch ? t.final : null;
}

export function getTournamentOpponentId(t: TournamentState): FighterId | null {
  const m = getCurrentTournamentMatch(t);
  if (!m || !m.a || !m.b) return null;
  return m.a === t.playerId ? m.b : m.a;
}

export function getTournamentDifficulty(t: TournamentState): AIDifficulty {
  if (t.stage === 2) return 'hard';
  if (t.stage === 1) return t.baseDifficulty === 'easy' ? 'normal' : t.baseDifficulty;
  return t.baseDifficulty;
}

export function getTournamentModifiers(t: TournamentState): MatchModifiers {
  const label = t.stage === 0 ? 'QUARTERFINAL' : t.stage === 1 ? 'SEMIFINAL' : 'GRAND FINAL';
  return {
    roundsToWin: 2,
    p2MaxHpMult: t.stage === 2 ? 1.08 : 1.0,
    p2DamageMult: t.stage === 2 ? 1.05 : 1.0,
    modeLabel: label,
  };
}

function simCpuMatch(a: FighterId, b: FighterId, rand: () => number): FighterId {
  return rand() < 0.5 ? a : b;
}

export function advanceTournamentAfterMatch(t: TournamentState, p1Won: boolean): TournamentState {
  if (t.status !== 'active') return t;
  const rand = mulberry32(t.seed + t.stage * 97 + 13);

  const qf = t.quarterfinals.map((m) => ({ ...m })) as TournamentState['quarterfinals'];
  const sf = t.semifinals.map((m) => ({ ...m })) as TournamentState['semifinals'];
  const fn = { ...t.final };

  if (t.stage === 0) {
    for (const m of qf) {
      if (m.isPlayerMatch && m.a && m.b) {
        m.winner = p1Won ? t.playerId : m.a === t.playerId ? m.b : m.a;
      } else if (!m.winner && m.a && m.b) {
        m.winner = simCpuMatch(m.a, m.b, rand);
      }
    }
    sf[0].a = qf[0].winner;
    sf[0].b = qf[1].winner;
    sf[0].isPlayerMatch = sf[0].a === t.playerId || sf[0].b === t.playerId;
    sf[1].a = qf[2].winner;
    sf[1].b = qf[3].winner;
    sf[1].isPlayerMatch = sf[1].a === t.playerId || sf[1].b === t.playerId;

    return {
      ...t,
      quarterfinals: qf,
      semifinals: sf,
      final: fn,
      stage: p1Won ? 1 : 0,
      status: p1Won ? 'active' : 'eliminated',
    };
  }

  if (t.stage === 1) {
    for (const m of sf) {
      if (m.isPlayerMatch && m.a && m.b) {
        m.winner = p1Won ? t.playerId : m.a === t.playerId ? m.b : m.a;
      } else if (!m.winner && m.a && m.b) {
        m.winner = simCpuMatch(m.a, m.b, rand);
      }
    }
    fn.a = sf[0].winner;
    fn.b = sf[1].winner;
    fn.isPlayerMatch = fn.a === t.playerId || fn.b === t.playerId;

    return {
      ...t,
      quarterfinals: qf,
      semifinals: sf,
      final: fn,
      stage: p1Won ? 2 : 1,
      status: p1Won ? 'active' : 'eliminated',
    };
  }

  // Grand Final
  if (fn.a && fn.b) {
    fn.winner = p1Won ? t.playerId : fn.a === t.playerId ? fn.b : fn.a;
  }
  return {
    ...t,
    quarterfinals: qf,
    semifinals: sf,
    final: fn,
    stage: 2,
    status: p1Won ? 'champion' : 'eliminated',
  };
}

// ============================================================
// DEATH MODE — 1-Round Sudden-Death Endless Survival Gauntlet
// ============================================================

export interface DeathModeState {
  playerId: FighterId;
  wave: number; // 1-indexed
  kills: number;
  currentHp: number | null; // null on Wave 1 (full HP)
  lastHealAmount: number;
  totalScore: number;
  queue: FighterId[];
  seed: number;
  over: boolean;
}

export function createDeathState(playerId: FighterId, seed = Date.now()): DeathModeState {
  return {
    playerId,
    wave: 1,
    kills: 0,
    currentHp: null,
    lastHealAmount: 0,
    totalScore: 0,
    queue: pickUniqueOpponents(playerId, FIGHTER_ROSTER.length - 1, seed),
    seed: seed >>> 0,
    over: false,
  };
}

export function getDeathOpponentId(d: DeathModeState): FighterId {
  return d.queue[(d.wave - 1) % d.queue.length];
}

export function getDeathDifficulty(wave: number): AIDifficulty {
  if (wave <= 2) return 'easy';
  if (wave <= 5) return 'normal';
  return 'hard';
}

export function getDeathModifiers(d: DeathModeState): MatchModifiers {
  const waveScale = Math.max(0, d.wave - 1);
  return {
    roundsToWin: 1, // Sudden death: ONE round only!
    p1HpOverride: d.currentHp ?? undefined,
    p2DamageMult: 1 + Math.min(0.65, waveScale * 0.05),
    p2MaxHpMult: 0.9 + Math.min(0.45, waveScale * 0.035),
    modeLabel: `WAVE ${d.wave} · SUDDEN DEATH`,
  };
}

export function advanceDeathAfterMatch(
  d: DeathModeState,
  p1Won: boolean,
  remainingHp: number,
  maxHp: number,
  perfectRound: boolean,
  waveScore: number
): DeathModeState {
  if (!p1Won) {
    return {
      ...d,
      currentHp: 0,
      lastHealAmount: 0,
      totalScore: d.totalScore + Math.round(waveScore * 0.5),
      over: true,
    };
  }

  // Carry remaining HP forward with a small recovery reward
  const healPct = perfectRound ? 0.3 : 0.18;
  const heal = Math.round(maxHp * healPct);
  const nextHp = Math.min(maxHp, Math.max(1, Math.round(remainingHp)) + heal);
  const actualHeal = Math.max(0, nextHp - Math.round(remainingHp));

  return {
    ...d,
    wave: d.wave + 1,
    kills: d.kills + 1,
    currentHp: nextHp,
    lastHealAmount: actualHeal,
    totalScore: d.totalScore + waveScore + d.wave * 250,
    over: false,
  };
}
