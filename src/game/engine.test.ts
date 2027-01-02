import test from 'node:test';
import assert from 'node:assert/strict';
import { ATTACK_BUFFER_WINDOW, createMatchState, getHurtbox, stepMatch } from './engine';
import { AI_PROFILES, computeAIInput, createAIController } from './ai';
import fs from 'node:fs';
import path from 'node:path';
import { getFighterFrameIndex, getFighterSpriteSheetPath } from './spriteSheets';
import { EXTRA_APPEARANCES } from './rosterData';
import {
  EMPTY_INPUT,
  FIGHTER_ROSTER,
  FIGHTER_SPECS,
  GROUND_Y,
  ROUNDS_TO_WIN,
  SPECIAL_METER_COST,
  STAGE_LEFT,
  STAGE_RIGHT,
} from './types';

function skipIntro(state: ReturnType<typeof createMatchState>): void {
  for (let i = 0; i < 60 && state.phase === 'intro'; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.04);
  }
  assert.equal(state.phase, 'fighting');
}

test('match initializes in intro phase and transitions to fighting after countdown', () => {
  const state = createMatchState('kai', 'vex', '1p');
  assert.equal(state.phase, 'intro');
  assert.equal(state.round, 1);
  assert.equal(state.fighters[0].hp, FIGHTER_SPECS.kai.maxHp);
  assert.equal(state.fighters[1].hp, FIGHTER_SPECS.vex.maxHp);
  skipIntro(state);
  assert.equal(state.phase, 'fighting');
  assert.equal(state.roundBannerText, '');
});

test('movement respects stage walls and jumping returns fighter to ground', () => {
  const state = createMatchState('kai', 'titan', '2p');
  skipIntro(state);

  // Move P1 far left to test wall clamp
  for (let i = 0; i < 80; i++) {
    stepMatch(state, { ...EMPTY_INPUT, left: true }, EMPTY_INPUT, 0.03);
  }
  assert.equal(state.fighters[0].x, STAGE_LEFT);

  // Move P2 far right to test right wall clamp
  for (let i = 0; i < 120; i++) {
    stepMatch(state, EMPTY_INPUT, { ...EMPTY_INPUT, right: true }, 0.03);
  }
  assert.equal(state.fighters[1].x, STAGE_RIGHT);

  // Jump P1 and confirm airborne then grounded
  stepMatch(state, { ...EMPTY_INPUT, up: true, upPressed: true }, EMPTY_INPUT, 0.016);
  assert.equal(state.fighters[0].grounded, false);
  assert.ok(state.fighters[0].y < GROUND_Y);

  for (let i = 0; i < 60; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.03);
  }
  assert.equal(state.fighters[0].grounded, true);
  assert.equal(state.fighters[0].y, GROUND_Y);
});

test('melee attack deals damage, triggers hitstop, builds meter, and increments combo', () => {
  const state = createMatchState('kai', 'vex', '2p');
  skipIntro(state);

  // Position fighters close enough for KAI light punch
  state.fighters[0].x = 500;
  state.fighters[1].x = 578;
  const startHp = state.fighters[1].hp;
  const startMeter = state.fighters[0].meter;

  // Trigger light attack
  stepMatch(state, { ...EMPTY_INPUT, light: true, lightPressed: true }, EMPTY_INPUT, 0.016);
  let sawHitEvent = false;
  for (let i = 0; i < 15; i++) {
    const events = stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.02);
    if (events.some((e) => e.type === 'hit')) {
      sawHitEvent = true;
    }
  }

  assert.equal(sawHitEvent, true);
  assert.ok(state.fighters[1].hp < startHp, 'defender should lose HP');
  assert.ok(state.fighters[0].meter > startMeter, 'attacker should gain meter');
  assert.equal(state.fighters[0].comboCount, 1);

  // Chain into heavy attack for 2 hit combo
  stepMatch(state, { ...EMPTY_INPUT, heavy: true, heavyPressed: true }, EMPTY_INPUT, 0.016);
  for (let i = 0; i < 20; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.02);
  }
  assert.ok(state.fighters[0].maxCombo >= 2, 'chained hit should reach at least 2 hit combo');
});

test('blocking reduces damage to chip damage and grants defender meter', () => {
  const state = createMatchState('titan', 'kai', '2p');
  skipIntro(state);

  // Open hit baseline vs blocked hit
  state.fighters[0].x = 500;
  state.fighters[1].x = 590;
  const startHp = state.fighters[1].hp;
  const startDefMeter = state.fighters[1].meter;

  stepMatch(state, { ...EMPTY_INPUT, heavy: true, heavyPressed: true }, { ...EMPTY_INPUT, down: true }, 0.016);
  let blockedEvent = false;
  for (let i = 0; i < 25; i++) {
    const events = stepMatch(state, EMPTY_INPUT, { ...EMPTY_INPUT, down: true }, 0.02);
    if (events.some((e) => e.type === 'block')) blockedEvent = true;
  }

  assert.equal(blockedEvent, true);
  const damageTaken = startHp - state.fighters[1].hp;
  assert.equal(damageTaken, FIGHTER_SPECS.titan.attacks.heavy.chipDamage);
  assert.ok(state.fighters[1].meter > startDefMeter);
});

test('VEX special requires 50 meter and spawns a projectile that hits opponent', () => {
  const state = createMatchState('vex', 'kai', '2p');
  skipIntro(state);

  state.fighters[0].x = 340;
  state.fighters[1].x = 760;

  // Below threshold: special must not fire
  state.fighters[0].meter = 49;
  stepMatch(state, { ...EMPTY_INPUT, special: true, specialPressed: true }, EMPTY_INPUT, 0.016);
  assert.equal(state.fighters[0].activeAttack, null);
  assert.equal(state.projectiles.length, 0);

  // At threshold: special fires and spawns projectile
  state.fighters[0].meter = SPECIAL_METER_COST;
  const startHp = state.fighters[1].hp;
  stepMatch(state, { ...EMPTY_INPUT, special: true, specialPressed: true }, EMPTY_INPUT, 0.016);
  assert.equal(state.fighters[0].meter, 0);

  let spawned = false;
  let hit = false;
  for (let i = 0; i < 65; i++) {
    const events = stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.02);
    if (events.some((e) => e.type === 'projectile_spawn')) spawned = true;
    if (events.some((e) => e.type === 'heavy_hit')) hit = true;
  }
  assert.equal(spawned, true);
  assert.equal(hit, true);
  assert.ok(state.fighters[1].hp < startHp);
});

test('best-of-3 match concludes with matchStats when a fighter reaches 2 round wins', () => {
  const state = createMatchState('titan', 'kai', '1p');
  skipIntro(state);

  // Round 1 KO
  state.fighters[0].x = 500;
  state.fighters[1].x = 590;
  state.fighters[1].hp = 10;
  stepMatch(state, { ...EMPTY_INPUT, light: true, lightPressed: true }, EMPTY_INPUT, 0.016);
  for (let i = 0; i < 120 && state.phase === 'fighting'; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.02);
  }
  assert.equal(state.phase, 'round_end');
  assert.equal(state.fighters[0].roundsWon, 1);

  // Advance through round_end into Round 2 intro -> fighting
  for (let i = 0; i < 180; i++) {
    if ((state.phase as string) === 'fighting') break;
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.03);
  }
  assert.equal(state.round, 2);
  assert.equal(state.phase, 'fighting');

  // Round 2 KO
  state.fighters[0].x = 500;
  state.fighters[1].x = 590;
  state.fighters[1].hp = 10;
  stepMatch(state, { ...EMPTY_INPUT, light: true, lightPressed: true }, EMPTY_INPUT, 0.016);
  for (let i = 0; i < 150 && state.phase !== 'match_end'; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.03);
  }
  assert.equal(state.phase, 'match_end');
  assert.equal(state.fighters[0].roundsWon, ROUNDS_TO_WIN);
  assert.equal(state.winnerIndex, 0);
  assert.ok(state.matchStats !== null);
  assert.equal(state.matchStats!.winnerId, 'titan');
  assert.ok(state.matchStats!.score >= 1000);
});

test('time over awards round to fighter with higher HP percentage', () => {
  const state = createMatchState('kai', 'titan', '2p');
  skipIntro(state);

  state.fighters[0].hp = state.fighters[0].maxHp * 0.8;
  state.fighters[1].hp = state.fighters[1].maxHp * 0.4;
  state.roundTimer = 0.01;

  const events = stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.02);
  assert.equal(state.phase, 'round_end');
  assert.equal(state.roundWinnerIndex, 0);
  assert.ok(events.some((e) => e.type === 'time_over'));
});

test('smart AI closes distance when far and reacts to incoming projectiles', () => {
  const state = createMatchState('vex', 'kai', '1p');
  const ai = createAIController(999);
  skipIntro(state);

  state.fighters[0].x = 200;
  state.fighters[1].x = 1000;
  const moveInput = computeAIInput(state, ai, 1, 0.016);
  assert.equal(moveInput.left, true, 'AI on right side should walk left to close distance');

  // Spawn an incoming projectile heading toward AI
  state.projectiles.push({
    id: 99,
    owner: 0,
    fighterId: 'vex',
    x: 820,
    y: GROUND_Y - 80,
    vx: 650,
    radius: 26,
    damage: 120,
    chipDamage: 20,
    knockbackX: 300,
    knockbackY: -100,
    hitstop: 0.05,
    hitstun: 0.3,
    blockstun: 0.2,
    life: 0,
    maxLife: 2,
    color: '#ef4444',
    colorLight: '#fca5a5',
    active: true,
  });

  const reactInput = computeAIInput(state, ai, 1, 0.016);
  assert.ok(
    ai.mode === 'dodge_projectile' || ai.mode === 'block',
    `AI should dodge or block incoming projectile, got ${ai.mode}`
  );
  assert.ok(reactInput.up || reactInput.right, 'AI reaction should jump or guard back');

  // Crouch hurtbox shrinks properly
  const standBox = getHurtbox(state.fighters[1]);
  state.fighters[1].action = 'crouch';
  const crouchBox = getHurtbox(state.fighters[1]);
  assert.ok(crouchBox.h < standBox.h);
});

test('KO triggers slow-motion timeScale and dramatic camera zoom, then resets next round', () => {
  const state = createMatchState('kai', 'vex', '1p', 123, 'normal');
  skipIntro(state);

  state.fighters[0].x = 500;
  state.fighters[1].x = 578;
  state.fighters[1].hp = 10;

  stepMatch(state, { ...EMPTY_INPUT, heavy: true, heavyPressed: true }, EMPTY_INPUT, 0.016);
  for (let i = 0; i < 40 && state.phase === 'fighting'; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.02);
  }
  assert.equal(state.phase, 'round_end');
  assert.equal(state.roundBannerText, 'KO!');
  assert.ok(state.timeScale < 0.5, `expected slow-mo timeScale < 0.5, got ${state.timeScale}`);

  for (let i = 0; i < 20; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.03);
  }
  assert.ok(state.koZoom > 1.15, `expected koZoom > 1.15 during KO beat, got ${state.koZoom}`);

  // Next round cleanly resets zoom and timeScale
  for (let i = 0; i < 120; i++) {
    if (state.round === 2 && (state.phase as string) === 'intro') break;
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.03);
  }
  assert.equal(state.round, 2);
  assert.equal(state.timeScale, 1);
  assert.equal(state.koZoom, 1);
});

test('input buffer (~100ms) preserves attack pressed during hitstop and chains heavy combo', () => {
  assert.ok(ATTACK_BUFFER_WINDOW >= 0.09 && ATTACK_BUFFER_WINDOW <= 0.13);
  const state = createMatchState('kai', 'vex', '2p');
  skipIntro(state);

  state.fighters[0].x = 500;
  state.fighters[1].x = 576;

  // Trigger light attack until it hits and induces hitstop
  stepMatch(state, { ...EMPTY_INPUT, light: true, lightPressed: true }, EMPTY_INPUT, 0.016);
  for (let i = 0; i < 12 && state.hitstopTimer <= 0; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.016);
  }
  assert.ok(state.hitstopTimer > 0, 'hit should trigger hitstop');

  // Press heavy *during* hitstop freeze frame
  stepMatch(state, { ...EMPTY_INPUT, heavy: true, heavyPressed: true }, EMPTY_INPUT, 0.016);
  assert.equal(state.fighters[0].bufferedAction, 'heavy');

  // Once hitstop expires, buffered heavy chains cleanly out of light
  for (let i = 0; i < 10; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.016);
  }
  assert.equal(state.fighters[0].action, 'heavy');
});

test('jump takeoff and landing trigger squash-and-stretch and AI profiles scale Easy < Normal < Hard', () => {
  const state = createMatchState('kai', 'vex', '1p', 7, 'hard');
  skipIntro(state);

  stepMatch(state, { ...EMPTY_INPUT, up: true, upPressed: true }, EMPTY_INPUT, 0.016);
  assert.ok(state.fighters[0].squashY > 1.15 && state.fighters[0].squashX < 0.85);

  for (let i = 0; i < 80 && !state.fighters[0].grounded; i++) {
    stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.02);
  }
  assert.equal(state.fighters[0].grounded, true);
  assert.ok(state.fighters[0].squashX > 1.1 && state.fighters[0].squashY < 0.9);

  assert.ok(AI_PROFILES.easy.blockChance < AI_PROFILES.normal.blockChance);
  assert.ok(AI_PROFILES.normal.blockChance < AI_PROFILES.hard.blockChance);
  assert.ok(AI_PROFILES.easy.comboCancelChance < AI_PROFILES.normal.comboCancelChance);
  assert.ok(AI_PROFILES.normal.comboCancelChance < AI_PROFILES.hard.comboCancelChance);
  assert.ok(AI_PROFILES.easy.projectileDodgeChance < AI_PROFILES.normal.projectileDodgeChance);
  assert.ok(AI_PROFILES.normal.projectileDodgeChance < AI_PROFILES.hard.projectileDodgeChance);
});

test('sprite sheet frame mapper maps all fighter states cleanly to frames 0..5', () => {
  const state = createMatchState('kai', 'vex', '1p');
  const f = state.fighters[0];
  const spec = FIGHTER_SPECS[f.id];

  f.activeAttack = null;
  f.action = 'idle';
  assert.equal(getFighterFrameIndex(f), 0);
  f.action = 'walk_fwd';
  assert.equal(getFighterFrameIndex(f), 0);
  f.action = 'walk_back';
  assert.equal(getFighterFrameIndex(f), 0);

  f.action = 'light';
  f.activeAttack = spec.attacks.light;
  assert.equal(getFighterFrameIndex(f), 1);

  f.action = 'heavy';
  f.activeAttack = spec.attacks.heavy;
  assert.equal(getFighterFrameIndex(f), 2);

  f.action = 'special';
  f.activeAttack = spec.attacks.special;
  assert.equal(getFighterFrameIndex(f), 3);

  f.activeAttack = null;
  f.action = 'jump';
  assert.equal(getFighterFrameIndex(f), 4);
  f.action = 'block_stand';
  assert.equal(getFighterFrameIndex(f), 4);
  f.action = 'block_crouch';
  assert.equal(getFighterFrameIndex(f), 4);

  f.action = 'hitstun';
  assert.equal(getFighterFrameIndex(f), 5);
  f.action = 'knockdown';
  assert.equal(getFighterFrameIndex(f), 5);
  f.action = 'ko';
  assert.equal(getFighterFrameIndex(f), 5);
});

test('31-fighter roster has 17 male and 14 female fighters, all playable with valid appearances and specials', () => {
  assert.equal(FIGHTER_ROSTER.length, 31);
  assert.equal(new Set(FIGHTER_ROSTER).size, 31);

  let maleCount = 0;
  let femaleCount = 0;
  for (const id of FIGHTER_ROSTER) {
    const spec = FIGHTER_SPECS[id];
    assert.ok(spec, `missing spec for ${id}`);
    if (spec.gender === 'male') maleCount++;
    else femaleCount++;

    if (id !== 'kai' && id !== 'vex' && id !== 'titan') {
      assert.ok(EXTRA_APPEARANCES[id], `missing appearance for ${id}`);
      assert.equal(EXTRA_APPEARANCES[id].gender, spec.gender);
    }

    const opp = id === 'kai' ? 'vex' : 'kai';
    const state = createMatchState(id, opp, '2p');
    skipIntro(state);
    state.fighters[0].meter = SPECIAL_METER_COST;
    stepMatch(state, { ...EMPTY_INPUT, special: true, specialPressed: true }, EMPTY_INPUT, 0.016);
    assert.equal(state.fighters[0].action, 'special', `${id} should enter special`);
    for (let i = 0; i < 18; i++) {
      stepMatch(state, EMPTY_INPUT, EMPTY_INPUT, 0.016);
    }
    assert.ok(Number.isFinite(state.fighters[0].x) && Number.isFinite(state.fighters[0].y));
  }

  assert.equal(maleCount, 17);
  assert.equal(femaleCount, 14);
});

test('all 31 fighters map to real bundled photorealistic sprite sheets on disk', () => {
  const uniqueSheets = new Set<string>();
  for (const id of FIGHTER_ROSTER) {
    const rel = getFighterSpriteSheetPath(id);
    assert.ok(rel, `missing sprite sheet mapping for ${id}`);
    const full = path.join(process.cwd(), 'public', rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(full), `missing sprite PNG for ${id}: ${full}`);
    uniqueSheets.add(rel);
  }
  assert.equal(uniqueSheets.size, 9);
});
