import { ArrowLeft, Swords } from 'lucide-react';
import { FIGHTER_ROSTER, FIGHTER_SPECS, FighterId, GameMode } from '../game/types';
import { FighterCanvas } from './FighterCanvas';

interface CharacterSelectProps {
  mode: GameMode;
  p1Id: FighterId;
  p2Id: FighterId;
  pickingSlot: 0 | 1;
  onSelectSlot: (slot: 0 | 1) => void;
  onPickFighter: (id: FighterId) => void;
  onBack: () => void;
  onFight: () => void;
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="grid grid-cols-[54px_1fr] items-center gap-2 text-[11px] font-arcade-mono">
      <span className="text-slate-400 tracking-wide">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((pip) => (
          <span
            key={pip}
            className="h-2 flex-1 rounded-[1px]"
            style={{
              backgroundColor: pip <= value ? color : 'rgba(30, 41, 59, 0.9)',
              boxShadow: pip <= value ? `0 0 6px ${color}66` : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function CharacterSelect({
  mode,
  p1Id,
  p2Id,
  pickingSlot,
  onSelectSlot,
  onPickFighter,
  onBack,
  onFight,
}: CharacterSelectProps) {
  const p1Spec = FIGHTER_SPECS[p1Id];
  const p2Spec = FIGHTER_SPECS[p2Id];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between px-3 sm:px-6 py-3 sm:py-5 overflow-hidden bg-slate-950/78">
      {/* Header Row */}
      <div className="w-full max-w-[1160px] mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="arcade-bevel-btn flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-arcade-mono font-bold text-slate-200 bg-slate-900 border-2 border-slate-500/70 hover:border-slate-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          BACK
        </button>

        <div className="text-center">
          <h1 className="font-arcade-display text-2xl sm:text-4xl text-white arcade-text-stroke leading-none">
            SELECT FIGHTER
          </h1>
          <div className="mt-1 font-arcade-mono text-[11px] sm:text-xs text-slate-300 tracking-wider">
            {mode === '1p'
              ? '1P vs AI · Pick your fighter'
              : pickingSlot === 0
              ? '2P Local · Player 1 picking'
              : '2P Local · Player 2 picking'}
          </div>
        </div>

        {/* Active Slot Toggle */}
        <div className="flex items-center gap-1 p-1 bg-slate-900/95 border border-slate-600/80 shrink-0">
          <button
            type="button"
            onClick={() => onSelectSlot(0)}
            className={`px-2.5 py-1 text-xs font-arcade-mono font-bold cursor-pointer whitespace-nowrap ${
              pickingSlot === 0
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            P1
          </button>
          <button
            type="button"
            onClick={() => onSelectSlot(1)}
            className={`px-2.5 py-1 text-xs font-arcade-mono font-bold cursor-pointer whitespace-nowrap ${
              pickingSlot === 1
                ? 'bg-red-500 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {mode === '1p' ? 'CPU' : 'P2'}
          </button>
        </div>
      </div>

      {/* 3 Fighter Cards */}
      <div className="w-full max-w-[1060px] mx-auto grid grid-cols-3 gap-2.5 sm:gap-5 my-2 sm:my-4 items-stretch min-h-0 flex-1 max-h-[430px]">
        {FIGHTER_ROSTER.map((id) => {
          const spec = FIGHTER_SPECS[id];
          const isP1 = p1Id === id;
          const isP2 = p2Id === id;
          const isFocused = (pickingSlot === 0 && isP1) || (pickingSlot === 1 && isP2);

          return (
            <button
              key={id}
              type="button"
              onClick={() => onPickFighter(id)}
              aria-label={`Select ${spec.name}, ${spec.archetype}`}
              aria-pressed={isFocused}
              className={`group relative flex flex-col text-left overflow-hidden cursor-pointer transition-transform duration-100 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                isFocused ? 'scale-[1.02] z-10' : 'hover:scale-[1.01]'
              }`}
              style={{
                background: 'linear-gradient(180deg, rgba(16, 22, 38, 0.96) 0%, rgba(8, 12, 22, 0.98) 100%)',
                border: isP1
                  ? '3px solid #22d3ee'
                  : isP2
                  ? '3px solid #f87171'
                  : '2px solid rgba(100, 116, 139, 0.5)',
                boxShadow: isFocused ? `0 0 22px ${spec.accent}55, 0 12px 24px rgba(0,0,0,0.75)` : '0 8px 18px rgba(0,0,0,0.65)',
              }}
            >
              {/* Slot indicators */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 pointer-events-none">
                {isP1 ? (
                  <span className="px-1.5 py-0.5 bg-cyan-400 text-slate-950 font-arcade-mono text-[10px] sm:text-xs font-black">
                    P1
                  </span>
                ) : (
                  <span />
                )}
                {isP2 ? (
                  <span className="px-1.5 py-0.5 bg-red-500 text-white font-arcade-mono text-[10px] sm:text-xs font-black">
                    {mode === '1p' ? 'CPU' : 'P2'}
                  </span>
                ) : (
                  <span />
                )}
              </div>

              {/* Fighter idle frame preview (sprite sheet with procedural fallback) */}
              <div className="relative flex-1 min-h-[120px] w-full flex items-center justify-center bg-slate-950 overflow-hidden">
                <FighterCanvas
                  fighterId={id}
                  facing={id === p2Id && id !== p1Id ? -1 : 1}
                  width={260}
                  height={248}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Fighter details */}
              <div className="p-2.5 sm:p-4 border-t border-slate-700/70 flex flex-col gap-1.5 sm:gap-2">
                <div className="flex items-baseline justify-between gap-1">
                  <span
                    className="font-arcade-display text-xl sm:text-3xl leading-none arcade-text-shadow"
                    style={{ color: spec.accentLight }}
                  >
                    {spec.name}
                  </span>
                  <span className="hidden sm:inline font-arcade-mono text-[11px] text-slate-300">
                    {spec.archetype}
                  </span>
                </div>

                <div className="text-[10px] sm:text-xs font-arcade-mono text-slate-400 truncate">
                  {spec.specialName} · {spec.specialSummary}
                </div>

                <div className="hidden sm:flex flex-col gap-1.5 mt-1">
                  <StatBar label="SPD" value={spec.stats.speed} color={spec.accent} />
                  <StatBar label="PWR" value={spec.stats.power} color={spec.accent} />
                  <StatBar label="RNG" value={spec.stats.range} color={spec.accent} />
                  <StatBar label="DEF" value={spec.stats.defense} color={spec.accent} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Matchup Strip + Primary FIGHT CTA */}
      <div className="w-full max-w-[1060px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-700/60">
        <div className="flex items-center gap-3 font-arcade-mono text-xs sm:text-sm">
          <span className="font-black" style={{ color: p1Spec.accentLight }}>
            P1: {p1Spec.name}
          </span>
          <span className="text-slate-500">VS</span>
          <span className="font-black" style={{ color: p2Spec.accentLight }}>
            {mode === '1p' ? 'CPU' : 'P2'}: {p2Spec.name}
          </span>
        </div>

        <button
          type="button"
          data-fight="true"
          onClick={onFight}
          className="arcade-bevel-btn flex items-center justify-center gap-2.5 px-10 py-3 bg-amber-400 text-slate-950 font-arcade-display text-2xl sm:text-3xl tracking-wider border-2 border-amber-200 cursor-pointer w-full sm:w-auto"
        >
          <Swords className="w-6 h-6" />
          FIGHT!
        </button>
      </div>
    </div>
  );
}
