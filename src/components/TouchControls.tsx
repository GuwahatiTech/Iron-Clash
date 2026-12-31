import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';

export type TouchAction = 'left' | 'right' | 'up' | 'down' | 'light' | 'heavy' | 'special';

interface TouchControlsProps {
  onControlChange: (action: TouchAction, active: boolean) => void;
  specialReady: boolean;
}

export function TouchControls({ onControlChange, specialReady }: TouchControlsProps) {
  const bind = (action: TouchAction) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onControlChange(action, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onControlChange(action, false);
    },
    onPointerCancel: () => onControlChange(action, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div
      className="fixed inset-x-0 bottom-0 md:hidden z-30 flex items-end justify-between px-3 pb-3 pt-2 pointer-events-none select-none touch-none"
      aria-label="On-screen touch controls"
    >
      {/* Left Directional Pad */}
      <div className="grid grid-cols-3 grid-rows-3 gap-1.5 w-[138px] h-[138px] pointer-events-auto">
        <div />
        <button
          type="button"
          aria-label="Jump"
          {...bind('up')}
          className="flex items-center justify-center rounded-md bg-slate-900/55 border border-slate-400/45 text-white active:bg-cyan-500/60 touch-none"
        >
          <ChevronUp className="w-6 h-6" />
        </button>
        <div />

        <button
          type="button"
          aria-label="Move Left"
          {...bind('left')}
          className="flex items-center justify-center rounded-md bg-slate-900/55 border border-slate-400/45 text-white active:bg-cyan-500/60 touch-none"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Move Right"
          {...bind('right')}
          className="flex items-center justify-center rounded-md bg-slate-900/55 border border-slate-400/45 text-white active:bg-cyan-500/60 touch-none"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        <div />
        <button
          type="button"
          aria-label="Crouch or Block"
          {...bind('down')}
          className="flex items-center justify-center rounded-md bg-slate-900/55 border border-slate-400/45 text-white active:bg-cyan-500/60 touch-none"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
        <div />
      </div>

      {/* Right Action Buttons */}
      <div className="flex items-end gap-2.5 pointer-events-auto pb-1">
        <button
          type="button"
          aria-label="Light Attack"
          {...bind('light')}
          className="w-12 h-12 rounded-full bg-cyan-600/55 border-2 border-cyan-300/70 text-white font-arcade-display text-sm active:bg-cyan-400/80 touch-none"
        >
          L
        </button>
        <button
          type="button"
          aria-label="Heavy Attack"
          {...bind('heavy')}
          className="w-14 h-14 rounded-full bg-red-600/55 border-2 border-red-300/70 text-white font-arcade-display text-base active:bg-red-400/80 touch-none"
        >
          H
        </button>
        <button
          type="button"
          aria-label="Special Move"
          {...bind('special')}
          className={`w-14 h-14 rounded-full border-2 font-arcade-display text-sm touch-none ${
            specialReady
              ? 'bg-amber-500/75 border-amber-200 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.8)]'
              : 'bg-slate-900/50 border-slate-500/50 text-slate-400'
          }`}
        >
          SP
        </button>
      </div>
    </div>
  );
}
