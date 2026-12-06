import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Keyboard, ListChecks, Volume2, XCircle } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from '../components/SpriteIcon';
import { hapticError, hapticSuccess, hapticTap } from '../services/haptics';
import { speakFrench } from '../services/speech';
import { blankTargetInSentence, isFrenchAnswerMatch, shuffle } from '../utils/french';

interface IllustratedClozeGameProps {
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  sprites: Record<string, string>;
  accentTolerant: boolean;
  onComplete: (result: GameSessionResult) => void;
}

export const IllustratedClozeGame: React.FC<IllustratedClozeGameProps> = ({
  queueNew,
  queueReview,
  sprites,
  accentTolerant,
  onComplete,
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
  const [hardMode, setHardMode] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [answered, setAnswered] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  const [correctCount, setCorrectCount] = useState(0);
  const [struggledIds, setStruggledIds] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const current = deck[index];

  const choices = useMemo(() => {
    if (!current) return [];
    const distractors = shuffle(allPool.filter((i) => i.ID !== current.ID)).slice(0, 3);
    return shuffle([current, ...distractors]);
  }, [current, allPool]);

  if (!current) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        No sentences available for Illustrated Cloze.
      </div>
    );
  }

  const clozeSentence = blankTargetInSentence(current.Example_FR, current.French);

  const recordOutcome = (correct: boolean) => {
    setAnswered(true);
    setWasCorrect(correct);
    setCompletedIds((prev) => Array.from(new Set([...prev, current.ID])));

    if (correct) {
      setCorrectCount((c) => c + 1);
      void hapticSuccess();
    } else {
      setStruggledIds((prev) => Array.from(new Set([...prev, current.ID])));
      void hapticError();
    }

    // Speak the complete French example sentence on answer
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
      const accuracy = Math.round((correctCount / deck.length) * 100);
      const newIds = new Set(queueNew.map((i) => i.ID));
      onComplete({
        gameName: 'Illustrated Cloze',
        accuracy,
        struggledIds,
        completedIds,
        newCount: completedIds.filter((id) => newIds.has(id)).length,
        totalQuestions: deck.length,
        correctCount,
      });
      return;
    }
    setIndex((i) => i + 1);
    setAnswered(false);
    setWasCorrect(false);
    setSelectedChoiceId(null);
    setTypedAnswer('');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header: progress + Hard Mode toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1">
          <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-amoled-elevated overflow-hidden">
            <motion.div
              className="h-full bg-indigo-500 rounded-full"
              initial={false}
              animate={{ width: `${((index + (answered ? 1 : 0)) / deck.length) * 100}%` }}
            />
          </div>
          <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
            {index + 1}/{deck.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            void hapticTap();
            setHardMode((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-semibold border transition-colors ${
            hardMode
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300'
              : 'bg-slate-100 dark:bg-amoled-elevated border-slate-200 dark:border-amoled-border text-slate-700 dark:text-slate-200'
          }`}
        >
          {hardMode ? (
            <>
              <Keyboard className="w-3.5 h-3.5" />
              Hard: Type
            </>
          ) : (
            <>
              <ListChecks className="w-3.5 h-3.5" />
              Choices
            </>
          )}
        </button>
      </div>

      {/* Illustrated Sentence Card */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-5 flex flex-col items-center text-center gap-4">
        <SpriteIcon item={current} sprites={sprites} size={92} />
        <p className="text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
          {answered ? current.Example_FR : clozeSentence}
        </p>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Hint: <span className="text-indigo-600 dark:text-indigo-400">{current.English}</span>
        </p>
      </div>

      {/* Answer Input Area */}
      {!hardMode ? (
        <div className="grid grid-cols-1 gap-2.5">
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
                cls = 'opacity-45 bg-slate-50 dark:bg-amoled-surface border-slate-200/40 dark:border-amoled-border/40';
              }
            }
            return (
              <button
                key={option.ID}
                type="button"
                disabled={answered}
                onClick={() => handleChoice(option)}
                className={`min-h-[56px] px-4 rounded-2xl border font-semibold text-base text-left flex items-center justify-between active:scale-[0.99] transition-all ${cls}`}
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
              className="mt-3 w-full min-h-[56px] rounded-2xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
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
