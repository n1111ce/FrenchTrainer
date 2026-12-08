import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Brain, CheckCircle2, Grid2x2, Puzzle, Zap } from 'lucide-react';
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
    description: 'Progressive 2 → 4 → 6 icon waves with fr-FR audio and combo streaks.',
    badge: 'Choices',
    accent: 'bg-sky-500/15 text-sky-500 dark:text-sky-400',
    icon: Zap,
  },
  'refill-match': {
    title: '5×5 Refill Match',
    description: '60s Time Attack with +5s combo bonuses, Fever Wave refills, and Icons ↔ English.',
    badge: 'Timed',
    accent: 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400',
    icon: Grid2x2,
  },
  cloze: {
    title: 'Illustrated Cloze',
    description: '3 progressive stages: 3 choices → 5 choices + peek hint → Type Boss round.',
    badge: 'Progressive',
    accent: 'bg-amber-500/15 text-amber-500 dark:text-amber-400',
    icon: BookOpen,
  },
  'phrase-builder': {
    title: 'Phrase & Saying Builder',
    description: 'Escalating 1 → 2 → 3 decoy tiles with 25s/20s syntax countdown tiers.',
    badge: 'Timed + Decoys',
    accent: 'bg-violet-500/15 text-violet-500 dark:text-violet-400',
    icon: Puzzle,
  },
  'visual-recall': {
    title: 'Pure Visual Recall',
    description: 'Warm-up → 15s Timed Recall → 10s Lightning Round (typing or self-grade).',
    badge: 'Lightning',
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

  // Track in-progress session so leaving mid-game still auto-syncs to Google Sheets
  const partialProgressRef = useRef<GameSessionResult | null>(null);
  const submittedSessionRef = useRef(false);

  const flushPartialProgress = useCallback(() => {
    const partial = partialProgressRef.current;
    if (!partial || submittedSessionRef.current || partial.completedIds.length === 0) {
      return;
    }
    submittedSessionRef.current = true;
    partialProgressRef.current = null;
    void onSubmitResult({
      gameName: `${partial.gameName} (Auto-saved)`,
      accuracy: partial.accuracy,
      struggledIds: partial.struggledIds,
      completedIds: partial.completedIds,
      newCount: partial.newCount,
    });
  }, [onSubmitResult]);

  // Auto-flush partial progress if user switches bottom tabs mid-game
  useEffect(() => {
    return () => {
      flushPartialProgress();
    };
  }, [flushPartialProgress]);

  const allItems = [...data.queueNew, ...data.queueReview];

  const handleProgressUpdate = useCallback((partial: GameSessionResult) => {
    partialProgressRef.current = partial;
  }, []);

  const handleComplete = useCallback(
    (res: GameSessionResult) => {
      submittedSessionRef.current = true;
      partialProgressRef.current = null;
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
    },
    [onSubmitResult]
  );

  if (!activeGame) {
    return (
      <div className="flex flex-col gap-4 pb-nav-safe">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Arcade
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            5 progressive modes • Auto-syncs to FrenchTest1 automatically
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
                  submittedSessionRef.current = false;
                  partialProgressRef.current = null;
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
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              void hapticTap();
              flushPartialProgress();
              setResult(null);
              onSelectGame(null);
            }}
            className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-amoled-surface border border-slate-200 dark:border-amoled-border flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform shrink-0"
            aria-label="Back to Arcade"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              {meta.title}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.badge}</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
          <CheckCircle2 className="w-3 h-3" />
          Auto-sync
        </span>
      </div>

      {result ? (
        <SessionSummary
          result={result}
          allItems={allItems}
          sprites={data.sprites}
          syncState={syncState}
          onPlayAgain={() => {
            submittedSessionRef.current = false;
            partialProgressRef.current = null;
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
              onProgressUpdate={handleProgressUpdate}
            />
          )}
          {activeGame === 'refill-match' && (
            <RefillMatchGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              onComplete={handleComplete}
              onProgressUpdate={handleProgressUpdate}
            />
          )}
          {activeGame === 'cloze' && (
            <IllustratedClozeGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              accentTolerant={accentTolerant}
              onComplete={handleComplete}
              onProgressUpdate={handleProgressUpdate}
            />
          )}
          {activeGame === 'phrase-builder' && (
            <PhraseBuilderGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              onComplete={handleComplete}
              onProgressUpdate={handleProgressUpdate}
            />
          )}
          {activeGame === 'visual-recall' && (
            <PureVisualRecallGame
              queueNew={data.queueNew}
              queueReview={data.queueReview}
              sprites={data.sprites}
              accentTolerant={accentTolerant}
              onComplete={handleComplete}
              onProgressUpdate={handleProgressUpdate}
            />
          )}
        </div>
      )}
    </div>
  );
};
