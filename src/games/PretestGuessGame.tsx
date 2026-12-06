import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from '../components/SpriteIcon';
import { hapticError, hapticSuccess, hapticTap } from '../services/haptics';
import { speakFrench } from '../services/speech';
import { shuffle } from '../utils/french';

interface PretestGuessGameProps {
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  sprites: Record<string, string>;
  onComplete: (result: GameSessionResult) => void;
}

export const PretestGuessGame: React.FC<PretestGuessGameProps> = ({
  queueNew,
  queueReview,
  sprites,
  onComplete,
}) => {
  const allPool = useMemo(() => {
    const map = new Map<string, VocabItem>();
    [...queueNew, ...queueReview].forEach((item) => map.set(item.ID, item));
    return Array.from(map.values());
  }, [queueNew, queueReview]);

  const deck = useMemo(() => {
    const boxZero = queueNew.filter((i) => i.SRS_Box === 0);
    const source = boxZero.length > 0 ? boxZero : queueNew.length > 0 ? queueNew : queueReview;
    return shuffle(source).slice(0, Math.min(8, source.length));
  }, [queueNew, queueReview]);

  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [struggledIds, setStruggledIds] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const current = deck[index];

  const options = useMemo(() => {
    if (!current) return [];
    const distractors = shuffle(allPool.filter((i) => i.ID !== current.ID)).slice(0, 3);
    return shuffle([current, ...distractors]);
  }, [current, allPool]);

  useEffect(() => {
    if (current) {
      void speakFrench(current.French);
    }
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

  const handleSelect = (option: VocabItem) => {
    if (isAnswered) return;
    setSelectedId(option.ID);
    const nextCompleted = Array.from(new Set([...completedIds, current.ID]));
    setCompletedIds(nextCompleted);

    if (option.ID === current.ID) {
      setCorrectCount((c) => c + 1);
      void hapticSuccess();
    } else {
      setStruggledIds((prev) => Array.from(new Set([...prev, current.ID])));
      void hapticError();
    }
  };

  const handleNext = () => {
    void hapticTap();
    if (index + 1 >= deck.length) {
      const accuracy = Math.round((correctCount / deck.length) * 100);
      const newSet = new Set(queueNew.map((i) => i.ID));
      onComplete({
        gameName: 'Pretest Guess',
        accuracy,
        struggledIds,
        completedIds,
        newCount: completedIds.filter((id) => newSet.has(id)).length,
        totalQuestions: deck.length,
        correctCount,
      });
      return;
    }
    setSelectedId(null);
    setIndex((i) => i + 1);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Progress */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-amoled-elevated overflow-hidden">
          <motion.div
            className="h-full bg-indigo-500 rounded-full"
            initial={false}
            animate={{ width: `${((index + (isAnswered ? 1 : 0)) / deck.length) * 100}%` }}
            transition={{ duration: 0.25 }}
          />
        </div>
        <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
          {index + 1}/{deck.length}
        </span>
      </div>

      {/* Prompt Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.ID}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18 }}
          className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-6 text-center"
        >
          <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 mb-3">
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
            className="mt-4 inline-flex items-center gap-2 px-4 min-h-[44px] rounded-full bg-white dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-xs font-semibold text-indigo-600 dark:text-indigo-400 active:scale-95 transition-transform"
          >
            <Volume2 className="w-4 h-4" />
            Listen (fr-FR)
          </button>
        </motion.div>
      </AnimatePresence>

      {/* 4 Sprite Choices */}
      <div className="grid grid-cols-2 gap-3">
        {options.map((option) => {
          const picked = selectedId === option.ID;
          const correctOption = option.ID === current.ID;
          let stateClasses =
            'bg-slate-50 dark:bg-amoled-surface border-slate-200/80 dark:border-amoled-border';

          if (isAnswered) {
            if (correctOption) {
              stateClasses =
                'bg-emerald-500/12 border-emerald-500 ring-2 ring-emerald-500/30';
            } else if (picked) {
              stateClasses = 'bg-rose-500/12 border-rose-500 ring-2 ring-rose-500/30';
            } else {
              stateClasses =
                'bg-slate-50/50 dark:bg-amoled-surface/50 border-slate-200/40 dark:border-amoled-border/40 opacity-45';
            }
          }

          return (
            <motion.button
              key={option.ID}
              type="button"
              whileTap={!isAnswered ? { scale: 0.96 } : undefined}
              disabled={isAnswered}
              onClick={() => handleSelect(option)}
              className={`min-h-[144px] rounded-3xl border p-4 flex flex-col items-center justify-center gap-2.5 transition-colors ${stateClasses}`}
            >
              <SpriteIcon item={option} sprites={sprites} size={88} />
              {isAnswered && (
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 text-center line-clamp-2">
                  {option.English}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Feedback Banner */}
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
                  {isCorrect ? 'Bien vu !' : `Means: ${current.English}`}
                </p>
                {current.Notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {current.Notes}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="mt-3 w-full min-h-[56px] rounded-2xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              {index + 1 >= deck.length ? 'Finish Pretest' : 'Continue'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
