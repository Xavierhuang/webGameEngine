'use client';

import { useEffect, useState } from 'react';
import { Gauge, Star, Timer, Zap } from 'lucide-react';
import { raceTime, type TurboRun } from '@/lib/player/turboRun';

export function RaceHud({ run, total, count, finished }: {
  run: TurboRun; total: number; count: number; finished: boolean;
}) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (finished) return;
    const timer = window.setInterval(() => tick(n => n + 1), 100);
    return () => clearInterval(timer);
  }, [run, finished]);

  const boosted = run.remaining > 0 && !finished;
  return (
    <div dir="ltr" data-testid="race-hud" data-boosted={boosted} data-x={run.x.toFixed(2)} data-z={run.z.toFixed(2)}
      className="pointer-events-none absolute left-2 top-2 z-20 flex items-center gap-2 rounded-2xl border border-cyan-200/40 bg-slate-950/90 px-3 py-2 text-xs font-black tabular-nums text-white shadow-lg sm:gap-4 sm:text-sm">
      <span className="flex items-center gap-1"><Timer size={15} className="text-cyan-300" />{raceTime(run.elapsed)}</span>
      <span className="flex min-w-20 items-center gap-1 text-cyan-200">
        {boosted ? <Zap size={16} fill="currentColor" /> : <Gauge size={16} />}
        {finished ? 0 : Math.round(run.speed * 3.6)} km/h
      </span>
      {total > 0 && <span className="flex items-center gap-1 text-amber-300">
        <Star size={15} fill="currentColor" />{count}/{total}
      </span>}
      {boosted && <div className="absolute inset-x-3 bottom-0 h-1 overflow-hidden rounded-full">
        <div className="h-full origin-left bg-cyan-300" style={{ transform: 'scaleX(' + run.remaining / 1.65 + ')' }} />
      </div>}
    </div>
  );
}
