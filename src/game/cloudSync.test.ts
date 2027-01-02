import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOUD_LIMITS,
  buildCloudUserFields,
  cloudFieldsToProgress,
  mergePlayerProgress,
} from './cloudSync';
import { DEFAULT_PROGRESS } from './storage';
import { PlayerProgress } from './types';

test('cloudSync: buildCloudUserFields clamps values and sanitizes strings to blueprint bounds', () => {
  const dirtyProgress: PlayerProgress = {
    winStreak: -5,
    bestStreak: 999999999,
    highScore: 123456.8,
    totalWins: 10,
    totalMatches: 20,
    totalKOs: 30,
    tournamentsWon: 2,
    bestDeathWave: 7,
    careerTitlesWon: 1,
    muted: true,
    crtEnabled: true,
    savedCareer: {
      playerId: 'kai',
      boutIndex: 99,
      opponents: Array.from({ length: 15 }, (_, i) => (i === 0 ? 'bad id!' : 'vex')),
      credits: 500,
      wins: 3,
      losses: 1,
      upgrades: { strike: 9, vitality: -2, agility: 3 },
      champion: false,
    },
  };

  const fields = buildCloudUserFields(
    {
      uid: 'u_123',
      email: 'player@gmail.com',
      displayName: 'X'.repeat(200),
      photoURL: 'https://example.com/' + 'a'.repeat(600),
    },
    dirtyProgress
  );

  assert.equal(fields.winStreak, 0);
  assert.equal(fields.bestStreak, CLOUD_LIMITS.WIN_STREAK_MAX);
  assert.equal(fields.highScore, 123456);
  assert.equal(fields.displayName.length, CLOUD_LIMITS.DISPLAY_NAME_MAX);
  assert.equal(fields.photoURL.length, CLOUD_LIMITS.PHOTO_URL_MAX);
  assert.equal(fields.savedCareerBoutIndex, CLOUD_LIMITS.BOUT_INDEX_MAX);
  assert.equal(fields.savedCareerStrike, CLOUD_LIMITS.UPGRADE_MAX);
  assert.equal(fields.savedCareerVitality, 0);
  assert.equal(fields.savedCareerAgility, 3);
  assert.ok(fields.savedCareerOpponents.length <= CLOUD_LIMITS.OPPONENTS_MAX);
  assert.ok(!fields.savedCareerOpponents.includes('bad id!'));
});

test('cloudSync: round-trips saved career and merges best local/cloud records', () => {
  const local: PlayerProgress = {
    ...DEFAULT_PROGRESS,
    bestStreak: 8,
    highScore: 5000,
    totalWins: 12,
    totalMatches: 20,
    bestDeathWave: 4,
    savedCareer: {
      playerId: 'kai',
      boutIndex: 2,
      opponents: ['vex', 'titan'],
      credits: 150,
      wins: 2,
      losses: 0,
      upgrades: { strike: 1, vitality: 0, agility: 0 },
      champion: false,
    },
  };

  const cloudFields = buildCloudUserFields(
    { uid: 'u1', email: 'a@gmail.com', displayName: 'Ace' },
    {
      ...DEFAULT_PROGRESS,
      bestStreak: 5,
      highScore: 9500,
      totalWins: 18,
      totalMatches: 25,
      tournamentsWon: 1,
      bestDeathWave: 6,
      careerTitlesWon: 1,
      muted: true,
      savedCareer: {
        playerId: 'vex',
        boutIndex: 5,
        opponents: ['kai', 'titan'],
        credits: 400,
        wins: 5,
        losses: 1,
        upgrades: { strike: 2, vitality: 1, agility: 1 },
        champion: false,
      },
    }
  );

  const cloud = cloudFieldsToProgress(cloudFields as unknown as Record<string, unknown>);
  const merged = mergePlayerProgress(local, cloud);

  assert.equal(merged.bestStreak, 8);
  assert.equal(merged.highScore, 9500);
  assert.equal(merged.totalWins, 18);
  assert.equal(merged.totalMatches, 25);
  assert.equal(merged.tournamentsWon, 1);
  assert.equal(merged.bestDeathWave, 6);
  assert.equal(merged.careerTitlesWon, 1);
  assert.equal(merged.muted, true);
  assert.equal(merged.savedCareer?.playerId, 'vex');
  assert.equal(merged.savedCareer?.boutIndex, 5);
});
