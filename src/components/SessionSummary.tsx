import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, CloudOff, Home, RotateCcw, Sparkles, Trophy, Volume2 } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from './SpriteIcon';
import { speakFrench } from '../services/speech';
import { hapticTap } from '../services/haptics';

interface SessionSummaryProps {
  result: GameSessionResult;
  allItems: VocabItem[];
  sprites: Record<string, string>;
  syncState: 'syncing' | 'synced' | 'queued' | 'demo';
  onPlayAgain: () => void;
  onExit: () => void;
}

export const SessionSummary: React.FC<SessionSummaryProps> = ({
  result,
  allItems,
  sprites,
  syncState,
  onPlayAgain,
  onExit,
}) => {
  const struggledItems = allItems.filter((item) => result.struggledIds.includes(item.ID));

  const accuracyColor =
    result.accuracy >= 85
      ? 'text-emerald-500'
      : result.accuracy >= 60
        ? 'text-amber-500'
        : 'text-rose-500';

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-5 pb-6"
    >
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-6 text-center flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 flex items-center justify-center mb-4">
          <Trophy className="w-8 h-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
          {result.gameName}
        </p>
        <h2 className={`text-5xl font-black tracking-tight mt-2 ${accuracyColor}`}>
          {result.accuracy}%
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {result.correctCount} of {result.totalQuestions} spot-on • {result.completedIds.length}{' '}
          items logged
        </p>

        <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border">
          {syncState === 'synced' && (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-600 dark:text-emerald-400">Synced to FrenchTest1</span>
            </>
          )}
          {syncState === 'queued' && (
            <>
              <CloudOff className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-amber-600 dark:text-amber-400">
                Saved offline — will auto-sync
              </span>
            </>
          )}
          {syncState === 'demo' && (
            <>
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-indigo-600 dark:text-indigo-400">
                Demo Mode (configure API URL in Settings)
              </span>
            </>
          )}
          {syncState === 'syncing' && (
            <span className="text-slate-500 dark:text-slate-400">Syncing progress...</span>
          )}
        </div>
      </div>

      {struggledItems.length > 0 && (
        <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 px-1">
            To Reinforce ({struggledItems.length})
          </h3>
          <div className="flex flex-col gap-2.5">
            {struggledItems.map((item) => (
              <button
                key={item.ID}
                type="button"
                onClick={() => {
                  void hapticTap();
                  void speakFrench(item.French, true);
                }}
                className="flex items-center gap-3 p-2.5 rounded-2xl bg-white dark:bg-amoled-elevated border border-slate-200/70 dark:border-amoled-border text-left active:scale-[0.99] transition-transform"
              >
                <SpriteIcon item={item} sprites={sprites} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 dark:text-white truncate">{item.French}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.English}
                  </p>
                </div>
                <Volume2 className="w-4 h-4 text-indigo-500 shrink-0 mr-1" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            void hapticTap();
            onExit();
          }}
          className="min-h-[56px] rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 bg-slate-100 dark:bg-amoled-elevated text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-amoled-border active:scale-[0.98] transition-transform"
        >
          <Home className="w-4 h-4" />
          Back
        </button>
        <button
          type="button"
          onClick={() => {
            void hapticTap();
            onPlayAgain();
          }}
          className="min-h-[56px] rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 active:scale-[0.98] transition-transform"
        >
          <RotateCcw className="w-4 h-4" />
          Play Again
        </button>
      </div>
    </motion.div>
  );
};
