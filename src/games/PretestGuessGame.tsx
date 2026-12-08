import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from '../components/SpriteIcon';
import { GameHud } from '../components/GameHud';
import { hapticError, hapticSuccess, hapticTap } from '../services/haptics';
import { speakFrench } from '../services/speech';
import { shuffle } from '../utils/french';

interface PretestGuessGameProps {
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  sprites: Record<string, string>;
  onComplete: (result: GameSessionResult) => void;
  onProgressUpdate?: (partial: GameSessionResult) => void;
}

function getWaveConfig(index: number, poolSize: number) {
  if (index < 2) {
    return { label: 'Wave 1 • 2 Choices', choiceCount: Math.min(2, poolSize), cols: 2, spriteSize: 96 };
  }
  if (index < 5) {
    return { label: 'Wave 2 • 4 Choices', choiceCount: Math.min(4, poolSize), cols: 2, spriteSize: 84 };
  }
  return { label: 'Wave 3 • 6 Choices', choiceCount: Math.min(6, poolSize), cols: 3, spriteSize: 66 };
}

export const PretestGuessGame: React.FC<PretestGuessGameProps> = ({
  queueNew,
  queueReview,
  sprites,
  onComplete,
  onProgressUpdate,
}) => {
  const allPool = useMemo(() => {
    const map = new Map<string, VocabItem>();
    [...queueNew, ...queueReview].forEach((item) => map.set(item.ID, item));
    return Array.from(map.values());
  }, [queueNew, queueReview]);

  const deck = useMemo(() => {
    const boxZero = queueNew.filter((i) => i.SRS_Box === 0);
    const primary = boxZero.length > 0 ? boxZero : queueNew;
    const extras = queueReview.filter((r) => !primary.some((p) => p.ID === r.ID));
    const combined = [...shuffle(primary), ...shuffle(extras)];
    return combined.slice(0, Math.min(8, combined.length));
  }, [queueNew, queueReview]);

  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [struggledIds, setStruggledIds] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const autoAdvanceRef = useRef<number | null>(null);

  const current = deck[index];
  const wave = getWaveConfig(index, allPool.length);

  const options = useMemo(() => {
    if (!current) return [];
    const distractors = shuffle(allPool.filter((i) => i.ID !== current.ID)).slice(
      0,
      Math.max(1, wave.choiceCount - 1)
    );
    return shuffle([current, ...distractors]);
  }, [current, allPool, wave.choiceCount]);

  useEffect(() => {
    if (current) {
      void speakFrench(current.French);
    }
    return () => {
      if (autoAdvanceRef.current) window.clearTimeout(autoAdvanceRef.current);
    };
  }, [current]);

  if (!current) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        No vocabulary available for Pretest Guess.
      </div>
    );
  }

  const isAnswered = selectedId !== null;
  const isCorrect = selectedId === current.ID;

  const buildResult = (
    nextCorrect: number,
    nextStruggled: string[],
    nextCompleted: string[],
    answeredTotal: number
  ): GameSessionResult => {
    const newSet = new Set(queueNew.map((i) => i.ID));
    return {
      gameName: 'Pretest Guess',
      accuracy: answeredTotal > 0 ? Math.round((nextCorrect / answeredTotal) * 100) : 100,
      struggledIds: nextStruggled,
      completedIds: nextCompleted,
      newCount: nextCompleted.filter((id) => newSet.has(id)).length,
      totalQuestions: answeredTotal,
      correctCount: nextCorrect,
    };
  };

  const advance = (nextCorrect: number, nextStruggled: string[], nextCompleted: string[]) => {
    if (autoAdvanceRef.current) {
      window.clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
    if (index + 1 >= deck.length) {
      onComplete(buildResult(nextCorrect, nextStruggled, nextCompleted, deck.length));
      return;
    }
    setSelectedId(null);
    setIndex((i) => i + 1);
  };

  const handleSelect = (option: VocabItem) => {
    if (isAnswered) return;
    setSelectedId(option.ID);
    const nextCompleted = Array.from(new Set([...completedIds, current.ID]));
    setCompletedIds(nextCompleted);

    let nextCorrect = correctCount;
    let nextStruggled = struggledIds;

    if (option.ID === current.ID) {
      nextCorrect = correctCount + 1;
      setCorrectCount(nextCorrect);
      setStreak((s) => s + 1);
      void hapticSuccess();
      onProgressUpdate?.(buildResult(nextCorrect, nextStruggled, nextCompleted, index + 1));

      // Snappy arcade auto-advance on correct guesses
      autoAdvanceRef.current = window.setTimeout(() => {
        advance(nextCorrect, nextStruggled, nextCompleted);
      }, 680);
    } else {
      nextStruggled = Array.from(new Set([...struggledIds, current.ID]));
      setStruggledIds(nextStruggled);
      setStreak(0);
      void hapticError();
      onProgressUpdate?.(buildResult(nextCorrect, nextStruggled, nextCompleted, index + 1));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <GameHud
        current={index + (isAnswered ? 1 : 0)}
        total={deck.length}
        stageLabel={wave.label}
        streak={streak}
      />

      {/* Prompt Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.ID}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18 }}
          className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-5 text-center"
        >
          <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 mb-2.5">
            {current.Topic} • {current.Type}
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            {current.French}
          </h2>
          <button
            type="button"
            onClick={() => {
              void hapticTap();
              void speakFrench(current.French, true);
            }}
            className="mt-3.5 inline-flex items-center gap-2 px-4 min-h-[42px] rounded-full bg-white dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-xs font-semibold text-indigo-600 dark:text-indigo-400 active:scale-95 transition-transform"
          >
            <Volume2 className="w-4 h-4" />
            Listen (fr-FR)
          </button>
        </motion.div>
      </AnimatePresence>

      {/* Progressive 2 -> 4 -> 6 Sprite Choices */}
      <div className={`grid gap-2.5 ${wave.cols === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {options.map((option) => {
          const picked = selectedId === option.ID;
          const correctOption = option.ID === current.ID;
          let stateClasses =
            'bg-slate-50 dark:bg-amoled-surface border-slate-200/80 dark:border-amoled-border';

          if (isAnswered) {
            if (correctOption) {
              stateClasses = 'bg-emerald-500/15 border-emerald-500 ring-2 ring-emerald-500/30';
            } else if (picked) {
              stateClasses = 'bg-rose-500/15 border-rose-500 ring-2 ring-rose-500/30';
            } else {
              stateClasses =
                'bg-slate-50/50 dark:bg-amoled-surface/50 border-slate-200/40 dark:border-amoled-border/40 opacity-40';
            }
          }

          return (
            <motion.button
              key={option.ID}
              type="button"
              whileTap={!isAnswered ? { scale: 0.96 } : undefined}
              disabled={isAnswered}
              onClick={() => handleSelect(option)}
              className={`${
                wave.cols === 3 ? 'min-h-[112px] p-2.5' : 'min-h-[138px] p-4'
              } rounded-3xl border flex flex-col items-center justify-center gap-2 transition-colors ${stateClasses}`}
            >
              <SpriteIcon item={option} sprites={sprites} size={wave.spriteSize} />
              {isAnswered && (
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 text-center line-clamp-2 leading-tight">
                  {option.English}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Feedback Banner (stays open on misses so you can read Notes; brief flash on hits) */}
      <AnimatePresence>
        {isAnswered && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`rounded-3xl p-4 border ${
              isCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-rose-500/10 border-rose-500/30'
            }`}
          >
            <div className="flex items-start gap-3">
              {isCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-slate-900 dark:text-white">
                  {isCorrect ? `Bien vu ! ${current.English}` : `Means: ${current.English}`}
                </p>
                {current.Notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {current.Notes}
                  </p>
                )}
              </div>
            </div>
            {!isCorrect && (
              <button
                type="button"
                onClick={() => {
                  void hapticTap();
                  advance(correctCount, struggledIds, completedIds);
                }}
                className="mt-3 w-full min-h-[54px] rounded-2xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                {index + 1 >= deck.length ? 'Finish Pretest' : 'Continue'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
