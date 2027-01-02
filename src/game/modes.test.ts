import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREER_TOTAL_BOUTS,
  CAREER_UPGRADE_MAX_LEVEL,
  advanceCareerAfterMatch,
  advanceDeathAfterMatch,
  advanceTournamentAfterMatch,
  createCareerState,
  createDeathState,
  createTournamentState,
  getCareerDifficulty,
  getCareerModifiers,
  getCareerOpponentId,
  getCareerUpgradeCost,
  getCurrentTournamentMatch,
  getDeathDifficulty,
  getDeathModifiers,
  getDeathOpponentId,
  getTournamentDifficulty,
  getTournamentModifiers,
  getTournamentOpponentId,
  purchaseCareerUpgrade,
} from './modes';
import { createMatchState, stepMatch } from './engine';
import { EMPTY_INPUT, MatchStats } from './types';

function makeStats(overrides: Partial<MatchStats> = {}): MatchStats {
  return {
    mode: 'career',
    winnerIndex: 0,
    winnerId: 'kai',
    loserId: 'vex',
    roundsP1: 2,
    roundsP2: 0,
    damageP1: 1000,
    damageP2: 400,
    maxComboP1: 4,
    maxComboP2: 1,
    specialsP1: 1,
    specialsP2: 0,
    totalTime: 45,
    perfectRound: false,
    score: 2500,
    ...overrides,
  };
}

test('career: creates 10 unique opponents excluding player with boss at bout 10', () => {
  const career = createCareerState('kai', 42);
  assert.equal(career.opponents.length, CAREER_TOTAL_BOUTS);
  assert.equal(new Set(career.opponents).size, CAREER_TOTAL_BOUTS);
  assert.ok(!career.opponents.includes('kai'));
  assert.equal(career.opponents[CAREER_TOTAL_BOUTS - 1], 'titan');
  assert.equal(getCareerOpponentId(career), career.opponents[0]);
  assert.equal(getCareerDifficulty(0), 'easy');
  assert.equal(getCareerDifficulty(4), 'normal');
  assert.equal(getCareerDifficulty(9), 'hard');
});

test('career: purchaseCareerUpgrade deducts credits, blocks insufficient funds and max level', () => {
  let career = createCareerState('vex', 7);
  // Cannot buy without credits
  assert.equal(purchaseCareerUpgrade(career, 'strike'), null);

  career = { ...career, credits: 5000 };
  for (let i = 0; i < CAREER_UPGRADE_MAX_LEVEL; i++) {
    const cost = getCareerUpgradeCost(career.upgrades.strike);
    const beforeCredits = career.credits;
    const next = purchaseCareerUpgrade(career, 'strike');
    assert.ok(next);
    assert.equal(next.upgrades.strike, i + 1);
    assert.equal(next.credits, beforeCredits - cost);
    career = next;
  }

  // Maxed out upgrade is blocked
  assert.equal(getCareerUpgradeCost(career.upgrades.strike), Infinity);
  assert.equal(purchaseCareerUpgrade(career, 'strike'), null);

  const mods = getCareerModifiers(career);
  assert.ok((mods.p1DamageMult ?? 1) > 1.25);
});

test('career: loss awards consolation without losing rank, winning bout 10 crowns champion', () => {
  let career = createCareerState('kai', 12);
  const lossRes = advanceCareerAfterMatch(career, false, makeStats({ winnerIndex: 1 }));
  assert.equal(lossRes.career.boutIndex, 0);
  assert.equal(lossRes.career.losses, 1);
  assert.equal(lossRes.creditsEarned, 40);
  assert.equal(lossRes.career.credits, 40);

  career = lossRes.career;
  for (let i = 0; i < CAREER_TOTAL_BOUTS; i++) {
    const winRes = advanceCareerAfterMatch(
      career,
      true,
      makeStats({ perfectRound: i === 0, maxComboP1: 5 })
    );
    assert.ok(winRes.creditsEarned > 100);
    career = winRes.career;
  }
  assert.equal(career.boutIndex, CAREER_TOTAL_BOUTS);
  assert.equal(career.wins, CAREER_TOTAL_BOUTS);
  assert.equal(career.champion, true);
});

test('tournament: 8 unique fighters, progresses QF -> SF -> hard Grand Final -> champion', () => {
  let t = createTournamentState('kai', 'easy', 99);
  const allFighters = t.quarterfinals.flatMap((m) => [m.a, m.b]);
  assert.equal(allFighters.length, 8);
  assert.equal(new Set(allFighters).size, 8);
  assert.equal(t.quarterfinals[0].a, 'kai');
  assert.ok(getCurrentTournamentMatch(t));
  assert.equal(getTournamentOpponentId(t), t.quarterfinals[0].b);
  assert.equal(getTournamentDifficulty(t), 'easy');

  // Win QF -> SF
  t = advanceTournamentAfterMatch(t, true);
  assert.equal(t.status, 'active');
  assert.equal(t.stage, 1);
  assert.equal(getTournamentDifficulty(t), 'normal');
  assert.equal(getTournamentModifiers(t).modeLabel, 'SEMIFINAL');
  assert.ok(t.quarterfinals.every((m) => m.winner !== null));

  // Win SF -> Final (locked to hard)
  t = advanceTournamentAfterMatch(t, true);
  assert.equal(t.status, 'active');
  assert.equal(t.stage, 2);
  assert.equal(getTournamentDifficulty(t), 'hard');
  assert.equal(getTournamentModifiers(t).modeLabel, 'GRAND FINAL');
  assert.ok(t.semifinals.every((m) => m.winner !== null));

  // Win Grand Final -> champion
  t = advanceTournamentAfterMatch(t, true);
  assert.equal(t.status, 'champion');
  assert.equal(t.final.winner, 'kai');
});

test('tournament: losing marks player as eliminated', () => {
  let t = createTournamentState('vex', 'normal', 101);
  t = advanceTournamentAfterMatch(t, false);
  assert.equal(t.status, 'eliminated');
  assert.equal(getCurrentTournamentMatch(t), null);
  assert.equal(getTournamentOpponentId(t), null);
});

test('death mode: sudden death rounds, scaling difficulty, HP carry-over and recovery', () => {
  let d = createDeathState('titan', 55);
  assert.equal(d.wave, 1);
  assert.equal(getDeathDifficulty(1), 'easy');
  assert.equal(getDeathDifficulty(4), 'normal');
  assert.equal(getDeathDifficulty(7), 'hard');

  const w1Mods = getDeathModifiers(d);
  assert.equal(w1Mods.roundsToWin, 1);
  assert.equal(w1Mods.p1HpOverride, undefined);
  assert.notEqual(getDeathOpponentId(d), 'titan');

  // Normal win: +18% recovery capped at maxHp
  d = advanceDeathAfterMatch(d, true, 500, 1000, false, 300);
  assert.equal(d.wave, 2);
  assert.equal(d.kills, 1);
  assert.equal(d.currentHp, 680);
  assert.equal(d.lastHealAmount, 180);

  // Perfect win: +30% recovery capped at maxHp
  d = advanceDeathAfterMatch(d, true, 900, 1000, true, 500);
  assert.equal(d.wave, 3);
  assert.equal(d.currentHp, 1000);
  assert.equal(d.lastHealAmount, 100);

  const w3Mods = getDeathModifiers(d);
  assert.ok((w3Mods.p2DamageMult ?? 1) > (w1Mods.p2DamageMult ?? 1));
  assert.ok((w3Mods.p2MaxHpMult ?? 1) > (w1Mods.p2MaxHpMult ?? 1));

  // Loss ends run
  d = advanceDeathAfterMatch(d, false, 0, 1000, false, 200);
  assert.equal(d.over, true);
  assert.equal(d.currentHp, 0);
});

test('engine: supports sudden-death roundsToWin=1, p1MaxHpMult, and p1HpOverride', () => {
  const state = createMatchState('kai', 'vex', 'death', 123, 'normal', {
    roundsToWin: 1,
    p1MaxHpMult: 1.2,
    p1HpOverride: 450,
    modeLabel: 'WAVE 2 · SUDDEN DEATH',
  });
  const baseMax = createMatchState('kai', 'vex', '1p', 123, 'normal').fighters[0].maxHp;
  assert.equal(state.roundsToWin, 1);
  assert.equal(state.modeLabel, 'WAVE 2 · SUDDEN DEATH');
  assert.equal(state.fighters[0].maxHp, Math.round(baseMax * 1.2));
  assert.equal(state.fighters[0].hp, 450);
  assert.equal(state.roundBannerText, 'SUDDEN DEATH');

  for (let i = 0; i < 60 && state.phase === 'intro'; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.04);
  }
  assert.equal(state.phase, 'fighting');
  state.fighters[1].hp = 0;

  let steps = 0;
  while ((state.phase as string) !== 'match_end' && steps < 400) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 1 / 60);
    steps++;
  }
  assert.equal(state.phase, 'match_end');
  assert.equal(state.fighters[0].roundsWon, 1);
  assert.equal(state.winnerIndex, 0);
});
