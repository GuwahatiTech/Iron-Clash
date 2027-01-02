import { ArrowLeft, Award, Coins, Flame, Heart, RotateCcw, Swords, Zap } from 'lucide-react';
import {
  CAREER_TOTAL_BOUTS,
  CAREER_UPGRADE_MAX_LEVEL,
  CAREER_UPGRADE_META,
  getCareerDifficulty,
  getCareerOpponentId,
  getCareerUpgradeCost,
} from '../game/modes';
import { CareerUpgradeKey, FIGHTER_SPECS, SavedCareerData } from '../game/types';
import { FighterCanvas } from './FighterCanvas';

interface CareerHubProps {
  career: SavedCareerData;
  titlesWon: number;
  onUpgrade: (key: CareerUpgradeKey) => void;
  onFightBout: () => void;
  onNewCareer: () => void;
  onBack: () => void;
}

const UPGRADE_ICONS: Record<CareerUpgradeKey, typeof Flame> = {
  strike: Flame,
  vitality: Heart,
  agility: Zap,
};

export function CareerHub({
  career,
  titlesWon,
  onUpgrade,
  onFightBout,
  onNewCareer,
  onBack,
}: CareerHubProps) {
  const playerSpec = FIGHTER_SPECS[career.playerId];
  const isComplete = career.boutIndex >= CAREER_TOTAL_BOUTS;
  const oppId = getCareerOpponentId(career);
  const oppSpec = FIGHTER_SPECS[oppId];
  const nextDiff = getCareerDifficulty(career.boutIndex);
  const rankNumber = Math.max(1, CAREER_TOTAL_BOUTS - career.boutIndex);
  const isTitleBout = career.boutIndex === CAREER_TOTAL_BOUTS - 1;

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

        <div className="text-center min-w-0">
          <h1 className="font-arcade-display text-2xl sm:text-4xl text-amber-300 arcade-text-stroke leading-none">
            CAREER MODE
          </h1>
          <div className="mt-0.5 font-arcade-mono text-[10px] sm:text-xs text-slate-300 tracking-wider">
            {isComplete ? 'WORLD CHAMPION' : `RANK #${rankNumber} CHALLENGER`} · {career.wins}W-{career.losses}L · TITLES: {titlesWon}
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 border-2 border-amber-400/70 font-arcade-mono text-xs sm:text-sm font-black text-amber-300 shrink-0">
          <Coins className="w-4 h-4" />
          {career.credits.toLocaleString()}
        </div>
      </div>

      {/* Main Split Body */}
      <div className="w-full max-w-[1260px] mx-auto flex-1 min-h-0 my-3 grid grid-cols-1 lg:grid-cols-[1fr_320px_1fr] gap-3 overflow-y-auto lg:overflow-hidden">
        {/* Player Fighter & Upgrade Training Gym */}
        <div className="arcade-panel p-3 sm:p-4 flex flex-col gap-3 min-h-0">
          <div className="flex items-center justify-between border-b border-slate-700/70 pb-2">
            <div>
              <div className="font-arcade-mono text-[10px] text-cyan-400 font-bold">YOUR FIGHTER</div>
              <div className="font-arcade-display text-2xl sm:text-3xl leading-none" style={{ color: playerSpec.accentLight }}>
                {playerSpec.name}
              </div>
            </div>
            <div className="text-right font-arcade-mono text-[10px] text-slate-400">
              <div>{playerSpec.archetype}</div>
              <div>{playerSpec.specialName}</div>
            </div>
          </div>

          <div className="relative h-[155px] sm:h-[185px] lg:flex-1 lg:min-h-[120px] bg-slate-950 border border-slate-700/70 overflow-hidden flex items-center justify-center">
            <FighterCanvas fighterId={career.playerId} facing={1} width={220} height={210} className="h-full w-auto object-contain" />
          </div>

          {/* Upgrades */}
          <div className="flex flex-col gap-2">
            <div className="font-arcade-mono text-[10px] text-amber-300 font-bold tracking-wider">
              TRAINING UPGRADES
            </div>
            {(['strike', 'vitality', 'agility'] as CareerUpgradeKey[]).map((key) => {
              const Icon = UPGRADE_ICONS[key];
              const meta = CAREER_UPGRADE_META[key];
              const lvl = career.upgrades[key];
              const cost = getCareerUpgradeCost(lvl);
              const maxed = lvl >= CAREER_UPGRADE_MAX_LEVEL;
              const canAfford = !maxed && career.credits >= cost;

              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 bg-slate-950/90 border border-slate-700/80"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 text-amber-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-arcade-mono text-xs font-bold text-white leading-tight">
                        {meta.label} <span className="text-slate-400 text-[10px]">LV.{lvl}</span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {Array.from({ length: CAREER_UPGRADE_MAX_LEVEL }).map((_, i) => (
                          <span
                            key={i}
                            className={`h-1.5 w-5 ${i < lvl ? 'bg-amber-400' : 'bg-slate-800'}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUpgrade(key)}
                    className={`px-2.5 py-1.5 font-arcade-mono text-[10px] font-black border whitespace-nowrap shrink-0 ${
                      maxed
                        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 cursor-default'
                        : canAfford
                        ? 'bg-amber-400 border-amber-200 text-slate-950 cursor-pointer hover:bg-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'MAX' : `${cost} CR`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center 10-Bout Championship Ladder */}
        <div className="arcade-panel p-3 flex flex-col min-h-0">
          <div className="font-arcade-mono text-[11px] font-bold text-center text-slate-200 tracking-wider border-b border-slate-700/70 pb-2 mb-2 shrink-0">
            CHAMPIONSHIP LADDER
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1 pr-0.5">
            {Array.from({ length: CAREER_TOTAL_BOUTS })
              .map((_, i) => CAREER_TOTAL_BOUTS - 1 - i)
              .map((idx) => {
                const fId = career.opponents[idx];
                const fSpec = FIGHTER_SPECS[fId];
                const defeated = idx < career.boutIndex;
                const current = idx === career.boutIndex && !isComplete;
                const isBoss = idx === CAREER_TOTAL_BOUTS - 1;
                const diff = getCareerDifficulty(idx);

                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 font-arcade-mono text-[11px] border ${
                      current
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : defeated
                        ? 'bg-emerald-950/35 border-emerald-600/40 text-emerald-300'
                        : 'bg-slate-950/75 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`font-black w-7 shrink-0 ${isBoss ? 'text-amber-300' : ''}`}>
                        #{CAREER_TOTAL_BOUTS - idx}
                      </span>
                      <span className="truncate font-bold" style={{ color: current ? fSpec.accentLight : undefined }}>
                        {fSpec.name}
                      </span>
                    </div>
                    <span className="text-[9px] font-bold uppercase shrink-0">
                      {defeated ? 'KO' : isBoss ? 'BOSS' : diff}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Next Challenger Card / Champion Banner */}
        <div className="arcade-panel p-3 sm:p-4 flex flex-col justify-between gap-3 min-h-0">
          {isComplete ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-6">
              <Award className="w-16 h-16 text-amber-300" />
              <div className="font-arcade-display text-4xl text-amber-300 arcade-text-stroke leading-none">
                CHAMPION!
              </div>
              <div className="font-arcade-mono text-xs text-slate-300 max-w-[260px]">
                {playerSpec.name} conquered all {CAREER_TOTAL_BOUTS} challengers and claimed the IRON CLASH world title!
              </div>
              <button
                type="button"
                onClick={onNewCareer}
                className="arcade-bevel-btn mt-2 flex items-center gap-2 px-6 py-3 bg-amber-400 text-slate-950 font-arcade-display text-2xl border-2 border-amber-200 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                NEW CAREER
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-2">
                <div>
                  <div className={`font-arcade-mono text-[10px] font-bold ${isTitleBout ? 'text-amber-300' : 'text-red-400'}`}>
                    {isTitleBout ? 'WORLD TITLE BOUT' : `NEXT CHALLENGER · #${rankNumber}`}
                  </div>
                  <div className="font-arcade-display text-2xl sm:text-3xl leading-none" style={{ color: oppSpec.accentLight }}>
                    {oppSpec.name}
                  </div>
                </div>
                <div className="text-right font-arcade-mono text-[10px] text-slate-300 uppercase">
                  <div className="font-black text-amber-300">{nextDiff}</div>
                  <div>{oppSpec.archetype}</div>
                </div>
              </div>

              <div className="relative h-[165px] sm:h-[200px] lg:flex-1 lg:min-h-[140px] bg-slate-950 border border-slate-700/70 overflow-hidden flex items-center justify-center">
                <FighterCanvas fighterId={oppId} facing={-1} width={220} height={210} className="h-full w-auto object-contain" />
              </div>

              <div className="flex flex-col gap-2">
                <div className="text-[11px] font-arcade-mono text-slate-400 text-center">
                  Special: <strong className="text-slate-200">{oppSpec.specialName}</strong> · Best of 3 Rounds
                </div>
                <button
                  type="button"
                  data-fight="true"
                  onClick={onFightBout}
                  className="arcade-bevel-btn w-full flex items-center justify-center gap-2 py-3 bg-amber-400 text-slate-950 font-arcade-display text-2xl sm:text-3xl tracking-wider border-2 border-amber-200 cursor-pointer"
                >
                  <Swords className="w-6 h-6" />
                  {isTitleBout ? 'TITLE FIGHT!' : 'START BOUT'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="w-full max-w-[1260px] mx-auto flex items-center justify-between pt-2 border-t border-slate-800 shrink-0 font-arcade-mono text-[11px] text-slate-400">
        <span>Progress saves automatically in your browser.</span>
        <button
          type="button"
          onClick={onNewCareer}
          className="text-slate-300 hover:text-amber-300 cursor-pointer font-bold underline underline-offset-2"
        >
          Reset Career
        </button>
      </div>
    </div>
  );
}
