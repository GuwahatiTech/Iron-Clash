import { Pause, Tv, Volume2, VolumeX } from 'lucide-react';
import { AIDifficulty, FIGHTER_SPECS, FighterId, GameMode, ROUNDS_TO_WIN, SPECIAL_METER_COST } from '../game/types';

export interface HudSnapshot {
  p1Id: FighterId;
  p2Id: FighterId;
  p1Hp: number;
  p1DisplayHp: number;
  p1MaxHp: number;
  p1Meter: number;
  p1Rounds: number;
  p1Combo: number;
  p2Hp: number;
  p2DisplayHp: number;
  p2MaxHp: number;
  p2Meter: number;
  p2Rounds: number;
  p2Combo: number;
  timer: number;
  round: number;
  roundsToWin: number;
  mode: GameMode;
  modeLabel: string;
  aiDifficulty: AIDifficulty;
  bannerText: string;
  bannerSub: string;
}

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  crtEnabled: boolean;
  onToggleMute: () => void;
  onToggleCrt: () => void;
  onPause: () => void;
}

function RoundPips({ won, total, align }: { won: number; total: number; align: 'left' | 'right' }) {
  const pips = [];
  for (let i = 0; i < total; i++) {
    const filled = i < won;
    pips.push(
      <span
        key={i}
        className={`inline-block w-3.5 h-3.5 rotate-45 border-2 transition-transform duration-150 ${
          filled
            ? 'bg-amber-400 border-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.9)] scale-110'
            : 'bg-slate-900/90 border-slate-500/80'
        }`}
        aria-hidden="true"
      />
    );
  }
  return (
    <div
      className={`flex items-center gap-2.5 ${align === 'right' ? 'justify-start' : 'justify-end'}`}
      aria-label={`${won} of ${total} rounds won`}
    >
      {pips}
    </div>
  );
}

export function GameHud({ hud, muted, crtEnabled, onToggleMute, onToggleCrt, onPause }: GameHudProps) {
  const p1Spec = FIGHTER_SPECS[hud.p1Id];
  const p2Spec = FIGHTER_SPECS[hud.p2Id];

  const p1HpPct = Math.max(0, Math.min(100, (hud.p1Hp / hud.p1MaxHp) * 100));
  const p1GhostPct = Math.max(p1HpPct, Math.min(100, (hud.p1DisplayHp / hud.p1MaxHp) * 100));
  const p2HpPct = Math.max(0, Math.min(100, (hud.p2Hp / hud.p2MaxHp) * 100));
  const p2GhostPct = Math.max(p2HpPct, Math.min(100, (hud.p2DisplayHp / hud.p2MaxHp) * 100));

  const p1Ready = hud.p1Meter >= SPECIAL_METER_COST;
  const p2Ready = hud.p2Meter >= SPECIAL_METER_COST;
  const lowTime = hud.timer <= 15;

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between">
      {/* Top arcade HUD strip */}
      <div className="w-full px-3 sm:px-5 pt-2.5 sm:pt-3.5">
        <div className="max-w-[1380px] mx-auto grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-4">
          {/* Player 1 Cluster */}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-end justify-between gap-2 px-0.5">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-arcade-display text-lg sm:text-2xl leading-none text-white arcade-text-stroke truncate">
                  {p1Spec.name}
                </span>
                <span className="font-arcade-mono text-[11px] sm:text-xs font-bold text-slate-300 arcade-text-shadow">
                  P1
                </span>
              </div>
              <RoundPips won={hud.p1Rounds} total={hud.roundsToWin || ROUNDS_TO_WIN} align="left" />
            </div>

            {/* Beveled Health Bar with trailing ghost drain */}
            <div
              className="relative h-5 sm:h-7 bg-slate-950/95 border-2 border-slate-500/80 overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.7)]"
              role="progressbar"
              aria-label={`${p1Spec.name} health`}
              aria-valuenow={Math.round(hud.p1Hp)}
              aria-valuemin={0}
              aria-valuemax={hud.p1MaxHp}
            >
              <div
                className="absolute inset-y-0 right-0 bg-amber-300/90 transition-none"
                style={{ width: `${p1GhostPct}%` }}
              />
              <div
                className="absolute inset-y-0 right-0"
                style={{
                  width: `${p1HpPct}%`,
                  background: `linear-gradient(180deg, ${p1Spec.accentLight} 0%, ${p1Spec.accent} 65%, ${p1Spec.accentDark} 100%)`,
                }}
              />
              <div className="absolute inset-x-0 top-0 h-1 bg-white/30" />
              {p1HpPct <= 25 && (
                <div className="absolute inset-0 border-2 border-red-400/90 animate-pixel-blink" />
              )}
            </div>

            {/* Special Meter Bar */}
            <div className="flex items-center gap-2">
              <div className="relative h-2.5 sm:h-3 flex-1 bg-slate-950/95 border border-slate-600/80 overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 ${p1Ready ? 'bg-cyan-300' : 'bg-sky-600/80'}`}
                  style={{ width: `${Math.min(100, hud.p1Meter)}%` }}
                />
                {/* 50% special threshold tick */}
                <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/80" />
              </div>
              <span
                className={`font-arcade-mono text-[10px] sm:text-xs font-bold arcade-text-shadow whitespace-nowrap shrink-0 ${
                  p1Ready ? 'text-amber-300 animate-pixel-blink' : 'text-slate-400'
                }`}
              >
                {p1Ready ? 'SP READY' : `${Math.floor(hud.p1Meter)}%`}
              </span>
            </div>

            {hud.p1Combo >= 2 && (
              <div className="mt-1 self-start font-arcade-display text-lg sm:text-2xl text-amber-300 arcade-text-stroke leading-none">
                {hud.p1Combo} HIT COMBO
              </div>
            )}
          </div>

          {/* Center Round Timer */}
          <div className="flex flex-col items-center shrink-0">
            <div className="font-arcade-mono text-[9px] sm:text-[11px] font-bold text-slate-300 tracking-wider arcade-text-shadow leading-none mb-1 whitespace-nowrap">
              {hud.modeLabel ? hud.modeLabel : `R${hud.round}`}
            </div>
            <div
              className={`w-14 sm:w-20 h-11 sm:h-14 flex items-center justify-center bg-slate-950/95 border-2 shadow-[0_4px_14px_rgba(0,0,0,0.8)] ${
                lowTime ? 'border-red-500' : 'border-amber-400/85'
              }`}
            >
              <span
                className={`font-arcade-mono font-black text-2xl sm:text-4xl leading-none ${
                  lowTime ? 'text-red-400 animate-pixel-blink' : 'text-amber-300'
                }`}
              >
                {Math.ceil(hud.timer).toString().padStart(2, '0')}
              </span>
            </div>
          </div>

          {/* Player 2 Cluster */}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-end justify-between gap-2 px-0.5">
              <RoundPips won={hud.p2Rounds} total={hud.roundsToWin || ROUNDS_TO_WIN} align="right" />
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-arcade-mono text-[11px] sm:text-xs font-bold text-slate-300 arcade-text-shadow uppercase">
                  {hud.mode === '2p' ? 'P2' : `CPU · ${hud.aiDifficulty}`}
                </span>
                <span className="font-arcade-display text-lg sm:text-2xl leading-none text-white arcade-text-stroke truncate">
                  {p2Spec.name}
                </span>
              </div>
            </div>

            {/* Beveled Health Bar */}
            <div
              className="relative h-5 sm:h-7 bg-slate-950/95 border-2 border-slate-500/80 overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.7)]"
              role="progressbar"
              aria-label={`${p2Spec.name} health`}
              aria-valuenow={Math.round(hud.p2Hp)}
              aria-valuemin={0}
              aria-valuemax={hud.p2MaxHp}
            >
              <div
                className="absolute inset-y-0 left-0 bg-amber-300/90 transition-none"
                style={{ width: `${p2GhostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: `${p2HpPct}%`,
                  background: `linear-gradient(180deg, ${p2Spec.accentLight} 0%, ${p2Spec.accent} 65%, ${p2Spec.accentDark} 100%)`,
                }}
              />
              <div className="absolute inset-x-0 top-0 h-1 bg-white/30" />
              {p2HpPct <= 25 && (
                <div className="absolute inset-0 border-2 border-red-400/90 animate-pixel-blink" />
              )}
            </div>

            {/* Special Meter Bar */}
            <div className="flex items-center gap-2">
              <span
                className={`font-arcade-mono text-[10px] sm:text-xs font-bold arcade-text-shadow whitespace-nowrap shrink-0 ${
                  p2Ready ? 'text-amber-300 animate-pixel-blink' : 'text-slate-400'
                }`}
              >
                {p2Ready ? 'SP READY' : `${Math.floor(hud.p2Meter)}%`}
              </span>
              <div className="relative h-2.5 sm:h-3 flex-1 bg-slate-950/95 border border-slate-600/80 overflow-hidden">
                <div
                  className={`absolute inset-y-0 right-0 ${p2Ready ? 'bg-amber-300' : 'bg-rose-600/80'}`}
                  style={{ width: `${Math.min(100, hud.p2Meter)}%` }}
                />
                <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/80" />
              </div>
            </div>

            {hud.p2Combo >= 2 && (
              <div className="mt-1 self-end font-arcade-display text-lg sm:text-2xl text-amber-300 arcade-text-stroke leading-none">
                {hud.p2Combo} HIT COMBO
              </div>
            )}
          </div>
        </div>

        {/* Compact top-right utility buttons positioned cleanly below HUD bar edge */}
        <div className="fixed top-20 right-3 sm:right-5 flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-pressed={crtEnabled}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCrt();
            }}
            aria-label={crtEnabled ? 'Disable CRT scanlines' : 'Enable CRT scanlines'}
            title={crtEnabled ? 'CRT Scanlines On (C)' : 'CRT Scanlines Off (C)'}
            className={`w-9 h-9 flex items-center justify-center bg-slate-950/85 border cursor-pointer active:translate-y-0.5 ${
              crtEnabled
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
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            className="w-9 h-9 flex items-center justify-center bg-slate-950/85 border border-slate-500/70 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 active:translate-y-0.5 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game"
            title="Pause (P / Esc)"
            className="w-9 h-9 flex items-center justify-center bg-slate-950/85 border border-slate-500/70 text-slate-200 hover:border-amber-400 hover:text-amber-300 active:translate-y-0.5 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Round / FIGHT / KO Callout Banner */}
      {hud.bannerText && (
        <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none z-25">
          <div className="animate-banner-pop flex flex-col items-center text-center px-4">
            <div
              className={`font-arcade-display text-6xl sm:text-8xl leading-none tracking-wider arcade-text-stroke ${
                hud.bannerText === 'KO!'
                  ? 'text-red-500'
                  : hud.bannerText === 'FIGHT!'
                  ? 'text-amber-300'
                  : 'text-white'
              }`}
            >
              {hud.bannerText}
            </div>
            {hud.bannerSub && (
              <div className="mt-2 font-arcade-mono text-sm sm:text-lg font-bold tracking-widest text-cyan-200 arcade-text-shadow">
                {hud.bannerSub}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle bottom control bar on desktop (hidden on touch/mobile where touch controls sit) */}
      <div className="hidden md:flex items-center justify-center pb-2.5 text-[11px] font-arcade-mono text-slate-300/80 arcade-text-shadow gap-6">
        <span>P1: A/D Move · W Jump · S Block · F Light · G Heavy · H Special</span>
        {hud.mode === '2p' && (
          <span>P2: ←/→ Move · ↑ Jump · ↓ Block · J Light · K Heavy · L Special</span>
        )}
      </div>
    </div>
  );
}
