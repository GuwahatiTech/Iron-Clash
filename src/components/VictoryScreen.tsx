import { ArrowRight, Home, RotateCcw, Users } from 'lucide-react';
import { FIGHTER_SPECS, MatchStats, PlayerProgress } from '../game/types';
import { FighterCanvas } from './FighterCanvas';

interface VictoryScreenProps {
  stats: MatchStats;
  progress: PlayerProgress;
  /** Optional custom banner line for Career / Tournament / Death mode */
  modeTag?: string;
  /** Optional reward/status pill line (e.g., "+180 CREDITS", "HP RECOVERED +170") */
  modeNote?: string;
  /** Label for the primary action button */
  primaryLabel?: string;
  /** Whether primary button represents advancing vs replaying */
  primaryAdvance?: boolean;
  onRematch: () => void;
  onCharacterSelect: () => void;
  onTitle: () => void;
}

export function VictoryScreen({
  stats,
  progress,
  modeTag,
  modeNote,
  primaryLabel = 'REMATCH',
  primaryAdvance = false,
  onRematch,
  onCharacterSelect,
  onTitle,
}: VictoryScreenProps) {
  const winnerSpec = FIGHTER_SPECS[stats.winnerId];
  const winnerLabel =
    stats.mode === '2p'
      ? stats.winnerIndex === 0
        ? 'PLAYER 1 WINS'
        : 'PLAYER 2 WINS'
      : stats.winnerIndex === 0
      ? 'VICTORY'
      : 'DEFEAT';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center px-4 py-4 bg-slate-950/80 overflow-hidden">
      <div className="arcade-panel w-full max-w-[660px] p-5 sm:p-7 flex flex-col items-center gap-4 sm:gap-5">
        {/* KO & Winner Header */}
        <div className="text-center">
          <div className="font-arcade-mono text-xs sm:text-sm font-bold tracking-[0.2em] text-red-400">
            {modeTag ?? 'KO · BEST OF 3 COMPLETE'}
          </div>
          <h2
            className="font-arcade-display text-4xl sm:text-6xl leading-none mt-1 arcade-text-stroke"
            style={{ color: stats.winnerIndex === 0 ? '#fde047' : '#f87171' }}
          >
            {winnerLabel}
          </h2>
          <div className="mt-1 font-arcade-mono text-xs sm:text-sm text-slate-300">
            {winnerSpec.name} ({winnerSpec.archetype})
            {stats.perfectRound ? ' · PERFECT ROUND' : ''}
          </div>
          {modeNote && (
            <div className="mt-2 inline-block px-3 py-1 bg-slate-950/90 border border-amber-400/70 font-arcade-mono text-xs font-black text-amber-300">
              {modeNote}
            </div>
          )}
        </div>

        {/* Winner Portrait & Match Stats */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-4 items-center">
          <div className="mx-auto w-[150px] h-[150px] sm:w-[190px] sm:h-[190px] border-2 border-slate-600/80 bg-slate-950 overflow-hidden">
            <FighterCanvas
              fighterId={stats.winnerId}
              width={190}
              height={190}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-arcade-mono">
            <div className="bg-slate-950/90 border border-slate-700/80 p-3">
              <div className="text-[11px] text-slate-400">ROUNDS</div>
              <div className="text-2xl font-black text-white mt-0.5">
                {stats.roundsP1} - {stats.roundsP2}
              </div>
            </div>
            <div className="bg-slate-950/90 border border-slate-700/80 p-3">
              <div className="text-[11px] text-slate-400">SCORE</div>
              <div className="text-2xl font-black text-amber-300 mt-0.5">
                {stats.score.toLocaleString()}
              </div>
            </div>
            <div className="bg-slate-950/90 border border-slate-700/80 p-3">
              <div className="text-[11px] text-slate-400">MAX COMBO</div>
              <div className="text-2xl font-black text-cyan-300 mt-0.5">
                {Math.max(stats.maxComboP1, stats.maxComboP2)} HIT
              </div>
            </div>
            <div className="bg-slate-950/90 border border-slate-700/80 p-3">
              <div className="text-[11px] text-slate-400">WIN STREAK</div>
              <div className="text-2xl font-black text-emerald-300 mt-0.5">
                {progress.winStreak}{' '}
                <span className="text-xs text-slate-400 font-normal">BEST {progress.bestStreak}</span>
              </div>
            </div>
            <div className="col-span-2 flex items-center justify-between text-xs text-slate-400 px-1 pt-1 border-t border-slate-800">
              <span>Damage P1: {stats.damageP1}</span>
              <span>
                Damage {stats.mode === '2p' ? 'P2' : 'CPU'}: {stats.damageP2}
              </span>
              <span>Time: {stats.totalTime}s</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onRematch}
            className="arcade-bevel-btn flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-amber-400 text-slate-950 font-arcade-display text-2xl border-2 border-amber-200 cursor-pointer"
          >
            {primaryAdvance ? <ArrowRight className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={onCharacterSelect}
            className="arcade-bevel-btn flex items-center justify-center gap-2 py-3 px-5 bg-slate-800 text-white font-arcade-mono text-xs sm:text-sm font-bold border-2 border-slate-500/80 hover:border-cyan-400 cursor-pointer whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            FIGHTERS
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="arcade-bevel-btn flex items-center justify-center gap-2 py-3 px-4 bg-slate-900 text-slate-200 font-arcade-mono text-xs sm:text-sm font-bold border-2 border-slate-600/80 hover:border-slate-300 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            TITLE
          </button>
        </div>
      </div>
    </div>
  );
}
