import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Eye, Lightbulb, Volume2, XCircle } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from '../components/SpriteIcon';
import { GameHud } from '../components/GameHud';
import { hapticError, hapticSuccess, hapticTap } from '../services/haptics';
import { speakFrench } from '../services/speech';
import { isFrenchAnswerMatch, shuffle } from '../utils/french';

interface PureVisualRecallGameProps {
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  sprites: Record<string, string>;
  accentTolerant: boolean;
  onComplete: (result: GameSessionResult) => void;
  onProgressUpdate?: (partial: GameSessionResult) => void;
}

function getRecallStage(index: number) {
  if (index < 2) {
    return { label: 'Stage 1 • Warm-up', timerSeconds: null as number | null, allowHint: true };
  }
  if (index < 5) {
    return { label: 'Stage 2 • 15s Recall', timerSeconds: 15, allowHint: true };
  }
  return { label: 'Stage 3 • 10s Lightning', timerSeconds: 10, allowHint: false };
}

export const PureVisualRecallGame: React.FC<PureVisualRecallGameProps> = ({
  queueNew,
  queueReview,
  sprites,
  accentTolerant,
  onComplete,
  onProgressUpdate,
}) => {
  const deck = useMemo(() => {
    const map = new Map<string, VocabItem>();
    [...queueReview, ...queueNew].forEach((i) => map.set(i.ID, i));
    return shuffle(Array.from(map.values())).slice(0, 8);
  }, [queueNew, queueReview]);

  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [phase, setPhase] = useState<'prompt' | 'self-grade' | 'typed-feedback'>('prompt');
  const [typedCorrect, setTypedCorrect] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [struggledIds, setStruggledIds] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const current = deck[index];
  const stage = getRecallStage(index);
  const [timeLeft, setTimeLeft] = useState<number | null>(stage.timerSeconds);

  useEffect(() => {
    setTimeLeft(stage.timerSeconds);
  }, [index, stage.timerSeconds]);

  useEffect(() => {
    if (stage.timerSeconds === null || phase !== 'prompt') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [index, stage.timerSeconds, phase]);

  // If timer expires during prompt, auto-reveal into self-grade so user still learns
  useEffect(() => {
    if (timeLeft === 0 && phase === 'prompt' && current) {
      void hapticError();
      void speakFrench(current.French);
      setPhase('self-grade');
    }
  }, [timeLeft, phase, current]);

  if (!current) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        No vocabulary available for Pure Visual Recall.
      </div>
    );
  }

  const firstLetterHint = current.French.split(' ')
    .map((w) => (w.length > 1 ? `${w[0]}${'•'.repeat(Math.min(w.length - 1, 5))}` : w))
    .join(' ');

  const buildResult = (
    nextCorrect: number,
    nextStruggled: string[],
    nextCompleted: string[],
    answeredTotal: number
  ): GameSessionResult => {
    const newIds = new Set(queueNew.map((i) => i.ID));
    return {
      gameName: 'Pure Visual Recall',
      accuracy: answeredTotal > 0 ? Math.round((nextCorrect / answeredTotal) * 100) : 100,
      struggledIds: nextStruggled,
      completedIds: nextCompleted,
      newCount: nextCompleted.filter((id) => newIds.has(id)).length,
      totalQuestions: answeredTotal,
      correctCount: nextCorrect,
    };
  };

  const advance = (nextCorrect: number, nextStruggled: string[], nextCompleted: string[]) => {
    if (index + 1 >= deck.length) {
      onComplete(buildResult(nextCorrect, nextStruggled, nextCompleted, deck.length));
      return;
    }
    setIndex((i) => i + 1);
    setTyped('');
    setShowHint(false);
    setPhase('prompt');
    setTypedCorrect(false);
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typed.trim() || phase !== 'prompt') return;

    const ok = isFrenchAnswerMatch(typed, current.French, accentTolerant);
    setTypedCorrect(ok);
    setPhase('typed-feedback');
    const nextCompleted = Array.from(new Set([...completedIds, current.ID]));
    setCompletedIds(nextCompleted);

    let nextCorrect = correctCount;
    let nextStruggled = struggledIds;

    if (ok) {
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
    void speakFrench(current.French);
  };

  const handleReveal = () => {
    void hapticTap();
    setPhase('self-grade');
    void speakFrench(current.French);
  };

  const handleSelfGrade = (grade: 'got-it' | 'hard' | 'missed') => {
    const nextCompleted = Array.from(new Set([...completedIds, current.ID]));
    setCompletedIds(nextCompleted);

    let nextCorrect = correctCount;
    let nextStruggled = struggledIds;

    if (grade === 'got-it') {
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
    advance(nextCorrect, nextStruggled, nextCompleted);
  };

  return (
    <div className="flex flex-col gap-4">
      <GameHud
        current={index + (phase === 'prompt' ? 0 : 1)}
        total={deck.length}
        stageLabel={stage.label}
        streak={streak}
        timeLeft={timeLeft}
        maxTime={stage.timerSeconds ?? 15}
      />

      {/* Visual-only Card */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-6 flex flex-col items-center text-center gap-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {stage.allowHint ? 'Recall the French from the icon' : 'Lightning Round • No hints!'}
        </span>

        <SpriteIcon item={current} sprites={sprites} size={136} />

        {phase === 'prompt' && showHint && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-3.5 py-1.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 font-mono text-sm font-bold tracking-wider"
          >
            {firstLetterHint}
          </motion.div>
        )}

        {phase !== 'prompt' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-1"
          >
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {current.French}
              </h2>
              <button
                type="button"
                onClick={() => void speakFrench(current.French, true)}
                className="p-2 rounded-xl bg-white dark:bg-amoled-elevated text-indigo-500"
                aria-label="Replay audio"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{current.English}</p>
            {current.Notes && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                {current.Notes}
              </p>
            )}
          </motion.div>
        )}
      </div>

      {/* Prompt Controls */}
      {phase === 'prompt' && (
        <div className="flex flex-col gap-3">
          <form onSubmit={handleTypedSubmit} className="flex flex-col gap-2.5">
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={
                accentTolerant
                  ? 'Type French (accents optional)...'
                  : 'Type exact French (with accents)...'
              }
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="w-full min-h-[56px] px-4 rounded-2xl bg-slate-50 dark:bg-amoled-surface border border-slate-200 dark:border-amoled-border text-base font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!typed.trim()}
              className="w-full min-h-[56px] rounded-2xl bg-indigo-600 disabled:opacity-40 text-white font-semibold text-sm active:scale-[0.98] transition-transform"
            >
              Check Typed Answer
            </button>
          </form>

          <div className={`grid gap-2.5 ${stage.allowHint ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {stage.allowHint && (
              <button
                type="button"
                onClick={() => {
                  void hapticTap();
                  setShowHint(true);
                }}
                className="min-h-[52px] rounded-2xl bg-slate-100 dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Lightbulb className="w-4 h-4 text-amber-500" />
                First-Letter Hint
              </button>
            )}
            <button
              type="button"
              onClick={handleReveal}
              className="min-h-[52px] rounded-2xl bg-slate-100 dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <Eye className="w-4 h-4 text-indigo-500" />
              Reveal & Self-Grade
            </button>
          </div>
        </div>
      )}

      {/* Self-Grade Buttons */}
      <AnimatePresence>
        {phase === 'self-grade' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-3 gap-2.5"
          >
            <button
              type="button"
              onClick={() => handleSelfGrade('missed')}
              className="min-h-[60px] rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 font-bold text-sm active:scale-95 transition-transform"
            >
              Missed
            </button>
            <button
              type="button"
              onClick={() => handleSelfGrade('hard')}
              className="min-h-[60px] rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-300 font-bold text-sm active:scale-95 transition-transform"
            >
              Hard
            </button>
            <button
              type="button"
              onClick={() => handleSelfGrade('got-it')}
              className="min-h-[60px] rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-300 font-bold text-sm active:scale-95 transition-transform"
            >
              Got It
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Typed Feedback */}
      <AnimatePresence>
        {phase === 'typed-feedback' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-3xl p-4 border ${
              typedCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-rose-500/10 border-rose-500/30'
            }`}
          >
            <div className="flex items-center gap-2 mb-3">
              {typedCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-500" />
              )}
              <p className="font-bold text-sm text-slate-900 dark:text-white">
                {typedCorrect ? 'Exact recall!' : `You typed "${typed}"`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void hapticTap();
                advance(correctCount, struggledIds, completedIds);
              }}
              className="w-full min-h-[54px] rounded-2xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              {index + 1 >= deck.length ? 'Finish Recall' : 'Next Card'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
