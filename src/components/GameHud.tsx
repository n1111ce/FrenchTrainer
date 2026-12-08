import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Timer, Zap } from 'lucide-react';

interface GameHudProps {
  current: number;
  total: number;
  stageLabel: string;
  streak: number;
  timeLeft?: number | null;
  maxTime?: number;
  timeBonusText?: string | null;
}

export const GameHud: React.FC<GameHudProps> = ({
  current,
  total,
  stageLabel,
  streak,
  timeLeft = null,
  maxTime = 60,
  timeBonusText = null,
}) => {
  const progressPct = total > 0 ? Math.min(100, (current / total) * 100) : 0;
  const timePct =
    timeLeft !== null && maxTime > 0 ? Math.max(0, Math.min(100, (timeLeft / maxTime) * 100)) : 0;
  const isLowTime = timeLeft !== null && timeLeft <= Math.min(10, Math.ceil(maxTime * 0.25));

  return (
    <div className="flex flex-col gap-2">
      {/* Top Row: Stage Pill + Streak + Optional Timer */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/12 border border-indigo-500/25 text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
          <Zap className="w-3 h-3" />
          <span>{stageLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          {streak >= 2 && (
            <motion.div
              key={streak}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-extrabold text-amber-600 dark:text-amber-300"
            >
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>x{streak}</span>
            </motion.div>
          )}

          {timeLeft !== null && (
            <div className="relative flex items-center">
              <div
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold tabular-nums border transition-colors ${
                  isLowTime
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300 animate-pulse'
                    : 'bg-slate-100 dark:bg-amoled-elevated border-slate-200 dark:border-amoled-border text-slate-700 dark:text-slate-200'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                <span>{timeLeft}s</span>
              </div>
              {timeBonusText && (
                <motion.span
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: -12 }}
                  exit={{ opacity: 0 }}
                  className="absolute -top-2 right-0 text-[11px] font-black text-emerald-500 pointer-events-none"
                >
                  {timeBonusText}
                </motion.span>
              )}
            </div>
          )}

          <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
            {Math.min(current, total)}/{total}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 rounded-full bg-slate-200 dark:bg-amoled-elevated overflow-hidden">
        <motion.div
          className="h-full bg-indigo-500 rounded-full"
          initial={false}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.25 }}
        />
      </div>

      {/* Optional Countdown Timer Bar */}
      {timeLeft !== null && (
        <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-amoled-elevated overflow-hidden">
          <motion.div
            className={`h-full rounded-full transition-colors ${
              isLowTime ? 'bg-rose-500' : timePct < 50 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            initial={false}
            animate={{ width: `${timePct}%` }}
            transition={{ duration: 0.35, ease: 'linear' }}
          />
        </div>
      )}
    </div>
  );
};
