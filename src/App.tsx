import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, RotateCcw, Users, Home, Tv } from 'lucide-react';
import { arcadeAudio } from './game/audio';
import { AIController, computeAIInput, createAIController } from './game/ai';
import { createMatchState, stepMatch } from './game/engine';
import { ArenaRenderer } from './game/renderer';
import { preloadFighterSpriteSheets } from './game/spriteSheets';
import { DEFAULT_PROGRESS, loadProgress, recordMatchOutcome, saveProgress } from './game/storage';
import {
  DeathModeState,
  TournamentState,
  advanceCareerAfterMatch,
  advanceDeathAfterMatch,
  advanceTournamentAfterMatch,
  createCareerState,
  createDeathState,
  createTournamentState,
  getCareerDifficulty,
  getCareerModifiers,
  getCareerOpponentId,
  getDeathDifficulty,
  getDeathModifiers,
  getDeathOpponentId,
  getTournamentDifficulty,
  getTournamentModifiers,
  getTournamentOpponentId,
  purchaseCareerUpgrade,
} from './game/modes';
import {
  AIDifficulty,
  AppScreen,
  CareerUpgradeKey,
  FIGHTER_ROSTER,
  FIGHTER_SPECS,
  FighterId,
  GameEvent,
  GameMode,
  MatchModifiers,
  MatchState,
  MatchStats,
  PlayerInput,
  PlayerProgress,
  SPECIAL_METER_COST,
  SavedCareerData,
} from './game/types';
import { CareerHub } from './components/CareerHub';
import { CharacterSelect } from './components/CharacterSelect';
import { GameHud, HudSnapshot } from './components/GameHud';
import { TitleEmblem } from './components/TitleEmblem';
import { TouchAction, TouchControls } from './components/TouchControls';
import { TournamentBracket } from './components/TournamentBracket';
import { VictoryScreen } from './components/VictoryScreen';
import { AccountControl } from './components/AccountControl';
import { useAuth } from './context/AuthContext';

function makeEmptyInputState() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    light: false,
    heavy: false,
    special: false,
    upPressed: false,
    lightPressed: false,
    heavyPressed: false,
    specialPressed: false,
  };
}

function buildHudSnapshot(state: MatchState): HudSnapshot {
  const [p1, p2] = state.fighters;
  return {
    p1Id: p1.id,
    p2Id: p2.id,
    p1Hp: p1.hp,
    p1DisplayHp: p1.displayHp,
    p1MaxHp: p1.maxHp,
    p1Meter: p1.meter,
    p1Rounds: p1.roundsWon,
    p1Combo: p1.comboCount,
    p2Hp: p2.hp,
    p2DisplayHp: p2.displayHp,
    p2MaxHp: p2.maxHp,
    p2Meter: p2.meter,
    p2Rounds: p2.roundsWon,
    p2Combo: p2.comboCount,
    timer: state.roundTimer,
    round: state.round,
    roundsToWin: state.roundsToWin,
    mode: state.mode,
    modeLabel: state.modeLabel,
    aiDifficulty: state.aiDifficulty,
    bannerText: state.roundBannerText,
    bannerSub: state.roundBannerSub,
  };
}

function createShowcasePair(): [MatchState['fighters'][0], MatchState['fighters'][1]] {
  const state = createMatchState('kai', 'vex', '1p', 77);
  state.fighters[0].x = 310;
  state.fighters[1].x = 970;
  return [state.fighters[0], state.fighters[1]];
}

export default function App() {
  const { authReady, user, loadAndMergeCloudProgress, syncProgressToCloud } = useAuth();
  const [screen, setScreen] = useState<AppScreen>('title');
  const [mode, setMode] = useState<GameMode>('1p');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('normal');
  const [p1Id, setP1Id] = useState<FighterId>('kai');
  const [p2Id, setP2Id] = useState<FighterId>('vex');
  const [pickingSlot, setPickingSlot] = useState<0 | 1>(0);
  const [progress, setProgress] = useState<PlayerProgress>(() =>
    typeof window !== 'undefined' ? loadProgress() : { ...DEFAULT_PROGRESS }
  );
  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(createMatchState('kai', 'vex', '1p')));
  const [victoryStats, setVictoryStats] = useState<MatchStats | null>(null);
  const [victoryMeta, setVictoryMeta] = useState<{
    modeTag?: string;
    modeNote?: string;
    primaryLabel?: string;
    primaryAdvance?: boolean;
  }>({});

  const [career, setCareer] = useState<SavedCareerData | null>(() =>
    typeof window !== 'undefined' ? loadProgress().savedCareer : null
  );
  const [tournament, setTournament] = useState<TournamentState | null>(null);
  const [deathState, setDeathState] = useState<DeathModeState | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<ArenaRenderer | null>(null);
  const matchRef = useRef<MatchState | null>(null);
  const aiRef = useRef<AIController>(createAIController(4242, 'normal'));
  const showcaseRef = useRef<[MatchState['fighters'][0], MatchState['fighters'][1]]>(createShowcasePair());

  const screenRef = useRef<AppScreen>(screen);
  const modeRef = useRef<GameMode>(mode);
  const aiDifficultyRef = useRef<AIDifficulty>(aiDifficulty);
  const p1IdRef = useRef<FighterId>(p1Id);
  const p2IdRef = useRef<FighterId>(p2Id);
  const progressRef = useRef<PlayerProgress>(progress);
  const careerRef = useRef<SavedCareerData | null>(career);
  const tournamentRef = useRef<TournamentState | null>(tournament);
  const deathRef = useRef<DeathModeState | null>(deathState);

  const p1HeldRef = useRef(makeEmptyInputState());
  const p2HeldRef = useRef(makeEmptyInputState());
  const touchHeldRef = useRef(makeEmptyInputState());
  const eventsRef = useRef<GameEvent[]>([]);

  useEffect(() => {
    preloadFighterSpriteSheets();
  }, []);

  useEffect(() => {
    screenRef.current = screen;
    document.body.dataset.state = screen;
  }, [screen]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    aiDifficultyRef.current = aiDifficulty;
  }, [aiDifficulty]);

  useEffect(() => {
    p1IdRef.current = p1Id;
  }, [p1Id]);

  useEffect(() => {
    p2IdRef.current = p2Id;
  }, [p2Id]);

  useEffect(() => {
    progressRef.current = progress;
    arcadeAudio.setMuted(progress.muted);
  }, [progress]);

  useEffect(() => {
    careerRef.current = career;
  }, [career]);

  useEffect(() => {
    tournamentRef.current = tournament;
  }, [tournament]);

  useEffect(() => {
    deathRef.current = deathState;
  }, [deathState]);

  const syncProgressRef = useRef(syncProgressToCloud);
  useEffect(() => {
    syncProgressRef.current = syncProgressToCloud;
  }, [syncProgressToCloud]);

  // One-time cloud progress load & merge when a Google user signs in
  const signedInUid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !signedInUid) return;
    let cancelled = false;
    loadAndMergeCloudProgress(progressRef.current)
      .then((merged) => {
        if (cancelled || !merged) return;
        saveProgress(merged);
        setProgress(merged);
        setCareer(merged.savedCareer);
      })
      .catch(() => {
        // Error already logged & structured by handleFirestoreError
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, signedInUid, loadAndMergeCloudProgress]);

  const clearAllInputs = useCallback(() => {
    p1HeldRef.current = makeEmptyInputState();
    p2HeldRef.current = makeEmptyInputState();
    touchHeldRef.current = makeEmptyInputState();
  }, []);

  const startMatch = useCallback(
    (
      nextP1 = p1IdRef.current,
      nextP2 = p2IdRef.current,
      nextMode = modeRef.current,
      nextDiff = aiDifficultyRef.current,
      modifiers: MatchModifiers = {}
    ) => {
      arcadeAudio.unlock();
      arcadeAudio.playRoundChime(false);
      clearAllInputs();

      const fresh = createMatchState(nextP1, nextP2, nextMode, Date.now() & 0xfffffff, nextDiff, modifiers);
      matchRef.current = fresh;
      aiRef.current = createAIController((Date.now() ^ 0x5bd1e995) >>> 0, nextDiff);
      setP1Id(nextP1);
      setP2Id(nextP2);
      setVictoryStats(null);
      setVictoryMeta({});
      setHud(buildHudSnapshot(fresh));
      setScreen('playing');
      document.body.dataset.state = 'playing';

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearAllInputs]
  );

  const launchCareerBout = useCallback(
    (c: SavedCareerData) => {
      const opp = getCareerOpponentId(c);
      const diff = getCareerDifficulty(c.boutIndex);
      const mods = getCareerModifiers(c);
      startMatch(c.playerId, opp, 'career', diff, mods);
    },
    [startMatch]
  );

  const launchTournamentMatch = useCallback(
    (t: TournamentState) => {
      const opp = getTournamentOpponentId(t);
      if (!opp) return;
      const diff = getTournamentDifficulty(t);
      const mods = getTournamentModifiers(t);
      startMatch(t.playerId, opp, 'tournament', diff, mods);
    },
    [startMatch]
  );

  const launchDeathWave = useCallback(
    (d: DeathModeState) => {
      const opp = getDeathOpponentId(d);
      const diff = getDeathDifficulty(d.wave);
      const mods = getDeathModifiers(d);
      startMatch(d.playerId, opp, 'death', diff, mods);
    },
    [startMatch]
  );

  const handleConfirmSelect = useCallback(() => {
    const currMode = modeRef.current;
    const picked = p1IdRef.current;
    if (currMode === 'career') {
      const fresh = createCareerState(picked, Date.now() & 0xfffffff);
      setCareer(fresh);
      setProgress((prev) => {
        const next = { ...prev, savedCareer: fresh };
        saveProgress(next);
        void syncProgressToCloud(next, false).catch(() => {});
        return next;
      });
      setScreen('career_hub');
      return;
    }
    if (currMode === 'tournament') {
      const fresh = createTournamentState(picked, aiDifficultyRef.current, Date.now() & 0xfffffff);
      setTournament(fresh);
      setScreen('tournament_bracket');
      return;
    }
    if (currMode === 'death') {
      const fresh = createDeathState(picked, Date.now() & 0xfffffff);
      setDeathState(fresh);
      launchDeathWave(fresh);
      return;
    }
    startMatch();
  }, [launchDeathWave, startMatch, syncProgressToCloud]);

  const handleCareerUpgrade = useCallback((key: CareerUpgradeKey) => {
    const curr = careerRef.current;
    if (!curr) return;
    const next = purchaseCareerUpgrade(curr, key);
    if (!next) return;
    arcadeAudio.unlock();
    arcadeAudio.playMenuClick(true);
    setCareer(next);
    setProgress((prev) => {
      const updated = { ...prev, savedCareer: next };
      saveProgress(updated);
      void syncProgressToCloud(updated, false).catch(() => {});
      return updated;
    });
  }, [syncProgressToCloud]);

  const toggleMute = useCallback(() => {
    setProgress((prev) => {
      const next = { ...prev, muted: !prev.muted };
      arcadeAudio.setMuted(next.muted);
      saveProgress(next);
      void syncProgressToCloud(next, true).catch(() => {});
      return next;
    });
  }, [syncProgressToCloud]);

  const toggleCrt = useCallback(() => {
    setProgress((prev) => {
      const next = { ...prev, crtEnabled: !prev.crtEnabled };
      saveProgress(next);
      void syncProgressToCloud(next, true).catch(() => {});
      return next;
    });
  }, [syncProgressToCloud]);

  const togglePause = useCallback(() => {
    setScreen((prev) => {
      if (prev === 'playing') {
        clearAllInputs();
        return 'paused';
      }
      if (prev === 'paused') {
        clearAllInputs();
        return 'playing';
      }
      return prev;
    });
  }, [clearAllInputs]);

  const handleOpenSelect = useCallback(() => {
    arcadeAudio.unlock();
    arcadeAudio.playMenuClick(true);
    clearAllInputs();
    setPickingSlot(0);
    setScreen('select');
  }, [clearAllInputs]);

  const handlePickFighter = useCallback(
    (id: FighterId) => {
      arcadeAudio.unlock();
      arcadeAudio.playMenuClick(false);
      if (pickingSlot === 0 || modeRef.current === 'career' || modeRef.current === 'tournament' || modeRef.current === 'death') {
        setP1Id(id);
        // In 1P mode, keep AI on a varied opponent if same fighter chosen
        if (modeRef.current === '1p' && id === p2IdRef.current) {
          const idx = FIGHTER_ROSTER.indexOf(id);
          const alt: FighterId = FIGHTER_ROSTER[(idx + 1) % FIGHTER_ROSTER.length];
          setP2Id(alt);
        } else if (modeRef.current === '2p') {
          setPickingSlot(1);
        }
      } else {
        setP2Id(id);
      }
    },
    [pickingSlot]
  );

  const handleTouchControl = useCallback((action: TouchAction, active: boolean) => {
    arcadeAudio.unlock();
    const t = touchHeldRef.current;
    if (action === 'up' && active && !t.up) t.upPressed = true;
    if (action === 'light' && active && !t.light) t.lightPressed = true;
    if (action === 'heavy' && active && !t.heavy) t.heavyPressed = true;
    if (action === 'special' && active && !t.special) t.specialPressed = true;
    t[action] = active;
  }, []);

  // Honor ?autostart=1 for instant playable entry
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startMatch('kai', 'vex', '1p');
    }
  }, [startMatch]);

  // Unified window keyboard bindings with edge-triggered one-shots
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
      ) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (code === 'KeyM') {
        toggleMute();
        return;
      }

      if (code === 'KeyC') {
        toggleCrt();
        return;
      }

      const currScreen = screenRef.current;
      if (currScreen === 'title') {
        if (code === 'Enter' || code === 'Space') {
          handleOpenSelect();
        }
        return;
      }

      if (currScreen === 'select') {
        if (code === 'Enter' || code === 'Space') {
          startMatch();
        } else if (code === 'Escape') {
          setScreen('title');
        }
        return;
      }

      if (currScreen === 'gameover') {
        if (code === 'Enter' || code === 'Space') {
          startMatch();
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        togglePause();
        return;
      }

      if (currScreen !== 'playing') return;

      arcadeAudio.unlock();
      const p1 = p1HeldRef.current;
      const p2 = p2HeldRef.current;

      // Player 1 controls: A/D move, W jump, S crouch/block, F light, G heavy, H special
      if (code === 'KeyA') p1.left = true;
      else if (code === 'KeyD') p1.right = true;
      else if (code === 'KeyW') {
        p1.up = true;
        p1.upPressed = true;
      } else if (code === 'KeyS') p1.down = true;
      else if (code === 'KeyF') {
        p1.light = true;
        p1.lightPressed = true;
      } else if (code === 'KeyG') {
        p1.heavy = true;
        p1.heavyPressed = true;
      } else if (code === 'KeyH') {
        p1.special = true;
        p1.specialPressed = true;
      }

      // Player 2 controls: Arrows move/jump/block, J light, K heavy, L special
      if (code === 'ArrowLeft') p2.left = true;
      else if (code === 'ArrowRight') p2.right = true;
      else if (code === 'ArrowUp') {
        p2.up = true;
        p2.upPressed = true;
      } else if (code === 'ArrowDown') p2.down = true;
      else if (code === 'KeyJ') {
        p2.light = true;
        p2.lightPressed = true;
      } else if (code === 'KeyK') {
        p2.heavy = true;
        p2.heavyPressed = true;
      } else if (code === 'KeyL') {
        p2.special = true;
        p2.specialPressed = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const p1 = p1HeldRef.current;
      const p2 = p2HeldRef.current;

      if (code === 'KeyA') p1.left = false;
      else if (code === 'KeyD') p1.right = false;
      else if (code === 'KeyW') p1.up = false;
      else if (code === 'KeyS') p1.down = false;
      else if (code === 'KeyF') p1.light = false;
      else if (code === 'KeyG') p1.heavy = false;
      else if (code === 'KeyH') p1.special = false;

      if (code === 'ArrowLeft') p2.left = false;
      else if (code === 'ArrowRight') p2.right = false;
      else if (code === 'ArrowUp') p2.up = false;
      else if (code === 'ArrowDown') p2.down = false;
      else if (code === 'KeyJ') p2.light = false;
      else if (code === 'KeyK') p2.heavy = false;
      else if (code === 'KeyL') p2.special = false;
    };

    const handleBlur = () => clearAllInputs();
    const handleVisibility = () => {
      if (document.hidden) clearAllInputs();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [clearAllInputs, handleOpenSelect, startMatch, toggleCrt, toggleMute, togglePause]);

  // Isolated 60fps requestAnimationFrame game loop with clamped delta-time
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new ArenaRenderer();
    rendererRef.current = renderer;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let hudAccum = 0;
    let lastBanner = '';

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const currScreen = screenRef.current;
      const match = matchRef.current;

      if (currScreen === 'playing' && match) {
        const p1Raw = p1HeldRef.current;
        const touch = touchHeldRef.current;
        const p1Input: PlayerInput = {
          left: p1Raw.left || touch.left,
          right: p1Raw.right || touch.right,
          up: p1Raw.up || touch.up,
          down: p1Raw.down || touch.down,
          light: p1Raw.light || touch.light,
          heavy: p1Raw.heavy || touch.heavy,
          special: p1Raw.special || touch.special,
          upPressed: p1Raw.upPressed || touch.upPressed,
          lightPressed: p1Raw.lightPressed || touch.lightPressed,
          heavyPressed: p1Raw.heavyPressed || touch.heavyPressed,
          specialPressed: p1Raw.specialPressed || touch.specialPressed,
        };
        p1Raw.upPressed = false;
        p1Raw.lightPressed = false;
        p1Raw.heavyPressed = false;
        p1Raw.specialPressed = false;
        touch.upPressed = false;
        touch.lightPressed = false;
        touch.heavyPressed = false;
        touch.specialPressed = false;

        let p2Input: PlayerInput;
        if (match.mode === '2p') {
          const p2Raw = p2HeldRef.current;
          p2Input = { ...p2Raw };
          p2Raw.upPressed = false;
          p2Raw.lightPressed = false;
          p2Raw.heavyPressed = false;
          p2Raw.specialPressed = false;
        } else {
          p2Input = computeAIInput(match, aiRef.current, 1, dt);
        }

        const events = eventsRef.current;
        events.length = 0;
        stepMatch(match, p1Input, p2Input, dt, events);
        if (events.length > 0) {
          renderer.ingestEvents(events);
          arcadeAudio.handleEvents(events);
        }
        renderer.update(dt, match);

        // Transition to Victory / Mode Progression screen cleanly when match ends
        if (match.phase === 'match_end' && match.matchStats) {
          const stats = match.matchStats;
          const p1Won = stats.winnerIndex === 0;
          let updated = recordMatchOutcome(
            progressRef.current,
            p1Won,
            stats.score,
            match.fighters[0].roundsWon
          );

          if (match.mode === 'career' && careerRef.current) {
            const res = advanceCareerAfterMatch(careerRef.current, p1Won, stats);
            setCareer(res.career);
            const wonTitleNow = p1Won && !careerRef.current.champion && res.career.champion;
            updated = {
              ...updated,
              savedCareer: res.career,
              careerTitlesWon: updated.careerTitlesWon + (wonTitleNow ? 1 : 0),
            };
            saveProgress(updated);
            setVictoryMeta({
              modeTag: wonTitleNow
                ? 'CAREER · WORLD CHAMPION!'
                : `CAREER · ${match.modeLabel || 'BOUT COMPLETE'}`,
              modeNote: p1Won
                ? `+${res.creditsEarned} CR EARNED${wonTitleNow ? ' · TITLE CLAIMED!' : ''}`
                : `+${res.creditsEarned} CR TRAINING PURSE`,
              primaryLabel: p1Won ? 'CAREER HUB' : 'RETRY BOUT',
              primaryAdvance: p1Won,
            });
          } else if (match.mode === 'tournament' && tournamentRef.current) {
            const nextT = advanceTournamentAfterMatch(tournamentRef.current, p1Won);
            setTournament(nextT);
            if (nextT.status === 'champion') {
              updated = { ...updated, tournamentsWon: updated.tournamentsWon + 1 };
              saveProgress(updated);
            }
            setVictoryMeta({
              modeTag: `TOURNAMENT · ${match.modeLabel}`,
              modeNote:
                nextT.status === 'champion'
                  ? 'TOURNAMENT CHAMPION!'
                  : p1Won
                  ? 'ADVANCING TO NEXT ROUND'
                  : 'ELIMINATED FROM BRACKET',
              primaryLabel: 'VIEW BRACKET',
              primaryAdvance: p1Won,
            });
          } else if (match.mode === 'death' && deathRef.current) {
            const p1 = match.fighters[0];
            const nextD = advanceDeathAfterMatch(
              deathRef.current,
              p1Won,
              p1.hp,
              p1.maxHp,
              stats.perfectRound,
              stats.score
            );
            setDeathState(nextD);
            const waveReached = p1Won ? nextD.kills : deathRef.current.kills;
            if (waveReached > updated.bestDeathWave) {
              updated = { ...updated, bestDeathWave: waveReached };
              saveProgress(updated);
            }
            setVictoryMeta({
              modeTag: p1Won
                ? `DEATH MODE · WAVE ${deathRef.current.wave} CLEARED`
                : `DEATH MODE · FALLEN ON WAVE ${deathRef.current.wave}`,
              modeNote: p1Won
                ? `HP RECOVERED +${nextD.lastHealAmount} · ${nextD.currentHp}/${p1.maxHp} HP`
                : `WAVES CLEARED: ${nextD.kills} · BEST: ${updated.bestDeathWave}`,
              primaryLabel: p1Won ? `WAVE ${nextD.wave}` : 'NEW RUN',
              primaryAdvance: p1Won,
            });
          } else {
            setVictoryMeta({});
          }

          setProgress(updated);
          void syncProgressRef.current(updated, false).catch(() => {});
          setVictoryStats(stats);
          setHud(buildHudSnapshot(match));
          setScreen('gameover');
        } else {
          hudAccum += dt;
          if (hudAccum >= 0.04 || match.roundBannerText !== lastBanner) {
            hudAccum = 0;
            lastBanner = match.roundBannerText;
            setHud(buildHudSnapshot(match));
          }
        }
      } else {
        // Animate ambient rain, lanterns, and idle fighters on title / select / paused / victory
        const showcase = showcaseRef.current;
        showcase[0].animTime += dt;
        showcase[1].animTime += dt;
        showcase[0].scarfTrail.forEach((pt, i) => {
          pt.x = showcase[0].x - 10 - i * 10;
          pt.y = 445 + Math.sin(showcase[0].animTime * 4.2) * 2 + i * 3.2 + Math.sin(showcase[0].animTime * 5.8 + i) * 2.5;
        });
        showcase[1].scarfTrail.forEach((pt, i) => {
          pt.x = showcase[1].x + 10 + i * 10;
          pt.y = 508 + Math.sin(showcase[1].animTime * 4.2 + 1.1) * 1.5 + i * 3.4 + Math.sin(showcase[1].animTime * 5.4 + i) * 2.4;
        });
        if (currScreen !== 'paused') {
          renderer.update(dt, null);
        }
      }

      const activeState =
        currScreen === 'playing' || currScreen === 'paused' || currScreen === 'gameover'
          ? match
          : null;

      renderer.render(
        ctx,
        window.innerWidth,
        window.innerHeight,
        activeState,
        currScreen === 'title' ? showcaseRef.current : undefined
      );

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const p1SpecialReady = hud.p1Meter >= SPECIAL_METER_COST;

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#080b14]">
      {/* Persistent full-bleed cyber-dojo arena Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="fixed inset-0 block w-full h-full"
      />

      {/* Optional subtle CRT scanline overlay (zero cost when off) */}
      {progress.crtEnabled && (
        <div
          data-testid="crt-overlay"
          className="fixed inset-0 scanlines z-15 pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* TITLE SCREEN */}
      {screen === 'title' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between items-center px-4 py-6 sm:py-8">
            {/* Top bar: quiet local progress, CRT toggle, and mute button */}
          <div className="w-full max-w-[1280px] flex items-center justify-between gap-4">
            <div className="font-arcade-mono text-[10px] sm:text-xs text-slate-300 arcade-text-shadow flex flex-wrap items-center gap-2 sm:gap-3">
              <span>BEST STREAK: <strong className="text-amber-300">{progress.bestStreak}</strong></span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>TITLES: <strong className="text-amber-300">{progress.careerTitlesWon + progress.tournamentsWon}</strong></span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>DEATH BEST: <strong className="text-rose-400">W{progress.bestDeathWave}</strong></span>
            </div>

            <div className="flex items-center gap-1.5">
              <AccountControl />
              <button
                type="button"
                tabIndex={-1}
                aria-pressed={progress.crtEnabled}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleCrt();
                }}
                aria-label={progress.crtEnabled ? 'Disable CRT scanlines' : 'Enable CRT scanlines'}
                title={progress.crtEnabled ? 'CRT Scanlines On (C)' : 'CRT Scanlines Off (C)'}
                className={`w-10 h-10 flex items-center justify-center bg-slate-950/85 border cursor-pointer ${
                  progress.crtEnabled
                    ? 'border-cyan-400 text-cyan-300'
                    : 'border-slate-500/70 text-slate-300 hover:border-cyan-400 hover:text-cyan-300'
                }`}
              >
                <Tv className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleMute();
                }}
                aria-label={progress.muted ? 'Unmute audio' : 'Mute audio'}
                className="w-10 h-10 flex items-center justify-center bg-slate-950/85 border border-slate-500/70 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                {progress.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Center Title Lockup & Controls */}
          <div className="flex flex-col items-center gap-4 sm:gap-5 -mt-4">
            <TitleEmblem />

            {/* 5-Mode Arcade Selector */}
            <div
              role="group"
              aria-label="Game mode"
              className="flex flex-wrap justify-center items-center gap-1 p-1 bg-slate-950/90 border-2 border-slate-600/80 shadow-[0_6px_20px_rgba(0,0,0,0.75)] max-w-[680px]"
            >
              {([
                { key: '1p', label: '1P VS AI', active: 'bg-cyan-400 text-slate-950' },
                { key: '2p', label: '2P LOCAL', active: 'bg-red-500 text-white' },
                { key: 'career', label: 'CAREER', active: 'bg-amber-400 text-slate-950' },
                { key: 'tournament', label: 'TOURNAMENT', active: 'bg-violet-500 text-white' },
                { key: 'death', label: 'DEATH MODE', active: 'bg-rose-600 text-white' },
              ] as const).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={mode === item.key}
                  onClick={() => {
                    arcadeAudio.unlock();
                    arcadeAudio.playMenuClick(false);
                    setMode(item.key);
                  }}
                  className={`px-3 sm:px-4 py-2 font-arcade-mono text-[11px] sm:text-xs font-black tracking-wider cursor-pointer transition-colors whitespace-nowrap ${
                    mode === item.key ? item.active : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="font-arcade-mono text-[11px] text-slate-200/90 arcade-text-shadow -mt-2 text-center px-2">
              {mode === 'career'
                ? '10-Bout Championship Ladder · Earn Credits & Upgrade Your Fighter'
                : mode === 'tournament'
                ? '8-Fighter Single-Elimination Bracket · Quarterfinals to Grand Final'
                : mode === 'death'
                ? 'Endless 1-Round Sudden Death · HP Carries Over Between Waves'
                : mode === '2p'
                ? 'Local Versus · Best of 3 Rounds on One Keyboard'
                : 'Single Match vs Smart AI · Best of 3 Rounds'}
            </div>

            {/* AI Difficulty Selector (shown for 1P vs AI and Tournament) */}
            {(mode === '1p' || mode === 'tournament') && (
              <div
                role="group"
                aria-label="AI difficulty"
                className="flex items-center p-1 bg-slate-950/90 border border-slate-600/80 shadow-[0_4px_14px_rgba(0,0,0,0.65)] -mt-2"
              >
                {(['easy', 'normal', 'hard'] as AIDifficulty[]).map((diff) => {
                  const active = aiDifficulty === diff;
                  const activeClass =
                    diff === 'easy'
                      ? 'bg-emerald-400 text-slate-950'
                      : diff === 'normal'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-rose-500 text-white';
                  return (
                    <button
                      key={diff}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        arcadeAudio.unlock();
                        arcadeAudio.playMenuClick(false);
                        setAiDifficulty(diff);
                      }}
                      className={`px-4 py-1.5 font-arcade-mono text-[11px] sm:text-xs font-black tracking-wider uppercase cursor-pointer transition-colors whitespace-nowrap ${
                        active ? activeClass : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Primary CTA(s) */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleOpenSelect}
                className="arcade-bevel-btn motion-safe-animate animate-arcade-pulse px-10 sm:px-12 py-3 bg-amber-400 text-slate-950 font-arcade-display text-3xl sm:text-4xl tracking-widest border-2 border-amber-200 cursor-pointer"
              >
                PRESS START
              </button>

              {mode === 'career' && career && !career.champion && (
                <button
                  type="button"
                  onClick={() => {
                    arcadeAudio.unlock();
                    arcadeAudio.playMenuClick(true);
                    setScreen('career_hub');
                  }}
                  className="arcade-bevel-btn px-6 py-3 bg-slate-900 text-amber-300 font-arcade-display text-2xl sm:text-3xl tracking-wider border-2 border-amber-400/80 cursor-pointer"
                >
                  RESUME #{Math.max(1, 10 - career.boutIndex)}
                </button>
              )}
            </div>
          </div>

          {/* Flat bottom control hint */}
          <div className="text-center font-arcade-mono text-xs text-slate-200/95 arcade-text-shadow">
            A/D Move · W Jump · S Block · F Light · G Heavy · H Special · Enter Start
          </div>
        </div>
      )}

      {/* CHARACTER SELECT SCREEN */}
      {screen === 'select' && (
        <CharacterSelect
          mode={mode}
          p1Id={p1Id}
          p2Id={p2Id}
          pickingSlot={pickingSlot}
          onSelectSlot={setPickingSlot}
          onPickFighter={handlePickFighter}
          onBack={() => {
            arcadeAudio.playMenuClick(false);
            setScreen('title');
          }}
          onFight={handleConfirmSelect}
        />
      )}

      {/* CAREER MODE HUB */}
      {screen === 'career_hub' && career && (
        <CareerHub
          career={career}
          titlesWon={progress.careerTitlesWon}
          onUpgrade={handleCareerUpgrade}
          onFightBout={() => launchCareerBout(career)}
          onNewCareer={() => {
            arcadeAudio.playMenuClick(true);
            setMode('career');
            setScreen('select');
          }}
          onBack={() => {
            arcadeAudio.playMenuClick(false);
            setScreen('title');
          }}
        />
      )}

      {/* TOURNAMENT BRACKET */}
      {screen === 'tournament_bracket' && tournament && (
        <TournamentBracket
          tournament={tournament}
          tournamentsWon={progress.tournamentsWon}
          onFightNext={() => launchTournamentMatch(tournament)}
          onNewTournament={() => {
            arcadeAudio.playMenuClick(true);
            const fresh = createTournamentState(tournament.playerId, aiDifficultyRef.current, Date.now() & 0xfffffff);
            setTournament(fresh);
          }}
          onBack={() => {
            arcadeAudio.playMenuClick(false);
            setScreen('title');
          }}
        />
      )}

      {/* ACTIVE FIGHTING HUD */}
      {(screen === 'playing' || screen === 'paused') && (
        <GameHud
          hud={hud}
          muted={progress.muted}
          crtEnabled={progress.crtEnabled}
          onToggleMute={toggleMute}
          onToggleCrt={toggleCrt}
          onPause={togglePause}
        />
      )}

      {/* MOBILE ON-SCREEN TOUCH CONTROLS */}
      {screen === 'playing' && (
        <TouchControls
          onControlChange={handleTouchControl}
          specialReady={p1SpecialReady}
        />
      )}

      {/* PAUSE MODAL */}
      {screen === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center px-4 bg-slate-950/75">
          <div className="arcade-panel w-full max-w-[360px] p-6 flex flex-col items-center gap-3">
            <h2 className="font-arcade-display text-4xl text-white arcade-text-stroke">
              PAUSED
            </h2>
            <div className="font-arcade-mono text-xs text-slate-400 mb-1">
              {FIGHTER_SPECS[p1Id].name} vs {FIGHTER_SPECS[p2Id].name} · Round {hud.round}
            </div>
            <button
              type="button"
              onClick={togglePause}
              className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-amber-400 text-slate-950 font-arcade-display text-2xl border-2 border-amber-200 cursor-pointer"
            >
              <Play className="w-5 h-5" />
              RESUME
            </button>
            <button
              type="button"
              onClick={() => {
                const activeMode = matchRef.current?.mode ?? modeRef.current;
                if (activeMode === 'career' && careerRef.current) {
                  launchCareerBout(careerRef.current);
                  return;
                }
                if (activeMode === 'tournament' && tournamentRef.current) {
                  launchTournamentMatch(tournamentRef.current);
                  return;
                }
                if (activeMode === 'death' && deathRef.current) {
                  launchDeathWave(deathRef.current);
                  return;
                }
                startMatch();
              }}
              className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-slate-800 text-white font-arcade-mono text-xs font-bold border-2 border-slate-500/80 hover:border-cyan-400 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              RESTART MATCH
            </button>
            <button
              type="button"
              onClick={handleOpenSelect}
              className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-slate-800 text-white font-arcade-mono text-xs font-bold border-2 border-slate-500/80 hover:border-cyan-400 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              CHARACTER SELECT
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllInputs();
                setScreen('title');
              }}
              className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-slate-900 text-slate-300 font-arcade-mono text-xs font-bold border-2 border-slate-600/80 hover:border-slate-300 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              TITLE SCREEN
            </button>
          </div>
        </div>
      )}

      {/* VICTORY / REMATCH / MODE PROGRESSION SCREEN */}
      {screen === 'gameover' && victoryStats && (
        <VictoryScreen
          stats={victoryStats}
          progress={progress}
          modeTag={victoryMeta.modeTag}
          modeNote={victoryMeta.modeNote}
          primaryLabel={victoryMeta.primaryLabel}
          primaryAdvance={victoryMeta.primaryAdvance}
          onRematch={() => {
            if (victoryStats.mode === 'career' && careerRef.current) {
              if (victoryStats.winnerIndex === 0) {
                setScreen('career_hub');
              } else {
                launchCareerBout(careerRef.current);
              }
              return;
            }
            if (victoryStats.mode === 'tournament' && tournamentRef.current) {
              setScreen('tournament_bracket');
              return;
            }
            if (victoryStats.mode === 'death' && deathRef.current) {
              if (deathRef.current.over) {
                const fresh = createDeathState(deathRef.current.playerId, Date.now() & 0xfffffff);
                setDeathState(fresh);
                launchDeathWave(fresh);
              } else {
                launchDeathWave(deathRef.current);
              }
              return;
            }
            startMatch();
          }}
          onCharacterSelect={handleOpenSelect}
          onTitle={() => {
            clearAllInputs();
            setScreen('title');
          }}
        />
      )}
    </main>
  );
}
