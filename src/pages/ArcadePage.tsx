import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Brain, Grid2x2, Puzzle, Zap } from 'lucide-react';
import type { ApiResponse, GameResultPayload, GameSessionResult, PermanentGameId } from '../types';
import { PretestGuessGame } from '../games/PretestGuessGame';
import { RefillMatchGame } from '../games/RefillMatchGame';
import { IllustratedClozeGame } from '../games/IllustratedClozeGame';
import { PhraseBuilderGame } from '../games/PhraseBuilderGame';
import { PureVisualRecallGame } from '../games/PureVisualRecallGame';
import { SessionSummary } from '../components/SessionSummary';
import { hapticCelebration, hapticTap } from '../services/haptics';

interface ArcadePageProps {
  data: ApiResponse;
  activeGame: PermanentGameId | null;
  accentTolerant: boolean;
  onSelectGame: (game: PermanentGameId | null) => void;
  onSubmitResult: (payload: GameResultPayload) => Promise<'synced' | 'queued' | 'demo'>;
}

const GAME_META: Record<
  PermanentGameId,
  {
    title: string;
    description: string;
    badge: string;
    accent: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pretest: {
    title: 'Pretest Guess',
    description: 'Hear new Box 0 French words and guess the matching icon before studying.',
    badge: 'Discovery',
    accent: 'bg-sky-500/15 text-sky-500 dark:text-sky-400',
    icon: Zap,
  },
  'refill-match': {
    title: '5×5 Refill Match',
    description: 'Match French with Icons or English. Every 2 cleared pairs refill 60/40.',
    badge: 'Speed',
    accent: 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400',
    icon: Grid2x2,
  },
  cloze: {
    title: 'Illustrated Cloze',
    description: 'Fill the missing expression in real French sentences. Includes hard typing mode.',
    badge: 'Context',
    accent: 'bg-amber-500/15 text-amber-500 dark:text-amber-400',
    icon: BookOpen,
  },
  'phrase-builder': {
    title: 'Phrase & Saying Builder',
    description: 'Assemble shuffled French words into phrases & sayings while dodging decoys.',
    badge: 'Syntax',
    accent: 'bg-violet-500/15 text-violet-500 dark:text-violet-400',
    icon: Puzzle,
  },
  'visual-recall': {
    title: 'Pure Visual Recall',
    description: 'Icon-only recall. Type with accent tolerance or reveal and self-grade for SRS.',
    badge: 'Mastery',
    accent: 'bg-rose-500/15 text-rose-500 dark:text-rose-400',
    icon: Brain,
  },
};

export const ArcadePage: React.FC<ArcadePageProps> = ({
  data,
  activeGame,
  accentTolerant,
  onSelectGame,
  onSubmitResult,
}) => {
  const [sessionKey, setSessionKey] = useState(0);
  const [result, setResult] = useState<GameSessionResult | null>(null);
  const [syncState, setSyncState] = useState<'syncing' | 'synced' | 'queued' | 'demo'>('syncing');

  const allItems = [...data.queueNew, ...data.queueReview];

  const handleComplete = (res: GameSessionResult) => {
    setResult(res);
    setSyncState('syncing');
    void hapticCelebration();
    void onSubmitResult({
      gameName: res.gameName,
      accuracy: res.accuracy,
      struggledIds: res.struggledIds,
      completedIds: res.completedIds,
      newCount: res.newCount,
    }).then((status) => setSyncState(status));
  };

  if (!activeGame) {
    return (
      <div className="flex flex-col gap-4 pb-nav-safe">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Arcade
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            5 permanent modes synced to your Leitner SRS boxes
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {(Object.keys(GAME_META) as PermanentGameId[]).map((id) => {
            const meta = GAME_META[id];
            const Icon = meta.icon;
            return (
              <motion.button
                key={id}
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={() => {
                  void hapticTap();
                  setResult(null);
                  setSessionKey((k) => k + 1);
                  onSelectGame(id);
                }}
                className="w-full p-4 rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border text-left flex items-start gap-3.5"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${meta.accent}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-base text-slate-900 dark:text-white">
                      {meta.title}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-200/70 dark:bg-amoled-elevated text-slate-600 dark:text-slate-300">
                      {meta.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {meta.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  const meta = GAME_META[activeGame];

  return (
    <div className="flex flex-col gap-4 pb-nav-safe">
      {/* Active Game Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            void hapticTap();
            setResult(null);
            onSelectGame(null);
          }}
          className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-amoled-surface border border-slate-200 dark:border-amoled-border flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
          aria-label="Back to Arcade"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
            {meta.title}
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.badge} Mode</p>
        </div>
      </div>

      {result ? (
        <SessionSummary
          result={result}
          allItems={allItems}
          sprites={data.sprites}
          syncState={syncState}
          onPlayAgain={() => {
            setResult(null);
            setSessionKey((k) => k + 1);
          }}
          onExit={() => {
            setResult(null);
            onSelectGame(null);
          }}
        />
      ) : (
        <div key={`${activeGame}-${sessionKey}`}>
          {activeGame === 'pretest' && (
            <PretestGuessGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              onComplete={handleComplete}
            />
          )}
          {activeGame === 'refill-match' && (
            <RefillMatchGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              onComplete={handleComplete}
            />
          )}
          {activeGame === 'cloze' && (
            <IllustratedClozeGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              accentTolerant={accentTolerant}
              onComplete={handleComplete}
            />
          )}
          {activeGame === 'phrase-builder' && (
            <PhraseBuilderGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              onComplete={handleComplete}
            />
          )}
          {activeGame === 'visual-recall' && (
            <PureVisualRecallGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              accentTolerant={accentTolerant}
              onComplete={handleComplete}
            />
          )}
        </div>
      )}
    </div>
  );
};
