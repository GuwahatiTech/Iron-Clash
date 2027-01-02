import { FIGHTER_ROSTER, FighterId, PlayerProgress, SavedCareerData } from './types';

// Exact schema bounds matching firebase-blueprint.json
export const CLOUD_LIMITS = {
  OWNER_ID_MAX: 128,
  EMAIL_MAX: 254,
  DISPLAY_NAME_MAX: 80,
  PHOTO_URL_MAX: 512,
  PLAYER_ID_MAX: 32,
  OPPONENTS_MAX: 10,
  WIN_STREAK_MAX: 1000000,
  HIGH_SCORE_MAX: 1000000000,
  TOTAL_WINS_MAX: 1000000,
  TOTAL_MATCHES_MAX: 1000000,
  TOTAL_KOS_MAX: 10000000,
  TOURNAMENTS_WON_MAX: 100000,
  DEATH_WAVE_MAX: 100000,
  CAREER_TITLES_MAX: 100000,
  BOUT_INDEX_MAX: 10,
  CAREER_CREDITS_MAX: 10000000,
  CAREER_RECORD_MAX: 100000,
  UPGRADE_MAX: 5,
} as const;

export interface CloudUserPayloadFields {
  ownerId: string;
  email: string;
  displayName: string;
  photoURL: string;
  winStreak: number;
  bestStreak: number;
  highScore: number;
  totalWins: number;
  totalMatches: number;
  totalKOs: number;
  tournamentsWon: number;
  bestDeathWave: number;
  careerTitlesWon: number;
  muted: boolean;
  crtEnabled: boolean;
  hasSavedCareer: boolean;
  savedCareerPlayerId: string;
  savedCareerBoutIndex: number;
  savedCareerOpponents: string[];
  savedCareerCredits: number;
  savedCareerWins: number;
  savedCareerLosses: number;
  savedCareerStrike: number;
  savedCareerVitality: number;
  savedCareerAgility: number;
  savedCareerChampion: boolean;
}

const ID_SANITIZE_RE = /^[a-zA-Z0-9_\-]*$/;
const VALID_FIGHTER_SET = new Set<string>(FIGHTER_ROSTER);

function clampInt(val: unknown, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(max, Math.floor(val)));
}

function sanitizeIdString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.slice(0, maxLen);
  return ID_SANITIZE_RE.test(trimmed) ? trimmed : '';
}

export function buildCloudUserFields(
  user: { uid: string; email: string; displayName?: string | null; photoURL?: string | null },
  progress: PlayerProgress
): CloudUserPayloadFields {
  const career = progress.savedCareer;
  const hasSavedCareer = Boolean(career && Array.isArray(career.opponents) && career.opponents.length > 0);
  const opponents = hasSavedCareer
    ? career!.opponents
        .slice(0, CLOUD_LIMITS.OPPONENTS_MAX)
        .map((id) => sanitizeIdString(id, CLOUD_LIMITS.PLAYER_ID_MAX))
        .filter((id) => id.length > 0)
    : [];

  return {
    ownerId: user.uid.slice(0, CLOUD_LIMITS.OWNER_ID_MAX),
    email: user.email.trim().slice(0, CLOUD_LIMITS.EMAIL_MAX),
    displayName: (user.displayName ?? user.email.split('@')[0] ?? 'FIGHTER')
      .trim()
      .slice(0, CLOUD_LIMITS.DISPLAY_NAME_MAX),
    photoURL: (user.photoURL ?? '').trim().slice(0, CLOUD_LIMITS.PHOTO_URL_MAX),
    winStreak: clampInt(progress.winStreak, CLOUD_LIMITS.WIN_STREAK_MAX),
    bestStreak: clampInt(progress.bestStreak, CLOUD_LIMITS.WIN_STREAK_MAX),
    highScore: clampInt(progress.highScore, CLOUD_LIMITS.HIGH_SCORE_MAX),
    totalWins: clampInt(progress.totalWins, CLOUD_LIMITS.TOTAL_WINS_MAX),
    totalMatches: clampInt(progress.totalMatches, CLOUD_LIMITS.TOTAL_MATCHES_MAX),
    totalKOs: clampInt(progress.totalKOs, CLOUD_LIMITS.TOTAL_KOS_MAX),
    tournamentsWon: clampInt(progress.tournamentsWon, CLOUD_LIMITS.TOURNAMENTS_WON_MAX),
    bestDeathWave: clampInt(progress.bestDeathWave, CLOUD_LIMITS.DEATH_WAVE_MAX),
    careerTitlesWon: clampInt(progress.careerTitlesWon, CLOUD_LIMITS.CAREER_TITLES_MAX),
    muted: Boolean(progress.muted),
    crtEnabled: Boolean(progress.crtEnabled),
    hasSavedCareer: hasSavedCareer && opponents.length > 0,
    savedCareerPlayerId: hasSavedCareer
      ? sanitizeIdString(career!.playerId, CLOUD_LIMITS.PLAYER_ID_MAX)
      : '',
    savedCareerBoutIndex: hasSavedCareer
      ? clampInt(career!.boutIndex, CLOUD_LIMITS.BOUT_INDEX_MAX)
      : 0,
    savedCareerOpponents: opponents,
    savedCareerCredits: hasSavedCareer
      ? clampInt(career!.credits, CLOUD_LIMITS.CAREER_CREDITS_MAX)
      : 0,
    savedCareerWins: hasSavedCareer ? clampInt(career!.wins, CLOUD_LIMITS.CAREER_RECORD_MAX) : 0,
    savedCareerLosses: hasSavedCareer
      ? clampInt(career!.losses, CLOUD_LIMITS.CAREER_RECORD_MAX)
      : 0,
    savedCareerStrike: hasSavedCareer
      ? clampInt(career!.upgrades?.strike, CLOUD_LIMITS.UPGRADE_MAX)
      : 0,
    savedCareerVitality: hasSavedCareer
      ? clampInt(career!.upgrades?.vitality, CLOUD_LIMITS.UPGRADE_MAX)
      : 0,
    savedCareerAgility: hasSavedCareer
      ? clampInt(career!.upgrades?.agility, CLOUD_LIMITS.UPGRADE_MAX)
      : 0,
    savedCareerChampion: hasSavedCareer ? Boolean(career!.champion) : false,
  };
}

export function cloudFieldsToProgress(data: Record<string, unknown>): PlayerProgress {
  const hasSavedCareer = data.hasSavedCareer === true;
  const rawPlayerId = typeof data.savedCareerPlayerId === 'string' ? data.savedCareerPlayerId : '';
  const rawOpps = Array.isArray(data.savedCareerOpponents)
    ? data.savedCareerOpponents.filter(
        (id): id is FighterId => typeof id === 'string' && VALID_FIGHTER_SET.has(id)
      )
    : [];

  let savedCareer: SavedCareerData | null = null;
  if (hasSavedCareer && VALID_FIGHTER_SET.has(rawPlayerId) && rawOpps.length > 0) {
    savedCareer = {
      playerId: rawPlayerId as FighterId,
      boutIndex: clampInt(data.savedCareerBoutIndex, CLOUD_LIMITS.BOUT_INDEX_MAX),
      opponents: rawOpps.slice(0, CLOUD_LIMITS.OPPONENTS_MAX),
      credits: clampInt(data.savedCareerCredits, CLOUD_LIMITS.CAREER_CREDITS_MAX),
      wins: clampInt(data.savedCareerWins, CLOUD_LIMITS.CAREER_RECORD_MAX),
      losses: clampInt(data.savedCareerLosses, CLOUD_LIMITS.CAREER_RECORD_MAX),
      upgrades: {
        strike: clampInt(data.savedCareerStrike, CLOUD_LIMITS.UPGRADE_MAX),
        vitality: clampInt(data.savedCareerVitality, CLOUD_LIMITS.UPGRADE_MAX),
        agility: clampInt(data.savedCareerAgility, CLOUD_LIMITS.UPGRADE_MAX),
      },
      champion: data.savedCareerChampion === true,
    };
  }

  return {
    winStreak: clampInt(data.winStreak, CLOUD_LIMITS.WIN_STREAK_MAX),
    bestStreak: clampInt(data.bestStreak, CLOUD_LIMITS.WIN_STREAK_MAX),
    highScore: clampInt(data.highScore, CLOUD_LIMITS.HIGH_SCORE_MAX),
    totalWins: clampInt(data.totalWins, CLOUD_LIMITS.TOTAL_WINS_MAX),
    totalMatches: clampInt(data.totalMatches, CLOUD_LIMITS.TOTAL_MATCHES_MAX),
    totalKOs: clampInt(data.totalKOs, CLOUD_LIMITS.TOTAL_KOS_MAX),
    tournamentsWon: clampInt(data.tournamentsWon, CLOUD_LIMITS.TOURNAMENTS_WON_MAX),
    bestDeathWave: clampInt(data.bestDeathWave, CLOUD_LIMITS.DEATH_WAVE_MAX),
    careerTitlesWon: clampInt(data.careerTitlesWon, CLOUD_LIMITS.CAREER_TITLES_MAX),
    savedCareer,
    muted: data.muted === true,
    crtEnabled: data.crtEnabled === true,
  };
}

function pickBetterCareer(
  local: SavedCareerData | null,
  cloud: SavedCareerData | null
): SavedCareerData | null {
  if (!local) return cloud;
  if (!cloud) return local;
  // Prefer the further-along career run (more bouts completed, then total matches played)
  if (cloud.boutIndex !== local.boutIndex) {
    return cloud.boutIndex > local.boutIndex ? cloud : local;
  }
  const cloudTotal = cloud.wins + cloud.losses;
  const localTotal = local.wins + local.losses;
  if (cloudTotal !== localTotal) {
    return cloudTotal > localTotal ? cloud : local;
  }
  return cloud;
}

export function mergePlayerProgress(
  local: PlayerProgress,
  cloud: PlayerProgress
): PlayerProgress {
  return {
    winStreak: Math.max(local.winStreak, cloud.winStreak),
    bestStreak: Math.max(local.bestStreak, cloud.bestStreak),
    highScore: Math.max(local.highScore, cloud.highScore),
    totalWins: Math.max(local.totalWins, cloud.totalWins),
    totalMatches: Math.max(local.totalMatches, cloud.totalMatches),
    totalKOs: Math.max(local.totalKOs, cloud.totalKOs),
    tournamentsWon: Math.max(local.tournamentsWon, cloud.tournamentsWon),
    bestDeathWave: Math.max(local.bestDeathWave, cloud.bestDeathWave),
    careerTitlesWon: Math.max(local.careerTitlesWon, cloud.careerTitlesWon),
    savedCareer: pickBetterCareer(local.savedCareer, cloud.savedCareer),
    muted: cloud.muted,
    crtEnabled: cloud.crtEnabled,
  };
}
