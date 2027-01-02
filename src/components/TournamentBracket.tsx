import { ArrowLeft, RotateCcw, Swords, Trophy, XCircle } from 'lucide-react';
import {
  TournamentMatch,
  TournamentState,
  getTournamentDifficulty,
  getTournamentOpponentId,
} from '../game/modes';
import { FIGHTER_SPECS, FighterId } from '../game/types';
import { FighterCanvas } from './FighterCanvas';

interface TournamentBracketProps {
  tournament: TournamentState;
  tournamentsWon: number;
  onFightNext: () => void;
  onNewTournament: () => void;
  onBack: () => void;
}

function BracketSlot({
  id,
  isWinner,
  isPlayer,
}: {
  id: FighterId | null;
  isWinner: boolean;
  isPlayer: boolean;
}) {
  const spec = id ? FIGHTER_SPECS[id] : null;
  return (
    <div
      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 font-arcade-mono text-xs border-b last:border-b-0 border-slate-800 ${
        isWinner
          ? 'bg-emerald-950/45 text-white font-black'
          : isPlayer
          ? 'bg-cyan-950/40 text-cyan-200 font-bold'
          : 'text-slate-300'
      }`}
    >
      <span className="truncate" style={{ color: spec && (isWinner || isPlayer) ? spec.accentLight : undefined }}>
        {spec ? spec.name : 'TBD'}
      </span>
      {isWinner && <span className="text-[9px] text-emerald-300 font-black">W</span>}
    </div>
  );
}

function MatchCard({ match, playerId }: { match: TournamentMatch; playerId: FighterId }) {
  const highlight = match.isPlayerMatch && !match.winner;
  return (
    <div
      className={`bg-slate-950/92 overflow-hidden border-2 ${
        highlight
          ? 'border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
          : match.isPlayerMatch
          ? 'border-cyan-500/70'
          : 'border-slate-700/80'
      }`}
    >
      <BracketSlot
        id={match.a}
        isWinner={match.winner !== null && match.winner === match.a}
        isPlayer={match.a === playerId}
      />
      <BracketSlot
        id={match.b}
        isWinner={match.winner !== null && match.winner === match.b}
        isPlayer={match.b === playerId}
      />
    </div>
  );
}

export function TournamentBracket({
  tournament,
  tournamentsWon,
  onFightNext,
  onNewTournament,
  onBack,
}: TournamentBracketProps) {
  const oppId = getTournamentOpponentId(tournament);
  const oppSpec = oppId ? FIGHTER_SPECS[oppId] : null;
  const playerSpec = FIGHTER_SPECS[tournament.playerId];
  const nextDiff = getTournamentDifficulty(tournament);
  const stageName = tournament.stage === 0 ? 'QUARTERFINAL' : tournament.stage === 1 ? 'SEMIFINAL' : 'GRAND FINAL';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between px-3 sm:px-6 py-3 sm:py-4 overflow-hidden bg-slate-950/86">
      {/* Header */}
      <div className="w-full max-w-[1260px] mx-auto flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="arcade-bevel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-arcade-mono font-bold text-slate-200 bg-slate-900 border-2 border-slate-500/70 hover:border-slate-300 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          TITLE
        </button>

        <div className="text-center">
          <h1 className="font-arcade-display text-2xl sm:text-4xl text-violet-300 arcade-text-stroke leading-none">
            TOURNAMENT BRACKET
          </h1>
          <div className="mt-0.5 font-arcade-mono text-[10px] sm:text-xs text-slate-300 tracking-wider">
            8-FIGHTER KNOCKOUT · {stageName} · TROPHIES: {tournamentsWon}
          </div>
        </div>

        <button
          type="button"
          onClick={onNewTournament}
          className="arcade-bevel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-arcade-mono font-bold text-slate-200 bg-slate-900 border-2 border-slate-600/80 hover:border-violet-400 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          NEW
        </button>
      </div>

      {/* Bracket Grid */}
      <div className="w-full max-w-[1260px] mx-auto flex-1 min-h-0 my-3 grid grid-cols-1 md:grid-cols-3 gap-4 items-center overflow-y-auto md:overflow-hidden">
        {/* Quarterfinals */}
        <div className="flex flex-col gap-2.5">
          <div className="font-arcade-mono text-[11px] font-bold text-slate-400 tracking-widest text-center">
            QUARTERFINALS
          </div>
          {tournament.quarterfinals.map((m) => (
            <MatchCard key={m.id} match={m} playerId={tournament.playerId} />
          ))}
        </div>

        {/* Semifinals */}
        <div className="flex flex-col gap-8">
          <div className="font-arcade-mono text-[11px] font-bold text-slate-400 tracking-widest text-center">
            SEMIFINALS
          </div>
          {tournament.semifinals.map((m) => (
            <MatchCard key={m.id} match={m} playerId={tournament.playerId} />
          ))}
        </div>

        {/* Grand Final + Status Card */}
        <div className="flex flex-col gap-4">
          <div className="font-arcade-mono text-[11px] font-bold text-amber-300 tracking-widest text-center">
            GRAND FINAL
          </div>
          <MatchCard match={tournament.final} playerId={tournament.playerId} />

          {/* Active Matchup / Outcome Panel */}
          <div className="arcade-panel p-4 flex flex-col items-center text-center gap-2.5">
            {tournament.status === 'champion' ? (
              <>
                <Trophy className="w-12 h-12 text-amber-300" />
                <div className="font-arcade-display text-3xl text-amber-300 arcade-text-stroke leading-none">
                  CHAMPION!
                </div>
                <div className="font-arcade-mono text-xs text-slate-300">
                  {playerSpec.name} wins the 8-Fighter Tournament!
                </div>
                <button
                  type="button"
                  onClick={onNewTournament}
                  className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-amber-400 text-slate-950 font-arcade-display text-2xl border-2 border-amber-200 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" />
                  NEW BRACKET
                </button>
              </>
            ) : tournament.status === 'eliminated' ? (
              <>
                <XCircle className="w-11 h-11 text-rose-400" />
                <div className="font-arcade-display text-3xl text-rose-400 arcade-text-stroke leading-none">
                  ELIMINATED
                </div>
                <div className="font-arcade-mono text-xs text-slate-300">
                  Knocked out in the {stageName}.
                </div>
                <button
                  type="button"
                  onClick={onNewTournament}
                  className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-amber-400 text-slate-950 font-arcade-display text-2xl border-2 border-amber-200 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" />
                  RETRY BRACKET
                </button>
              </>
            ) : oppSpec && oppId ? (
              <>
                <div className="font-arcade-mono text-[10px] font-bold text-amber-300 tracking-wider">
                  NEXT: {stageName} · CPU {nextDiff.toUpperCase()}
                </div>
                <div className="flex items-center justify-center gap-3 w-full">
                  <div className="w-16 h-16 bg-slate-950 border border-cyan-500/60 overflow-hidden">
                    <FighterCanvas fighterId={tournament.playerId} facing={1} width={64} height={64} className="w-full h-full object-contain" />
                  </div>
                  <span className="font-arcade-mono text-xs font-black text-slate-400">VS</span>
                  <div className="w-16 h-16 bg-slate-950 border border-red-500/60 overflow-hidden">
                    <FighterCanvas fighterId={oppId} facing={-1} width={64} height={64} className="w-full h-full object-contain" />
                  </div>
                </div>
                <div className="font-arcade-mono text-xs text-slate-200">
                  <strong style={{ color: playerSpec.accentLight }}>{playerSpec.name}</strong> vs{' '}
                  <strong style={{ color: oppSpec.accentLight }}>{oppSpec.name}</strong>
                </div>
                <button
                  type="button"
                  data-fight="true"
                  onClick={onFightNext}
                  className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-amber-400 text-slate-950 font-arcade-display text-2xl border-2 border-amber-200 cursor-pointer"
                >
                  <Swords className="w-5 h-5" />
                  FIGHT MATCH
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="w-full max-w-[1260px] mx-auto pt-2 border-t border-slate-800 shrink-0 text-center font-arcade-mono text-[11px] text-slate-400">
        Single elimination · Best of 3 rounds · Grand Final is locked to HARD difficulty.
      </div>
    </div>
  );
}
