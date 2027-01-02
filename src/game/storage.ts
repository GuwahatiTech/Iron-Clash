import { PlayerProgress } from './types';

const STORAGE_KEY = 'iron_clash_progress_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  winStreak: 0,
  bestStreak: 0,
  highScore: 0,
  totalWins: 0,
  totalMatches: 0,
  totalKOs: 0,
  tournamentsWon: 0,
  bestDeathWave: 0,
  careerTitlesWon: 0,
  savedCareer: null,
  muted: false,
  crtEnabled: false,
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      winStreak: typeof parsed.winStreak === 'number' ? parsed.winStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      totalWins: typeof parsed.totalWins === 'number' ? parsed.totalWins : 0,
      totalMatches: typeof parsed.totalMatches === 'number' ? parsed.totalMatches : 0,
      totalKOs: typeof parsed.totalKOs === 'number' ? parsed.totalKOs : 0,
      tournamentsWon: typeof parsed.tournamentsWon === 'number' ? parsed.tournamentsWon : 0,
      bestDeathWave: typeof parsed.bestDeathWave === 'number' ? parsed.bestDeathWave : 0,
      careerTitlesWon: typeof parsed.careerTitlesWon === 'number' ? parsed.careerTitlesWon : 0,
      savedCareer:
        parsed.savedCareer &&
        typeof parsed.savedCareer === 'object' &&
        typeof parsed.savedCareer.playerId === 'string' &&
        Array.isArray(parsed.savedCareer.opponents)
          ? parsed.savedCareer
          : null,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      crtEnabled: typeof parsed.crtEnabled === 'boolean' ? parsed.crtEnabled : false,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

export function recordMatchOutcome(
  current: PlayerProgress,
  p1Won: boolean,
  score: number,
  kosEarned: number
): PlayerProgress {
  const nextStreak = p1Won ? current.winStreak + 1 : 0;
  const updated: PlayerProgress = {
    ...current,
    winStreak: nextStreak,
    bestStreak: Math.max(current.bestStreak, nextStreak),
    highScore: Math.max(current.highScore, p1Won ? score : current.highScore),
    totalWins: current.totalWins + (p1Won ? 1 : 0),
    totalMatches: current.totalMatches + 1,
    totalKOs: current.totalKOs + kosEarned,
  };
  saveProgress(updated);
  return updated;
}
