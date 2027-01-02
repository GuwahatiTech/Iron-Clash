import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, RotateCcw, Users, Home, Tv } from 'lucide-react';
import { arcadeAudio } from './game/audio';
import { AIController, computeAIInput, createAIController } from './game/ai';
import { createMatchState, stepMatch } from './game/engine';
import { ArenaRenderer } from './game/renderer';
import { preloadFighterSpriteSheets } from './game/spriteSheets';
import { DEFAULT_PROGRESS, loadProgress, recordMatchOutcome, saveProgress } from './game/storage';
import {
  AIDifficulty,
  AppScreen,
  FIGHTER_ROSTER,
  FIGHTER_SPECS,
  FighterId,
  GameEvent,
  GameMode,
  MatchState,
  MatchStats,
  PlayerInput,
  PlayerProgress,
  SPECIAL_METER_COST,
} from './game/types';
import { CharacterSelect } from './components/CharacterSelect';
import { GameHud, HudSnapshot } from './components/GameHud';
import { TitleEmblem } from './components/TitleEmblem';
import { TouchAction, TouchControls } from './components/TouchControls';
import { VictoryScreen } from './components/VictoryScreen';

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
    mode: state.mode,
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
      nextDiff = aiDifficultyRef.current
    ) => {
      arcadeAudio.unlock();
      arcadeAudio.playRoundChime(false);
      clearAllInputs();

      const fresh = createMatchState(nextP1, nextP2, nextMode, Date.now() & 0xfffffff, nextDiff);
      matchRef.current = fresh;
      aiRef.current = createAIController((Date.now() ^ 0x5bd1e995) >>> 0, nextDiff);
      setVictoryStats(null);
      setHud(buildHudSnapshot(fresh));
      setScreen('playing');
      document.body.dataset.state = 'playing';

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearAllInputs]
  );

  const toggleMute = useCallback(() => {
    setProgress((prev) => {
      const next = { ...prev, muted: !prev.muted };
      arcadeAudio.setMuted(next.muted);
      saveProgress(next);
      return next;
    });
  }, []);

  const toggleCrt = useCallback(() => {
    setProgress((prev) => {
      const next = { ...prev, crtEnabled: !prev.crtEnabled };
      saveProgress(next);
      return next;
    });
  }, []);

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
      if (pickingSlot === 0) {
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
        if (match.mode === '1p') {
          p2Input = computeAIInput(match, aiRef.current, 1, dt);
        } else {
          const p2Raw = p2HeldRef.current;
          p2Input = { ...p2Raw };
          p2Raw.upPressed = false;
          p2Raw.lightPressed = false;
          p2Raw.heavyPressed = false;
          p2Raw.specialPressed = false;
        }

        const events = eventsRef.current;
        events.length = 0;
        stepMatch(match, p1Input, p2Input, dt, events);
        if (events.length > 0) {
          renderer.ingestEvents(events);
          arcadeAudio.handleEvents(events);
        }
        renderer.update(dt, match);

        // Transition to Victory / Rematch screen cleanly when match ends
        if (match.phase === 'match_end' && match.matchStats) {
          const stats = match.matchStats;
          const p1Won = stats.winnerIndex === 0;
          const updated = recordMatchOutcome(
            progressRef.current,
            p1Won,
            stats.score,
            match.fighters[0].roundsWon
          );
          setProgress(updated);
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
            <div className="font-arcade-mono text-xs text-slate-300 arcade-text-shadow flex items-center gap-3">
              <span>BEST STREAK: <strong className="text-amber-300">{progress.bestStreak}</strong></span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>HIGH SCORE: <strong className="text-cyan-300">{progress.highScore.toLocaleString()}</strong></span>
            </div>

            <div className="flex items-center gap-1.5">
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
          <div className="flex flex-col items-center gap-6 -mt-6">
            <TitleEmblem />

            {/* Mode Selector (1P vs AI / 2P Local) */}
            <div
              role="group"
              aria-label="Game mode"
              className="flex items-center p-1 bg-slate-950/90 border-2 border-slate-600/80 shadow-[0_6px_20px_rgba(0,0,0,0.75)]"
            >
              <button
                type="button"
                onClick={() => {
                  arcadeAudio.unlock();
                  arcadeAudio.playMenuClick(false);
                  setMode('1p');
                }}
                className={`px-5 py-2 font-arcade-mono text-xs sm:text-sm font-black tracking-wider cursor-pointer transition-colors whitespace-nowrap ${
                  mode === '1p'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                1P VS AI
              </button>
              <button
                type="button"
                onClick={() => {
                  arcadeAudio.unlock();
                  arcadeAudio.playMenuClick(false);
                  setMode('2p');
                }}
                className={`px-5 py-2 font-arcade-mono text-xs sm:text-sm font-black tracking-wider cursor-pointer transition-colors whitespace-nowrap ${
                  mode === '2p'
                    ? 'bg-red-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                2P LOCAL
              </button>
            </div>

            {/* AI Difficulty Selector (shown for 1P vs AI mode) */}
            {mode === '1p' && (
              <div
                role="group"
                aria-label="AI difficulty"
                className="flex items-center p-1 bg-slate-950/90 border border-slate-600/80 shadow-[0_4px_14px_rgba(0,0,0,0.65)] -mt-3"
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

            {/* Primary CTA */}
            <button
              type="button"
              data-start="true"
              onClick={handleOpenSelect}
              className="arcade-bevel-btn motion-safe-animate animate-arcade-pulse px-12 py-3.5 bg-amber-400 text-slate-950 font-arcade-display text-3xl sm:text-4xl tracking-widest border-2 border-amber-200 cursor-pointer"
            >
              PRESS START
            </button>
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
          onFight={() => startMatch()}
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
              onClick={() => startMatch()}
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

      {/* VICTORY / REMATCH SCREEN */}
      {screen === 'gameover' && victoryStats && (
        <VictoryScreen
          stats={victoryStats}
          progress={progress}
          onRematch={() => startMatch()}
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
