import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Eye, Keyboard, ListChecks, Volume2, XCircle } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from '../components/SpriteIcon';
import { GameHud } from '../components/GameHud';
import { hapticError, hapticSuccess, hapticTap } from '../services/haptics';
import { speakFrench } from '../services/speech';
import { blankTargetInSentence, isFrenchAnswerMatch, shuffle } from '../utils/french';

interface IllustratedClozeGameProps {
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  sprites: Record<string, string>;
  accentTolerant: boolean;
  onComplete: (result: GameSessionResult) => void;
  onProgressUpdate?: (partial: GameSessionResult) => void;
}

function getStageConfig(index: number, poolSize: number) {
  if (index < 2) {
    return {
      label: 'Stage 1 • 3 Choices',
      choiceCount: Math.min(3, poolSize),
      defaultTyping: false,
      autoShowHint: true,
    };
  }
  if (index < 5) {
    return {
      label: 'Stage 2 • 5 Choices',
      choiceCount: Math.min(5, poolSize),
      defaultTyping: false,
      autoShowHint: false,
    };
  }
  return {
    label: 'Stage 3 • Type Boss',
    choiceCount: Math.min(5, poolSize),
    defaultTyping: true,
    autoShowHint: false,
  };
}

export const IllustratedClozeGame: React.FC<IllustratedClozeGameProps> = ({
  queueNew,
  queueReview,
  sprites,
  accentTolerant,
  onComplete,
  onProgressUpdate,
}) => {
  const allPool = useMemo(() => {
    const map = new Map<string, VocabItem>();
    [...queueNew, ...queueReview].forEach((i) => map.set(i.ID, i));
    return Array.from(map.values());
  }, [queueNew, queueReview]);

  const deck = useMemo(() => {
    const withExamples = allPool.filter((i) => i.Example_FR?.trim());
    return shuffle(withExamples.length > 0 ? withExamples : allPool).slice(0, 8);
  }, [allPool]);

  const [index, setIndex] = useState(0);
  const [modeOverride, setModeOverride] = useState<'auto' | 'choices' | 'type'>('auto');
  const [hintRevealed, setHintRevealed] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [answered, setAnswered] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [struggledIds, setStruggledIds] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const current = deck[index];
  const stage = getStageConfig(index, allPool.length);
  const isTypingMode =
    modeOverride === 'type' || (modeOverride === 'auto' && stage.defaultTyping);

  const choices = useMemo(() => {
    if (!current) return [];
    const distractors = shuffle(allPool.filter((i) => i.ID !== current.ID)).slice(
      0,
      Math.max(1, stage.choiceCount - 1)
    );
    return shuffle([current, ...distractors]);
  }, [current, allPool, stage.choiceCount]);

  if (!current) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        No sentences available for Illustrated Cloze.
      </div>
    );
  }

  const clozeSentence = blankTargetInSentence(current.Example_FR, current.French);

  const buildResult = (
    nextCorrect: number,
    nextStruggled: string[],
    nextCompleted: string[],
    answeredTotal: number
  ): GameSessionResult => {
    const newIds = new Set(queueNew.map((i) => i.ID));
    return {
      gameName: 'Illustrated Cloze',
      accuracy: answeredTotal > 0 ? Math.round((nextCorrect / answeredTotal) * 100) : 100,
      struggledIds: nextStruggled,
      completedIds: nextCompleted,
      newCount: nextCompleted.filter((id) => newIds.has(id)).length,
      totalQuestions: answeredTotal,
      correctCount: nextCorrect,
    };
  };

  const recordOutcome = (correct: boolean) => {
    setAnswered(true);
    setWasCorrect(correct);
    const nextCompleted = Array.from(new Set([...completedIds, current.ID]));
    setCompletedIds(nextCompleted);

    let nextCorrect = correctCount;
    let nextStruggled = struggledIds;

    if (correct) {
      nextCorrect = correctCount + 1;
      setCorrectCount(nextCorrect);
      setStreak((s) => s + 1);
      void hapticSuccess();
    } else {
      nextStruggled = Array.from(new Set([...struggledIds, current.ID]));
      setStruggledIds(nextStruggled);
      setStreak(0);
      void hapticError();
    }

    onProgressUpdate?.(buildResult(nextCorrect, nextStruggled, nextCompleted, index + 1));
    void speakFrench(current.Example_FR || current.French);
  };

  const handleChoice = (option: VocabItem) => {
    if (answered) return;
    setSelectedChoiceId(option.ID);
    recordOutcome(option.ID === current.ID);
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (answered || !typedAnswer.trim()) return;
    const match = isFrenchAnswerMatch(typedAnswer, current.French, accentTolerant);
    recordOutcome(match);
  };

  const handleNext = () => {
    void hapticTap();
    if (index + 1 >= deck.length) {
      onComplete(buildResult(correctCount, struggledIds, completedIds, deck.length));
      return;
    }
    setIndex((i) => i + 1);
    setAnswered(false);
    setWasCorrect(false);
    setSelectedChoiceId(null);
    setTypedAnswer('');
    setHintRevealed(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <GameHud
        current={index + (answered ? 1 : 0)}
        total={deck.length}
        stageLabel={stage.label}
        streak={streak}
      />

      {/* Mode Override Pill */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            void hapticTap();
            setModeOverride((prev) =>
              prev === 'auto' ? (isTypingMode ? 'choices' : 'type') : prev === 'type' ? 'choices' : 'type'
            );
          }}
          className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl text-xs font-semibold border transition-colors ${
            isTypingMode
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300'
              : 'bg-slate-100 dark:bg-amoled-elevated border-slate-200 dark:border-amoled-border text-slate-700 dark:text-slate-200'
          }`}
        >
          {isTypingMode ? (
            <>
              <Keyboard className="w-3.5 h-3.5" />
              Typing Mode
            </>
          ) : (
            <>
              <ListChecks className="w-3.5 h-3.5" />
              {stage.choiceCount} Choices
            </>
          )}
        </button>
      </div>

      {/* Illustrated Sentence Card */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-5 flex flex-col items-center text-center gap-3.5">
        <SpriteIcon item={current} sprites={sprites} size={88} />
        <p className="text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
          {answered ? current.Example_FR : clozeSentence}
        </p>

        {stage.autoShowHint || hintRevealed || answered ? (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Meaning: <span className="text-indigo-600 dark:text-indigo-400">{current.English}</span>
          </p>
        ) : (
          <button
            type="button"
            onClick={() => {
              void hapticTap();
              setHintRevealed(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-[11px] font-semibold text-slate-600 dark:text-slate-300"
          >
            <Eye className="w-3.5 h-3.5 text-indigo-500" />
            Peek English Hint
          </button>
        )}
      </div>

      {/* Answer Area */}
      {!isTypingMode ? (
        <div className="grid grid-cols-1 gap-2">
          {choices.map((option) => {
            const isPicked = selectedChoiceId === option.ID;
            const isRight = option.ID === current.ID;
            let cls =
              'bg-slate-50 dark:bg-amoled-surface border-slate-200/80 dark:border-amoled-border text-slate-900 dark:text-white';
            if (answered) {
              if (isRight) {
                cls =
                  'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300';
              } else if (isPicked) {
                cls = 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300';
              } else {
                cls =
                  'opacity-40 bg-slate-50 dark:bg-amoled-surface border-slate-200/40 dark:border-amoled-border/40';
              }
            }
            return (
              <button
                key={option.ID}
                type="button"
                disabled={answered}
                onClick={() => handleChoice(option)}
                className={`min-h-[52px] px-4 rounded-2xl border font-semibold text-sm text-left flex items-center justify-between active:scale-[0.99] transition-all ${cls}`}
              >
                <span>{option.French}</span>
                {answered && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                {answered && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-500" />}
              </button>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleTypedSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            value={typedAnswer}
            onChange={(e) => setTypedAnswer(e.target.value)}
            disabled={answered}
            placeholder="Type the missing French expression..."
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="w-full min-h-[56px] px-4 rounded-2xl bg-slate-50 dark:bg-amoled-surface border border-slate-200 dark:border-amoled-border text-base font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {!answered && (
            <button
              type="submit"
              disabled={!typedAnswer.trim()}
              className="w-full min-h-[56px] rounded-2xl bg-indigo-600 disabled:opacity-40 text-white font-semibold text-sm active:scale-[0.98] transition-transform"
            >
              Check Answer
            </button>
          )}
        </form>
      )}

      {/* Feedback */}
      <AnimatePresence>
        {answered && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-3xl p-4 border ${
              wasCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-rose-500/10 border-rose-500/30'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white">
                  {wasCorrect ? 'Parfait !' : `Answer: ${current.French}`}
                </p>
                {current.Notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{current.Notes}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void speakFrench(current.Example_FR || current.French, true)}
                className="p-2.5 rounded-xl bg-white/80 dark:bg-amoled-elevated text-indigo-500 shrink-0"
                aria-label="Replay sentence"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="mt-3 w-full min-h-[54px] rounded-2xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              {index + 1 >= deck.length ? 'Finish Cloze' : 'Next Sentence'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
