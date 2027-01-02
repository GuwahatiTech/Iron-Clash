import {
  AIDifficulty,
  ARENA_WIDTH,
  AttackSpec,
  FIGHTER_SPECS,
  FighterId,
  FighterState,
  GROUND_Y,
  GameEvent,
  GameMode,
  MAX_METER,
  MatchModifiers,
  MatchState,
  PlayerInput,
  ROUNDS_TO_WIN,
  ROUND_DURATION,
  RectBox,
  SPECIAL_METER_COST,
  STAGE_LEFT,
  STAGE_RIGHT,
} from './types';

function createFighter(
  playerIndex: 0 | 1,
  id: FighterId,
  x: number,
  facing: 1 | -1,
  maxHpMult = 1,
  hpOverride?: number
): FighterState {
  const spec = FIGHTER_SPECS[id];
  const maxHp = Math.max(100, Math.round(spec.maxHp * maxHpMult));
  const startHp = hpOverride !== undefined ? Math.max(1, Math.min(maxHp, Math.round(hpOverride))) : maxHp;
  const scarfTrail: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    scarfTrail.push({ x: x - facing * i * 10, y: GROUND_Y - spec.standHeight + 22 });
  }
  return {
    playerIndex,
    id,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: startHp,
    displayHp: startHp,
    maxHp,
    meter: 25, // Start with a spark of meter so first combo unlocks special fast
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
    animTime: playerIndex * 1.1,
    squashX: 1,
    squashY: 1,
    grounded: true,
    bufferedAction: null,
    bufferTimer: 0,
    chainWindow: false,
    koVelocityAngle: 0,
    scarfTrail,
    totalDamageDealt: 0,
    maxCombo: 0,
    hitsLanded: 0,
    blocksLanded: 0,
    specialsUsed: 0,
  };
}

export const ATTACK_BUFFER_WINDOW = 0.11;

export function createMatchState(
  p1Id: FighterId,
  p2Id: FighterId,
  mode: GameMode,
  seed = 1337,
  aiDifficulty: AIDifficulty = 'normal',
  modifiers: MatchModifiers = {}
): MatchState {
  const roundsToWin = modifiers.roundsToWin ?? ROUNDS_TO_WIN;
  const modeLabel = modifiers.modeLabel ?? '';
  return {
    mode,
    aiDifficulty,
    roundsToWin,
    modeLabel,
    modifiers,
    round: 1,
    phase: 'intro',
    phaseTimer: 1.55,
    roundTimer: ROUND_DURATION,
    timeScale: 1,
    koZoom: 1,
    koFocusX: ARENA_WIDTH * 0.5,
    koFocusY: GROUND_Y - 120,
    hitstopTimer: 0,
    shakeTrauma: 0,
    shakeX: 0,
    shakeY: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    winnerIndex: null,
    roundWinnerIndex: null,
    roundBannerText: roundsToWin === 1 ? 'SUDDEN DEATH' : 'ROUND 1',
    roundBannerSub: roundsToWin === 1 ? (modeLabel || 'ONE ROUND') : 'GET READY',
    fighters: [
      createFighter(0, p1Id, 390, 1, modifiers.p1MaxHpMult ?? 1, modifiers.p1HpOverride),
      createFighter(1, p2Id, ARENA_WIDTH - 390, -1, modifiers.p2MaxHpMult ?? 1),
    ],
    projectiles: [],
    floatingTexts: [],
    nextEntityId: 1,
    elapsed: 0,
    perfectAchieved: false,
    matchStats: null,
    rngState: seed >>> 0,
  };
}

export function resetForNextRound(state: MatchState): void {
  const [p1, p2] = state.fighters;

  p1.x = 390;
  p1.y = GROUND_Y;
  p1.vx = 0;
  p1.vy = 0;
  p1.facing = 1;
  p1.hp = p1.maxHp;
  p1.displayHp = p1.maxHp;
  p1.meter = Math.max(p1.meter, 25);
  p1.action = 'idle';
  p1.actionTimer = 0;
  p1.activeAttack = null;
  p1.attackHasHit = false;
  p1.attackSpawnedProjectile = false;
  p1.attackHitCount = 0;
  p1.comboCount = 0;
  p1.comboTimer = 0;
  p1.hitFlashTimer = 0;
  p1.stunTimer = 0;
  p1.invulnTimer = 0;
  p1.grounded = true;
  p1.squashX = 1;
  p1.squashY = 1;
  p1.bufferedAction = null;
  p1.bufferTimer = 0;
  p1.chainWindow = false;
  p1.koVelocityAngle = 0;

  p2.x = ARENA_WIDTH - 390;
  p2.y = GROUND_Y;
  p2.vx = 0;
  p2.vy = 0;
  p2.facing = -1;
  p2.hp = p2.maxHp;
  p2.displayHp = p2.maxHp;
  p2.meter = Math.max(p2.meter, 25);
  p2.action = 'idle';
  p2.actionTimer = 0;
  p2.activeAttack = null;
  p2.attackHasHit = false;
  p2.attackSpawnedProjectile = false;
  p2.attackHitCount = 0;
  p2.comboCount = 0;
  p2.comboTimer = 0;
  p2.hitFlashTimer = 0;
  p2.stunTimer = 0;
  p2.invulnTimer = 0;
  p2.grounded = true;
  p2.squashX = 1;
  p2.squashY = 1;
  p2.bufferedAction = null;
  p2.bufferTimer = 0;
  p2.chainWindow = false;
  p2.koVelocityAngle = 0;

  state.projectiles = [];
  state.floatingTexts = [];
  state.roundTimer = ROUND_DURATION;
  state.phase = 'intro';
  state.phaseTimer = 1.45;
  state.roundWinnerIndex = null;
  state.roundBannerText = state.round === 3 ? 'FINAL ROUND' : `ROUND ${state.round}`;
  state.roundBannerSub = 'GET READY';
  state.timeScale = 1;
  state.koZoom = 1;
  state.koFocusX = ARENA_WIDTH * 0.5;
  state.koFocusY = GROUND_Y - 120;
  state.hitstopTimer = 0;
  state.shakeTrauma = 0;
  state.flashAlpha = 0;
}

function nextRand(state: MatchState): number {
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function getHurtbox(f: FighterState): RectBox {
  const spec = FIGHTER_SPECS[f.id];
  const isCrouching = f.action === 'crouch' || f.action === 'block_crouch';
  const h = isCrouching ? spec.crouchHeight : spec.standHeight;
  const w = spec.bodyWidth;
  return {
    x: f.x - w / 2,
    y: f.y - h,
    w,
    h,
  };
}

export function getAttackHitbox(f: FighterState): RectBox | null {
  if (!f.activeAttack) return null;
  const atk = f.activeAttack;
  if (f.actionTimer < atk.windup || f.actionTimer > atk.windup + atk.active) {
    return null;
  }
  const spec = FIGHTER_SPECS[f.id];
  const isCrouching = f.y >= GROUND_Y - 1 && (f.action === 'light' || f.action === 'heavy') && false;
  const baseTop = f.y - (isCrouching ? spec.crouchHeight : spec.standHeight);

  const w = atk.width;
  const h = atk.height;
  const x = f.facing === 1 ? f.x + atk.rangeX - 18 : f.x - atk.rangeX + 18 - w;
  const y = atk.id === 'special' && spec.specialStyle === 'quake'
    ? GROUND_Y - h
    : baseTop + atk.offsetY;

  return { x, y, w, h };
}

export function boxesOverlap(a: RectBox, b: RectBox): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function addFloatingText(
  state: MatchState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
  life = 0.85,
  subtext?: string
): void {
  state.floatingTexts.push({
    id: state.nextEntityId++,
    x,
    y,
    vy: -68,
    text,
    subtext,
    color,
    scale,
    life,
    maxLife: life,
  });
  if (state.floatingTexts.length > 18) {
    state.floatingTexts.shift();
  }
}

function addShake(state: MatchState, amount: number): void {
  state.shakeTrauma = Math.min(1, state.shakeTrauma + amount);
}

export function isHoldingBack(f: FighterState, input: PlayerInput): boolean {
  return f.facing === 1 ? input.left && !input.right : input.right && !input.left;
}

function canStartAttack(f: FighterState): boolean {
  if (f.action === 'idle' || f.action === 'walk_fwd' || f.action === 'walk_back' || f.action === 'crouch' || f.action === 'jump') {
    return true;
  }
  if (f.chainWindow && f.action === 'light') {
    return true;
  }
  return false;
}

function startAttack(
  state: MatchState,
  f: FighterState,
  attackKey: 'light' | 'heavy' | 'special',
  events: GameEvent[]
): boolean {
  const spec = FIGHTER_SPECS[f.id];
  const atk = spec.attacks[attackKey];

  if (attackKey === 'special' && f.meter < SPECIAL_METER_COST) {
    return false;
  }

  f.action = attackKey;
  f.actionTimer = 0;
  f.activeAttack = atk;
  f.attackHasHit = false;
  f.attackSpawnedProjectile = false;
  f.attackHitCount = 0;
  f.chainWindow = false;
  f.bufferedAction = null;
  f.bufferTimer = 0;

  if (attackKey === 'special') {
    f.meter = Math.max(0, f.meter - SPECIAL_METER_COST);
    f.specialsUsed += 1;
    f.invulnTimer = spec.specialStyle === 'rush' ? 0.18 : spec.specialStyle === 'quake' ? 0.22 : 0.08;
    state.flashAlpha = 0.22;
    state.flashColor = spec.accentLight;
    addShake(state, 0.26);
    addFloatingText(state, f.x, f.y - spec.standHeight - 16, atk.label, spec.accentLight, 1.05, 0.72);
    events.push({
      type: 'special',
      x: f.x,
      y: f.y - spec.standHeight * 0.55,
      color: spec.accent,
      playerIndex: f.playerIndex,
      intensity: 1,
    });
  }

  if (f.grounded) {
    f.vx = f.facing * atk.lungeSpeed;
  }
  f.squashX = attackKey === 'heavy' ? 1.12 : 1.06;
  f.squashY = attackKey === 'heavy' ? 0.91 : 0.95;
  return true;
}

function applyHit(
  state: MatchState,
  attacker: FighterState,
  defender: FighterState,
  atk: AttackSpec,
  hitX: number,
  hitY: number,
  isBlocked: boolean,
  events: GameEvent[]
): void {
  const atkSpec = FIGHTER_SPECS[attacker.id];

  // Damage scaling for long combos keeps matches exciting
  const dmgMult =
    attacker.playerIndex === 0
      ? state.modifiers.p1DamageMult ?? 1
      : state.modifiers.p2DamageMult ?? 1;
  const comboScale = isBlocked ? 1 : Math.max(0.45, 1 - attacker.comboCount * 0.09);
  const rawDamage = isBlocked
    ? Math.max(1, Math.round(atk.chipDamage * dmgMult))
    : Math.max(1, Math.round(atk.damage * comboScale * dmgMult));

  defender.hp = Math.max(0, defender.hp - rawDamage);
  defender.hitFlashTimer = isBlocked ? 0.045 : 0.075;
  attacker.totalDamageDealt += rawDamage;

  const atkMeterMult = attacker.playerIndex === 0 ? state.modifiers.p1MeterGainMult ?? 1 : 1;
  const defMeterMult = defender.playerIndex === 0 ? state.modifiers.p1MeterGainMult ?? 1 : 1;

  if (isBlocked) {
    defender.action = defender.action === 'crouch' || defender.action === 'block_crouch' ? 'block_crouch' : 'block_stand';
    defender.actionTimer = 0;
    defender.stunTimer = atk.blockstun;
    defender.activeAttack = null;
    defender.vx = attacker.facing * atk.knockbackX * 0.52;
    defender.meter = Math.min(MAX_METER, defender.meter + atk.meterGainDefender * 1.15 * defMeterMult);
    attacker.meter = Math.min(MAX_METER, attacker.meter + atk.meterGainAttacker * 0.45 * atkMeterMult);
    defender.blocksLanded += 1;

    state.hitstopTimer = Math.max(state.hitstopTimer, atk.hitstop * 0.55);
    addShake(state, atk.shake * 0.42);
    addFloatingText(state, hitX, hitY - 26, 'BLOCK', '#cbd5e1', 0.85, 0.55);
    events.push({
      type: 'block',
      x: hitX,
      y: hitY,
      value: rawDamage,
      color: '#e2e8f0',
      playerIndex: defender.playerIndex,
      intensity: atk.shake * 0.6,
    });
  } else {
    attacker.comboCount += 1;
    attacker.comboTimer = 1.15;
    attacker.hitsLanded += 1;
    if (attacker.comboCount > attacker.maxCombo) {
      attacker.maxCombo = attacker.comboCount;
    }

    attacker.meter = Math.min(MAX_METER, attacker.meter + atk.meterGainAttacker * atkMeterMult);
    defender.meter = Math.min(MAX_METER, defender.meter + atk.meterGainDefender * defMeterMult);

    const willKnockdown = atk.knockbackY <= -240 || defender.hp <= 0;
    defender.action = defender.hp <= 0 ? 'ko' : willKnockdown ? 'knockdown' : 'hitstun';
    defender.actionTimer = 0;
    defender.activeAttack = null;
    defender.stunTimer = atk.hitstun;
    defender.chainWindow = false;
    defender.vx = attacker.facing * atk.knockbackX;
    if (willKnockdown || !defender.grounded) {
      defender.vy = atk.knockbackY < 0 ? atk.knockbackY : -240;
      defender.grounded = false;
    }
    if (defender.hp <= 0) {
      defender.koVelocityAngle = -attacker.facing * 1.3;
    }

    defender.squashX = 0.84;
    defender.squashY = 1.16;

    const isHeavy = atk.id === 'heavy' || atk.id === 'special';
    state.hitstopTimer = Math.max(state.hitstopTimer, defender.hp <= 0 ? 0.16 : atk.hitstop);
    addShake(state, defender.hp <= 0 ? 1.0 : atk.shake);

    if (isHeavy) {
      state.flashAlpha = Math.max(state.flashAlpha, defender.hp <= 0 ? 0.45 : 0.14);
      state.flashColor = defender.hp <= 0 ? '#fef08a' : '#ffffff';
    }

    const comboLabel = attacker.comboCount >= 2 ? `${attacker.comboCount} HIT COMBO!` : undefined;
    addFloatingText(
      state,
      hitX,
      hitY - 22,
      `-${rawDamage}`,
      isHeavy ? '#fde047' : atkSpec.accentLight,
      isHeavy ? 1.2 : 0.95,
      isHeavy ? 0.88 : 0.68,
      comboLabel
    );

    events.push({
      type: isHeavy ? 'heavy_hit' : 'hit',
      x: hitX,
      y: hitY,
      value: rawDamage,
      color: isHeavy ? '#fde047' : atkSpec.accentLight,
      playerIndex: attacker.playerIndex,
      intensity: isHeavy ? 1.0 : 0.55,
    });
  }

  // Push attacker slightly back near corners so spacing stays natural
  if (defender.x <= STAGE_LEFT + 18 || defender.x >= STAGE_RIGHT - 18) {
    attacker.vx = -attacker.facing * Math.abs(atk.knockbackX) * 0.42;
  }
}

function bufferFighterInput(f: FighterState, input: PlayerInput): void {
  if (input.specialPressed) {
    f.bufferedAction = 'special';
    f.bufferTimer = ATTACK_BUFFER_WINDOW;
  } else if (input.heavyPressed) {
    f.bufferedAction = 'heavy';
    f.bufferTimer = ATTACK_BUFFER_WINDOW;
  } else if (input.lightPressed) {
    f.bufferedAction = 'light';
    f.bufferTimer = ATTACK_BUFFER_WINDOW;
  } else if (input.upPressed) {
    f.bufferedAction = 'jump';
    f.bufferTimer = ATTACK_BUFFER_WINDOW;
  }
}

function updateFighterInput(
  state: MatchState,
  f: FighterState,
  opponent: FighterState,
  input: PlayerInput,
  dt: number,
  events: GameEvent[]
): void {
  const spec = FIGHTER_SPECS[f.id];

  // Buffer one-shot actions (~100ms) so combos chain cleanly across recovery & hitstop
  bufferFighterInput(f, input);

  if (f.bufferTimer > 0) {
    f.bufferTimer = Math.max(0, f.bufferTimer - dt);
    if (f.bufferTimer <= 0) {
      f.bufferedAction = null;
    }
  }

  // Decrement hitstun/blockstun
  if (f.stunTimer > 0) {
    f.stunTimer = Math.max(0, f.stunTimer - dt);
    if (f.stunTimer <= 0 && (f.action === 'hitstun' || f.action === 'block_stand' || f.action === 'block_crouch')) {
      f.action = 'idle';
      f.actionTimer = 0;
    }
  }

  // Face opponent whenever neutral/walking/crouching/blocking
  const canTurn =
    f.grounded &&
    (f.action === 'idle' ||
      f.action === 'walk_fwd' ||
      f.action === 'walk_back' ||
      f.action === 'crouch' ||
      f.action === 'block_stand' ||
      f.action === 'block_crouch');
  if (canTurn && Math.abs(opponent.x - f.x) > 4) {
    f.facing = opponent.x > f.x ? 1 : -1;
  }

  const locked =
    f.action === 'hitstun' ||
    f.action === 'block_stand' ||
    f.action === 'block_crouch' ||
    f.action === 'knockdown' ||
    f.action === 'ko' ||
    f.action === 'victory';

  if (locked) {
    return;
  }

  // Handle active attack progression
  if (f.activeAttack) {
    const atk = f.activeAttack;
    f.actionTimer += dt;

    // Rushdown specials burst forward during active frames with multi-hit flurry!
    if (spec.specialStyle === 'rush' && atk.id === 'special' && f.actionTimer >= atk.windup && f.actionTimer <= atk.windup + atk.active) {
      f.vx = f.facing * atk.lungeSpeed;
      if (f.attackHitCount < 2 && f.actionTimer > atk.windup + 0.12 && f.attackHasHit) {
        f.attackHasHit = false;
      }
    }

    // Projectile specials spawn energy wave when windup ends
    if (
      spec.specialStyle === 'projectile' &&
      atk.id === 'special' &&
      !f.attackSpawnedProjectile &&
      f.actionTimer >= atk.windup
    ) {
      f.attackSpawnedProjectile = true;
      const projX = f.x + f.facing * 62;
      const projY = f.y - spec.standHeight * 0.56;
      state.projectiles.push({
        id: state.nextEntityId++,
        owner: f.playerIndex,
        fighterId: f.id,
        x: projX,
        y: projY,
        vx: f.facing * 690,
        radius: 28,
        damage: atk.damage,
        chipDamage: atk.chipDamage,
        knockbackX: atk.knockbackX,
        knockbackY: atk.knockbackY,
        hitstop: atk.hitstop,
        hitstun: atk.hitstun,
        blockstun: atk.blockstun,
        life: 0,
        maxLife: 2.2,
        color: spec.accent,
        colorLight: spec.accentLight,
        active: true,
      });
      events.push({
        type: 'projectile_spawn',
        x: projX,
        y: projY,
        color: spec.accent,
        playerIndex: f.playerIndex,
      });
    }

    // Quake specials emit a ground shockwave burst at active frame start
    if (
      spec.specialStyle === 'quake' &&
      atk.id === 'special' &&
      !f.attackSpawnedProjectile &&
      f.actionTimer >= atk.windup
    ) {
      f.attackSpawnedProjectile = true;
      addShake(state, 0.78);
      events.push({
        type: 'shockwave',
        x: f.x + f.facing * 44,
        y: GROUND_Y,
        color: spec.accentLight,
        playerIndex: f.playerIndex,
        intensity: 1,
      });
    }

    // Chain cancel window: light -> light/heavy/special, heavy -> special on hit
    if (
      (atk.id === 'light' || atk.id === 'heavy') &&
      f.attackHasHit &&
      f.actionTimer >= atk.windup + atk.active * 0.35
    ) {
      f.chainWindow = true;
      if (f.bufferedAction === 'special' && f.meter >= SPECIAL_METER_COST) {
        startAttack(state, f, 'special', events);
        return;
      }
      if (atk.id === 'light' && f.bufferedAction === 'heavy') {
        startAttack(state, f, 'heavy', events);
        return;
      }
      if (atk.id === 'light' && f.bufferedAction === 'light') {
        startAttack(state, f, 'light', events);
        return;
      }
    }

    // End attack after recovery
    if (f.actionTimer >= atk.windup + atk.active + atk.recovery) {
      f.activeAttack = null;
      f.action = f.grounded ? (input.down ? 'crouch' : 'idle') : 'jump';
      f.actionTimer = 0;
      f.chainWindow = false;
    }
    return;
  }

  // Trigger buffered or direct attacks when neutral/moving/jumping
  if (canStartAttack(f)) {
    if ((f.bufferedAction === 'special' || input.specialPressed) && f.meter >= SPECIAL_METER_COST) {
      if (startAttack(state, f, 'special', events)) return;
    }
    if (f.bufferedAction === 'heavy' || input.heavyPressed) {
      startAttack(state, f, 'heavy', events);
      return;
    }
    if (f.bufferedAction === 'light' || input.lightPressed) {
      startAttack(state, f, 'light', events);
      return;
    }
  }

  const speedMult = f.playerIndex === 0 ? state.modifiers.p1SpeedMult ?? 1 : 1;

  if (!f.grounded) {
    // Subtle air control
    if (input.left && !input.right) {
      f.vx += (-spec.walkSpeed * speedMult * 0.85 - f.vx) * Math.min(1, dt * 3.5);
    } else if (input.right && !input.left) {
      f.vx += (spec.walkSpeed * speedMult * 0.85 - f.vx) * Math.min(1, dt * 3.5);
    }
    return;
  }

  // Jump takeoff
  if (f.bufferedAction === 'jump' || input.up) {
    f.vy = spec.jumpVelocity;
    f.grounded = false;
    f.action = 'jump';
    f.actionTimer = 0;
    f.bufferedAction = null;
    f.bufferTimer = 0;
    if (input.left && !input.right) {
      f.vx = -spec.walkSpeed * speedMult * 0.92;
    } else if (input.right && !input.left) {
      f.vx = spec.walkSpeed * speedMult * 0.92;
    } else {
      f.vx *= 0.6;
    }
    f.squashX = 0.78;
    f.squashY = 1.24;
    events.push({ type: 'jump', x: f.x, y: GROUND_Y, playerIndex: f.playerIndex });
    return;
  }

  // Crouch / guard
  if (input.down) {
    f.action = 'crouch';
    f.vx *= Math.max(0, 1 - dt * 16);
    return;
  }

  // Ground movement
  if (input.left && !input.right) {
    const movingBack = f.facing === 1;
    f.vx = -1 * (movingBack ? spec.backWalkSpeed : spec.walkSpeed) * speedMult;
    f.action = movingBack ? 'walk_back' : 'walk_fwd';
    f.walkCycle += Math.abs(f.vx) * dt * 0.032;
  } else if (input.right && !input.left) {
    const movingBack = f.facing === -1;
    f.vx = (movingBack ? spec.backWalkSpeed : spec.walkSpeed) * speedMult;
    f.action = movingBack ? 'walk_back' : 'walk_fwd';
    f.walkCycle += Math.abs(f.vx) * dt * 0.032;
  } else {
    f.action = 'idle';
    f.vx *= Math.max(0, 1 - dt * 18);
    if (Math.abs(f.vx) < 8) f.vx = 0;
  }
}

function canBlockAttack(defender: FighterState, defenderInput: PlayerInput, atkLevel: 'high' | 'mid' | 'low'): boolean {
  if (!defender.grounded) return false;
  if (
    defender.action === 'hitstun' ||
    defender.action === 'knockdown' ||
    defender.action === 'ko' ||
    defender.activeAttack !== null
  ) {
    return false;
  }
  const holdingBack = isHoldingBack(defender, defenderInput);
  const holdingDown = defenderInput.down;

  // Classic intuitive arcade block: S/Down blocks lows/mids, Back blocks highs/mids
  if (atkLevel === 'low') {
    return holdingDown;
  }
  if (holdingDown && atkLevel === 'mid') {
    return true;
  }
  return holdingBack;
}

function resolvePushboxes(p1: FighterState, p2: FighterState): void {
  const b1 = getHurtbox(p1);
  const b2 = getHurtbox(p2);

  // Only separate when vertically overlapping
  if (b1.y + b1.h <= b2.y + 10 || b2.y + b2.h <= b1.y + 10) {
    return;
  }

  const minDist = (FIGHTER_SPECS[p1.id].bodyWidth + FIGHTER_SPECS[p2.id].bodyWidth) * 0.48;
  const diff = p2.x - p1.x;
  const dist = Math.abs(diff);

  if (dist < minDist) {
    const overlap = minDist - dist;
    const dir = diff === 0 ? (p1.facing === 1 ? 1 : -1) : Math.sign(diff);
    p1.x -= dir * overlap * 0.5;
    p2.x += dir * overlap * 0.5;
  }
}

function updatePhysics(f: FighterState, dt: number, events: GameEvent[]): void {
  const spec = FIGHTER_SPECS[f.id];

  f.animTime += dt;
  if (f.hitFlashTimer > 0) f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
  if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);

  if (f.comboTimer > 0) {
    f.comboTimer = Math.max(0, f.comboTimer - dt);
    if (f.comboTimer <= 0) {
      f.comboCount = 0;
    }
  }

  // Smooth squash-and-stretch recovery
  f.squashX += (1 - f.squashX) * Math.min(1, dt * 16);
  f.squashY += (1 - f.squashY) * Math.min(1, dt * 16);

  // Trailing damage ghost HP bar
  if (f.displayHp > f.hp) {
    const drainRate = Math.max(220, (f.displayHp - f.hp) * 3.8);
    f.displayHp = Math.max(f.hp, f.displayHp - drainRate * dt);
  } else {
    f.displayHp = f.hp;
  }

  f.x += f.vx * dt;
  if (!f.grounded) {
    f.vy += spec.gravity * dt;
    f.y += f.vy * dt;
    // Subtle vertical stretch when accelerating rapidly upward or downward
    const stretchTarget = Math.min(0.11, Math.abs(f.vy) / 6800);
    f.squashX += (1 - stretchTarget - f.squashX) * Math.min(1, dt * 10);
    f.squashY += (1 + stretchTarget - f.squashY) * Math.min(1, dt * 10);
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.grounded = true;
      f.squashX = 1.26;
      f.squashY = 0.74;
      if (f.action === 'jump') {
        f.action = 'idle';
        f.actionTimer = 0;
      } else if (f.action === 'knockdown') {
        f.vx *= 0.4;
        f.actionTimer = 0.25;
      }
      events.push({ type: 'land', x: f.x, y: GROUND_Y, playerIndex: f.playerIndex });
    }
  }

  // Friction during hitstun / attack / knockdown
  if (f.grounded && (f.action === 'hitstun' || f.action === 'block_stand' || f.action === 'block_crouch' || f.action === 'knockdown' || f.action === 'ko')) {
    f.vx *= Math.max(0, 1 - dt * 10);
  } else if (f.grounded && f.activeAttack) {
    if (!(spec.specialStyle === 'rush' && f.activeAttack.id === 'special')) {
      f.vx *= Math.max(0, 1 - dt * 8.5);
    }
  }

  if (f.action === 'knockdown' && f.grounded) {
    f.actionTimer += dt;
    if (f.actionTimer >= 0.72) {
      f.action = 'idle';
      f.actionTimer = 0;
      f.invulnTimer = 0.2;
    }
  }

  // Clamp to stage walls
  if (f.x < STAGE_LEFT) {
    f.x = STAGE_LEFT;
    if (f.vx < 0) f.vx = 0;
  } else if (f.x > STAGE_RIGHT) {
    f.x = STAGE_RIGHT;
    if (f.vx > 0) f.vx = 0;
  }

  // Update trailing scarf physics (KAI & VEX)
  const anchorX = f.x - f.facing * 8;
  const anchorY = f.y - (f.action === 'crouch' || f.action === 'block_crouch' ? spec.crouchHeight : spec.standHeight) + 26;
  f.scarfTrail[0].x = anchorX;
  f.scarfTrail[0].y = anchorY;
  for (let i = 1; i < f.scarfTrail.length; i++) {
    const prev = f.scarfTrail[i - 1];
    const curr = f.scarfTrail[i];
    const wave = Math.sin(f.animTime * 9 + i * 0.9) * 2.2;
    const targetX = prev.x - f.facing * 12;
    const targetY = prev.y + 3.5 + wave;
    curr.x += (targetX - curr.x) * Math.min(1, dt * 18);
    curr.y += (targetY - curr.y) * Math.min(1, dt * 18);
  }
}

function finalizeMatchStats(state: MatchState, winnerIndex: 0 | 1): void {
  const [p1, p2] = state.fighters;
  const winner = state.fighters[winnerIndex];
  const loser = state.fighters[winnerIndex === 0 ? 1 : 0];
  const baseScore = 1000;
  const damageBonus = winner.totalDamageDealt;
  const comboBonus = winner.maxCombo * 220;
  const hpBonus = Math.round((winner.hp / winner.maxHp) * 500);
  const perfectBonus = state.perfectAchieved ? 750 : 0;

  state.matchStats = {
    winnerIndex,
    winnerId: winner.id,
    loserId: loser.id,
    mode: state.mode,
    roundsP1: p1.roundsWon,
    roundsP2: p2.roundsWon,
    damageP1: p1.totalDamageDealt,
    damageP2: p2.totalDamageDealt,
    maxComboP1: p1.maxCombo,
    maxComboP2: p2.maxCombo,
    specialsP1: p1.specialsUsed,
    specialsP2: p2.specialsUsed,
    totalTime: Math.round(state.elapsed),
    score: baseScore + damageBonus + comboBonus + hpBonus + perfectBonus,
    perfectRound: state.perfectAchieved,
  };
}

function finishRound(state: MatchState, winnerIndex: 0 | 1, reason: 'ko' | 'time_over', events: GameEvent[]): void {
  const winner = state.fighters[winnerIndex];
  const loser = state.fighters[winnerIndex === 0 ? 1 : 0];

  winner.roundsWon += 1;
  winner.action = 'victory';
  winner.activeAttack = null;
  winner.vx = 0;

  if (reason === 'ko') {
    loser.action = 'ko';
    loser.activeAttack = null;
  }

  if (winner.hp >= winner.maxHp) {
    state.perfectAchieved = true;
  }

  state.roundWinnerIndex = winnerIndex;
  state.phase = 'round_end';
  state.phaseTimer = reason === 'ko' ? 2.15 : 1.85;
  if (reason === 'ko') {
    state.timeScale = 0.28;
    state.koFocusX = (winner.x + loser.x) * 0.5;
    state.koFocusY = Math.min(GROUND_Y - 110, (winner.y + loser.y) * 0.5 - 95);
  }
  state.roundBannerText = reason === 'ko' ? 'KO!' : 'TIME OVER';
  state.roundBannerSub =
    winner.hp >= winner.maxHp ? `${FIGHTER_SPECS[winner.id].name} · PERFECT` : `${FIGHTER_SPECS[winner.id].name} WINS`;

  events.push({
    type: reason,
    x: loser.x,
    y: loser.y - 80,
    playerIndex: winnerIndex,
    intensity: 1,
  });
}

export function stepMatch(
  state: MatchState,
  p1Input: PlayerInput,
  p2Input: PlayerInput,
  rawDt: number,
  eventsOut?: GameEvent[]
): GameEvent[] {
  const events = eventsOut ?? [];
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.elapsed += dt;

  // Decay screen shake & impact flash in real time even during hitstop
  if (state.shakeTrauma > 0) {
    state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 3.1);
    const power = state.shakeTrauma * state.shakeTrauma;
    state.shakeX = (nextRand(state) * 2 - 1) * 18 * power;
    state.shakeY = (nextRand(state) * 2 - 1) * 14 * power;
  } else {
    state.shakeX = 0;
    state.shakeY = 0;
  }
  if (state.flashAlpha > 0) {
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.8);
  }

  // Update floating combat text
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    ft.vy *= Math.max(0, 1 - dt * 4);
    if (ft.life <= 0) {
      state.floatingTexts.splice(i, 1);
    }
  }

  // Hitstop freezes simulation physics briefly on heavy impact while still buffering player inputs
  if (state.hitstopTimer > 0) {
    bufferFighterInput(state.fighters[0], p1Input);
    bufferFighterInput(state.fighters[1], p2Input);
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return events;
  }

  const [p1, p2] = state.fighters;

  if (state.phase === 'intro') {
    const prevTimer = state.phaseTimer;
    state.phaseTimer -= dt;
    p1.animTime += dt;
    p2.animTime += dt;
    updatePhysics(p1, dt, []);
    updatePhysics(p2, dt, []);
    if (prevTimer > 0.65 && state.phaseTimer <= 0.65) {
      state.roundBannerText = 'FIGHT!';
      state.roundBannerSub = '';
      events.push({ type: 'fight', intensity: 1 });
    }
    if (state.phaseTimer <= 0) {
      state.phase = 'fighting';
      state.roundBannerText = '';
      state.roundBannerSub = '';
    }
    return events;
  }

  if (state.phase === 'round_end') {
    state.phaseTimer -= dt;
    const isKO = state.roundBannerText === 'KO!';
    if (isKO) {
      // Smoothly ramp slow-motion back to normal speed and zoom camera into the KO impact
      const targetScale = state.phaseTimer < 0.7 ? 1 : 0.28;
      state.timeScale += (targetScale - state.timeScale) * Math.min(1, dt * 4.5);
      const targetZoom = state.phaseTimer < 0.32 ? 1.04 : 1.32;
      state.koZoom += (targetZoom - state.koZoom) * Math.min(1, dt * 5.2);
      state.koFocusX += ((p1.x + p2.x) * 0.5 - state.koFocusX) * Math.min(1, dt * 4);
    } else {
      state.timeScale = 1;
      state.koZoom += (1 - state.koZoom) * Math.min(1, dt * 6);
    }
    const simDt = dt * state.timeScale;
    updatePhysics(p1, simDt, []);
    updatePhysics(p2, simDt, []);
    if (state.phaseTimer <= 0) {
      state.timeScale = 1;
      state.koZoom = 1;
      if (p1.roundsWon >= state.roundsToWin || p2.roundsWon >= state.roundsToWin) {
        const winIdx: 0 | 1 = p1.roundsWon >= state.roundsToWin ? 0 : 1;
        state.winnerIndex = winIdx;
        state.phase = 'match_end';
        finalizeMatchStats(state, winIdx);
        events.push({ type: 'victory', playerIndex: winIdx, intensity: 1 });
      } else {
        state.round += 1;
        resetForNextRound(state);
        events.push({ type: 'round_start', value: state.round });
      }
    }
    return events;
  }

  if (state.phase === 'match_end') {
    p1.animTime += dt;
    p2.animTime += dt;
    updatePhysics(p1, dt, []);
    updatePhysics(p2, dt, []);
    return events;
  }

  // Active Fighting phase
  state.roundTimer = Math.max(0, state.roundTimer - dt);

  updateFighterInput(state, p1, p2, p1Input, dt, events);
  updateFighterInput(state, p2, p1, p2Input, dt, events);

  updatePhysics(p1, dt, events);
  updatePhysics(p2, dt, events);

  resolvePushboxes(p1, p2);

  // Re-clamp walls after pushbox resolution
  p1.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, p1.x));
  p2.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, p2.x));

  // Resolve melee attack hits (skip projectile-only special for VEX)
  const inputs: [PlayerInput, PlayerInput] = [p1Input, p2Input];
  for (let i = 0; i < 2; i++) {
    const atkF = state.fighters[i];
    const defF = state.fighters[i === 0 ? 1 : 0];
    const atkSpec = FIGHTER_SPECS[atkF.id];
    if (!atkF.activeAttack || atkF.attackHasHit) continue;
    if (atkSpec.specialStyle === 'projectile' && atkF.activeAttack.id === 'special') continue;
    if (defF.invulnTimer > 0) continue;

    const hitbox = getAttackHitbox(atkF);
    if (!hitbox) continue;
    const hurtbox = getHurtbox(defF);
    if (boxesOverlap(hitbox, hurtbox)) {
      atkF.attackHasHit = true;
      atkF.attackHitCount += 1;
      const hitX = (Math.max(hitbox.x, hurtbox.x) + Math.min(hitbox.x + hitbox.w, hurtbox.x + hurtbox.w)) * 0.5;
      const hitY = (Math.max(hitbox.y, hurtbox.y) + Math.min(hitbox.y + hitbox.h, hurtbox.y + hurtbox.h)) * 0.5;
      const blocked = canBlockAttack(defF, inputs[defF.playerIndex], atkF.activeAttack.hitLevel);
      const dmgAtk =
        atkSpec.specialStyle === 'rush' && atkF.activeAttack.id === 'special'
          ? { ...atkF.activeAttack, damage: Math.round(atkF.activeAttack.damage * 0.58) }
          : atkF.activeAttack;
      applyHit(state, atkF, defF, dmgAtk, hitX, hitY, blocked, events);
    }
  }

  // Update & collide projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    proj.life += dt;
    proj.x += proj.vx * dt;

    if (proj.life >= proj.maxLife || proj.x < -80 || proj.x > ARENA_WIDTH + 80) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const attacker = state.fighters[proj.owner];
    const defender = state.fighters[proj.owner === 0 ? 1 : 0];
    if (defender.invulnTimer > 0) continue;

    const projBox: RectBox = {
      x: proj.x - proj.radius,
      y: proj.y - proj.radius,
      w: proj.radius * 2,
      h: proj.radius * 2,
    };
    const hurtbox = getHurtbox(defender);

    if (boxesOverlap(projBox, hurtbox)) {
      const blocked = canBlockAttack(defender, inputs[defender.playerIndex], 'mid');
      const spec = FIGHTER_SPECS[attacker.id];
      applyHit(state, attacker, defender, spec.attacks.special, proj.x, proj.y, blocked, events);
      state.projectiles.splice(i, 1);
    }
  }

  // Check KO condition
  if (p1.hp <= 0 || p2.hp <= 0) {
    if (p1.hp <= 0 && p2.hp <= 0) {
      // Double KO favors higher HP or P1
      finishRound(state, p1.hp >= p2.hp ? 0 : 1, 'ko', events);
    } else if (p2.hp <= 0) {
      finishRound(state, 0, 'ko', events);
    } else {
      finishRound(state, 1, 'ko', events);
    }
    return events;
  }

  // Check round timer expiry
  if (state.roundTimer <= 0) {
    const p1Ratio = p1.hp / p1.maxHp;
    const p2Ratio = p2.hp / p2.maxHp;
    finishRound(state, p1Ratio >= p2Ratio ? 0 : 1, 'time_over', events);
  }

  return events;
}
