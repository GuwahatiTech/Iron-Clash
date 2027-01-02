import { useMemo, useState } from 'react';
import { ArrowLeft, Shuffle, Swords } from 'lucide-react';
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

type GenderFilter = 'all' | 'male' | 'female';

const SPECIAL_STYLE_TAG: Record<'rush' | 'projectile' | 'quake', string> = {
  rush: 'RSH',
  projectile: 'PRJ',
  quake: 'QKE',
};

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="grid grid-cols-[34px_1fr] items-center gap-1.5 text-[10px] font-arcade-mono">
      <span className="text-slate-400 tracking-wide">{label}</span>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((pip) => (
          <span
            key={pip}
            className="h-1.5 flex-1 rounded-[1px]"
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

function FighterPreviewPanel({
  slotLabel,
  slotColor,
  borderColor,
  id,
  facing,
  active,
  onFocus,
}: {
  slotLabel: string;
  slotColor: string;
  borderColor: string;
  id: FighterId;
  facing: 1 | -1;
  active: boolean;
  onFocus: () => void;
}) {
  const spec = FIGHTER_SPECS[id];
  return (
    <button
      type="button"
      onClick={onFocus}
      className="relative flex flex-col text-left overflow-hidden h-full cursor-pointer transition-all duration-150 focus-visible:outline-2 focus-visible:outline-amber-300"
      style={{
        background: 'linear-gradient(180deg, rgba(16, 22, 38, 0.96) 0%, rgba(8, 12, 22, 0.98) 100%)',
        border: active ? `3px solid ${borderColor}` : '2px solid rgba(100, 116, 139, 0.45)',
        boxShadow: active
          ? `0 0 22px ${spec.accent}45, 0 12px 24px rgba(0,0,0,0.72)`
          : '0 8px 18px rgba(0,0,0,0.55)',
      }}
    >
      {/* Top corner slot + gender label */}
      <div className="flex items-center justify-between px-2.5 pt-2 pb-1 z-10">
        <span className={`px-1.5 py-0.5 font-arcade-mono text-[10px] font-black ${slotColor}`}>
          {slotLabel}
        </span>
        <span className="font-arcade-mono text-[10px] font-bold tracking-wider text-slate-300 px-1.5 py-0.5 bg-slate-900/90 border border-slate-700/70">
          {spec.gender === 'female' ? 'F' : 'M'} · {SPECIAL_STYLE_TAG[spec.specialStyle]}
        </span>
      </div>

      {/* Live canvas preview */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-slate-950 overflow-hidden">
        <FighterCanvas
          fighterId={id}
          facing={facing}
          width={240}
          height={250}
          className="w-full h-full object-contain"
        />
      </div>

      {/* Compact fighter specs */}
      <div className="px-2.5 py-2 border-t border-slate-700/70 flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-1.5">
          <span
            className="font-arcade-display text-xl lg:text-2xl leading-none arcade-text-shadow truncate"
            style={{ color: spec.accentLight }}
          >
            {spec.name}
          </span>
          <span className="hidden xl:inline font-arcade-mono text-[10px] text-slate-300 truncate">
            {spec.archetype}
          </span>
        </div>

        <div className="text-[10px] font-arcade-mono text-slate-400 truncate">
          {spec.specialName}
        </div>

        <div className="flex flex-col gap-1 mt-0.5">
          <StatBar label="SPD" value={spec.stats.speed} color={spec.accent} />
          <StatBar label="PWR" value={spec.stats.power} color={spec.accent} />
          <StatBar label="RNG" value={spec.stats.range} color={spec.accent} />
          <StatBar label="DEF" value={spec.stats.defense} color={spec.accent} />
        </div>
      </div>
    </button>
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
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('all');

  const p1Spec = FIGHTER_SPECS[p1Id];
  const p2Spec = FIGHTER_SPECS[p2Id];

  const counts = useMemo(() => {
    let male = 0;
    let female = 0;
    for (const id of FIGHTER_ROSTER) {
      if (FIGHTER_SPECS[id].gender === 'female') female++;
      else male++;
    }
    return { total: FIGHTER_ROSTER.length, male, female };
  }, []);

  const visibleRoster = useMemo(() => {
    if (genderFilter === 'all') return FIGHTER_ROSTER;
    return FIGHTER_ROSTER.filter((id) => FIGHTER_SPECS[id].gender === genderFilter);
  }, [genderFilter]);

  const handleRandomPick = () => {
    if (visibleRoster.length === 0) return;
    const currentId = pickingSlot === 0 ? p1Id : p2Id;
    const pool = visibleRoster.length > 1 ? visibleRoster.filter((id) => id !== currentId) : visibleRoster;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    onPickFighter(picked);
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between px-2.5 sm:px-5 py-2.5 sm:py-3.5 overflow-hidden bg-slate-950/82">
      {/* Header Row */}
      <div className="w-full max-w-[1320px] mx-auto flex items-center justify-between gap-2 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="arcade-bevel-btn flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-arcade-mono font-bold text-slate-200 bg-slate-900 border-2 border-slate-500/70 hover:border-slate-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          BACK
        </button>

        <div className="text-center min-w-0">
          <h1 className="font-arcade-display text-xl sm:text-3xl text-white arcade-text-stroke leading-none truncate">
            SELECT FIGHTER
          </h1>
          <div className="mt-0.5 font-arcade-mono text-[10px] sm:text-[11px] text-slate-300 tracking-wider truncate">
            {counts.total} FIGHTERS · {counts.male}M / {counts.female}F ·{' '}
            {mode === 'career'
              ? 'CAREER MODE · PICK YOUR FIGHTER'
              : mode === 'tournament'
              ? 'TOURNAMENT · PICK YOUR FIGHTER'
              : mode === 'death'
              ? 'DEATH MODE · 1 ROUND SURVIVAL'
              : mode === '1p'
              ? '1P vs AI'
              : pickingSlot === 0
              ? 'P1 PICKING'
              : 'P2 PICKING'}
          </div>
        </div>

        {/* Active Slot Toggle */}
        {(mode === '1p' || mode === '2p') ? (
          <div className="flex items-center gap-1 p-0.5 bg-slate-900/95 border border-slate-600/80 shrink-0">
            <button
              type="button"
              onClick={() => onSelectSlot(0)}
              className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-arcade-mono font-bold cursor-pointer whitespace-nowrap ${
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
              className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-arcade-mono font-bold cursor-pointer whitespace-nowrap ${
                pickingSlot === 1
                  ? 'bg-red-500 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {mode === '1p' ? 'CPU' : 'P2'}
            </button>
          </div>
        ) : (
          <div className="px-2.5 py-1 bg-slate-900/95 border border-amber-400/70 font-arcade-mono text-[10px] font-black text-amber-300 shrink-0 uppercase">
            {mode}
          </div>
        )}
      </div>

      {/* Main 3-Column Roster Stage (Desktop) / Compact Stacked (Mobile) */}
      <div className="w-full max-w-[1320px] mx-auto flex-1 min-h-0 my-2 sm:my-3 grid grid-cols-1 md:grid-cols-[190px_1fr_190px] lg:grid-cols-[225px_1fr_225px] gap-2.5 sm:gap-3.5 overflow-hidden">
        {/* P1 Preview (Desktop left) */}
        <div className="hidden md:block min-h-0">
          <FighterPreviewPanel
            slotLabel="P1"
            slotColor="bg-cyan-400 text-slate-950"
            borderColor="#22d3ee"
            id={p1Id}
            facing={1}
            active={pickingSlot === 0}
            onFocus={() => onSelectSlot(0)}
          />
        </div>

        {/* Center Roster Grid Panel */}
        <div className="flex flex-col min-h-0 overflow-hidden bg-slate-950/75 border border-slate-700/70 p-2 sm:p-2.5">
          {/* Mobile Mini Matchup Strip */}
          <div className="flex md:hidden items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => onSelectSlot(0)}
              className={`flex items-center gap-2 flex-1 min-w-0 p-1 bg-slate-900/90 border cursor-pointer ${
                pickingSlot === 0 ? 'border-cyan-400' : 'border-slate-700/70'
              }`}
            >
              <FighterCanvas fighterId={p1Id} facing={1} width={44} height={44} className="w-10 h-10 shrink-0" />
              <div className="min-w-0 text-left">
                <div className="text-[9px] font-arcade-mono font-bold text-cyan-400">P1</div>
                <div className="font-arcade-display text-sm leading-none truncate" style={{ color: p1Spec.accentLight }}>
                  {p1Spec.name}
                </div>
              </div>
            </button>
            <span className="font-arcade-mono text-[10px] text-slate-500 font-bold">VS</span>
            <button
              type="button"
              onClick={() => onSelectSlot(1)}
              className={`flex items-center justify-end gap-2 flex-1 min-w-0 p-1 bg-slate-900/90 border cursor-pointer ${
                pickingSlot === 1 ? 'border-red-400' : 'border-slate-700/70'
              }`}
            >
              <div className="min-w-0 text-right">
                <div className="text-[9px] font-arcade-mono font-bold text-red-400">{mode === '1p' ? 'CPU' : 'P2'}</div>
                <div className="font-arcade-display text-sm leading-none truncate" style={{ color: p2Spec.accentLight }}>
                  {p2Spec.name}
                </div>
              </div>
              <FighterCanvas fighterId={p2Id} facing={-1} width={44} height={44} className="w-10 h-10 shrink-0" />
            </button>
          </div>

          {/* Filter & Random Toolbar */}
          <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
            <div className="flex items-center gap-1">
              {([
                { key: 'all', label: `ALL (${counts.total})` },
                { key: 'male', label: `MALE (${counts.male})` },
                { key: 'female', label: `FEMALE (${counts.female})` },
              ] as const).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setGenderFilter(tab.key)}
                  className={`px-2 py-1 text-[10px] font-arcade-mono font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                    genderFilter === tab.key
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRandomPick}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-arcade-mono font-bold bg-slate-900/90 text-slate-200 border border-slate-600 hover:border-amber-300 hover:text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
              title="Random fighter"
            >
              <Shuffle className="w-3 h-3" />
              RNG
            </button>
          </div>

          {/* 31-Fighter Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 auto-rows-fr gap-1.5">
            {visibleRoster.map((id) => {
              const spec = FIGHTER_SPECS[id];
              const isP1 = p1Id === id;
              const isP2 = p2Id === id;
              const isFocused = (pickingSlot === 0 && isP1) || (pickingSlot === 1 && isP2);
              const isBoth = isP1 && isP2;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onPickFighter(id)}
                  aria-label={`Select ${spec.name}, ${spec.gender}, ${spec.archetype}`}
                  aria-pressed={isFocused}
                  className={`group relative flex flex-col justify-between p-1.5 text-left cursor-pointer transition-transform duration-100 min-h-[54px] focus-visible:outline-2 focus-visible:outline-amber-300 overflow-hidden ${
                    isFocused ? 'scale-[1.03] z-10' : 'hover:scale-[1.02]'
                  }`}
                  style={{
                    background: isFocused
                      ? `linear-gradient(160deg, ${spec.accent}33 0%, rgba(12, 18, 32, 0.98) 72%)`
                      : 'linear-gradient(180deg, rgba(20, 28, 46, 0.94) 0%, rgba(9, 13, 24, 0.98) 100%)',
                    border: isBoth
                      ? '2px solid #facc15'
                      : isP1
                      ? '2px solid #22d3ee'
                      : isP2
                      ? '2px solid #f87171'
                      : '1px solid rgba(100, 116, 139, 0.45)',
                    boxShadow: isFocused ? `0 0 12px ${spec.accent}66` : 'none',
                  }}
                >
                  {/* Accent top bar */}
                  <span
                    className="absolute top-0 left-0 right-0 h-[3px]"
                    style={{ backgroundColor: spec.accent }}
                  />

                  {/* Top row: gender + P1/P2 tag */}
                  <div className="flex items-center justify-between gap-0.5 w-full mt-0.5">
                    <span
                      className="font-arcade-mono text-[9px] font-bold leading-none"
                      style={{ color: spec.gender === 'female' ? '#f9a8d4' : '#93c5fd' }}
                    >
                      {spec.gender === 'female' ? 'F' : 'M'}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {isP1 && (
                        <span className="px-1 bg-cyan-400 text-slate-950 font-arcade-mono text-[8px] font-black leading-tight">
                          1P
                        </span>
                      )}
                      {isP2 && (
                        <span className="px-1 bg-red-500 text-white font-arcade-mono text-[8px] font-black leading-tight">
                          {mode === '1p' ? 'AI' : '2P'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Center/bottom fighter name & archetype cue */}
                  <div className="min-w-0 w-full mt-auto">
                    <div
                      className="font-arcade-display text-sm sm:text-[15px] leading-none truncate"
                      style={{ color: isFocused ? '#ffffff' : spec.accentLight }}
                    >
                      {spec.name}
                    </div>
                    <div className="flex items-center justify-between text-[8px] font-arcade-mono text-slate-400 leading-none mt-1">
                      <span className="truncate">{SPECIAL_STYLE_TAG[spec.specialStyle]}</span>
                      <span>P{spec.stats.power}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* P2/CPU Preview (Desktop right) */}
        <div className="hidden md:block min-h-0">
          <FighterPreviewPanel
            slotLabel={mode === '1p' ? 'CPU' : 'P2'}
            slotColor="bg-red-500 text-white"
            borderColor="#f87171"
            id={p2Id}
            facing={-1}
            active={pickingSlot === 1}
            onFocus={() => onSelectSlot(1)}
          />
        </div>
      </div>

      {/* Bottom Matchup Strip + Primary FIGHT CTA */}
      <div className="w-full max-w-[1320px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-slate-700/60 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 font-arcade-mono text-[11px] sm:text-sm min-w-0">
          <span className="font-black truncate" style={{ color: p1Spec.accentLight }}>
            P1: {p1Spec.name}
          </span>
          {(mode === '1p' || mode === '2p') && (
            <>
              <span className="text-slate-500 font-bold">VS</span>
              <span className="font-black truncate" style={{ color: p2Spec.accentLight }}>
                {mode === '1p' ? 'CPU' : 'P2'}: {p2Spec.name}
              </span>
            </>
          )}
          {mode === 'career' && <span className="text-amber-300 text-xs">· 10-BOUT CHAMPIONSHIP</span>}
          {mode === 'tournament' && <span className="text-violet-300 text-xs">· 8-FIGHTER BRACKET</span>}
          {mode === 'death' && <span className="text-rose-400 text-xs">· 1 ROUND · HP CARRIES OVER</span>}
        </div>

        <button
          type="button"
          data-fight="true"
          onClick={onFight}
          className="arcade-bevel-btn flex items-center justify-center gap-2 px-8 sm:px-10 py-2 sm:py-2.5 bg-amber-400 text-slate-950 font-arcade-display text-xl sm:text-2xl tracking-wider border-2 border-amber-200 cursor-pointer w-full sm:w-auto"
        >
          <Swords className="w-5 h-5 sm:w-6 sm:h-6" />
          {mode === 'career'
            ? 'START CAREER'
            : mode === 'tournament'
            ? 'OPEN BRACKET'
            : mode === 'death'
            ? 'ENTER DEATH MODE'
            : 'FIGHT!'}
        </button>
      </div>
    </div>
  );
}
