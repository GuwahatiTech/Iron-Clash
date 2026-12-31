import { useEffect, useRef } from 'react';
import { drawFighterPortrait } from '../game/sprites';
import { FighterId } from '../game/types';

interface FighterCanvasProps {
  fighterId: FighterId;
  facing?: 1 | -1;
  width?: number;
  height?: number;
  className?: string;
}

export function FighterCanvas({
  fighterId,
  facing = 1,
  width = 220,
  height = 220,
  className = '',
}: FighterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      drawFighterPortrait(ctx, width, height, fighterId, elapsed, facing);
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [fighterId, facing, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      aria-hidden="true"
    />
  );
}
