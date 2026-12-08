import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from '../components/SpriteIcon';
import { GameHud } from '../components/GameHud';
import { hapticError, hapticSuccess, hapticTap } from '../services/haptics';
import { speakFrench } from '../services/speech';
import { normalizeFrench, shuffle, tokenizeFrenchPhrase } from '../utils/french';

interface PhraseBuilderGameProps {
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  sprites: Record<string, string>;
  onComplete: (result: GameSessionResult) => void;
  onProgressUpdate?: (partial: GameSessionResult) => void;
}

interface WordTile {
  id: string;
  word: string;
  isDecoy: boolean;
}

const FALLBACK_DECOYS = ['toujours', 'jamais', 'beaucoup', 'avec', 'sans', 'très', 'bien', 'encore'];

function getTierConfig(index: number) {
  if (index < 2) {
    return { label: 'Tier 1 • 1 Decoy', decoyCount: 1, timerSeconds: null as number | null };
  }
  if (index < 4) {
    return { label: 'Tier 2 • 2 Decoys • 25s', decoyCount: 2, timerSeconds: 25 };
  }
  return { label: 'Tier 3 • 3 Decoys • 20s', decoyCount: 3, timerSeconds: 20 };
}

export const PhraseBuilderGame: React.FC<PhraseBuilderGameProps> = ({
  queueNew,
  queueReview,
  sprites,
  onComplete,
  onProgressUpdate,
}) => {
  const allPool = useMemo(() => {
    const map = new Map<string, VocabItem>();
    [...queueNew, ...queueReview].forEach((i) => map.set(i.ID, i));
    return Array.from(map.values());
  }, [queueNew, queueReview]);

  const deck = useMemo(() => {
    const phrasesAndSayings = allPool.filter((i) => i.Type === 'Phrase' || i.Type === 'Saying');
    const multiWord = allPool.filter((i) => tokenizeFrenchPhrase(i.French).length >= 2);
    const source =
      phrasesAndSayings.length > 0
        ? phrasesAndSayings
        : multiWord.length > 0
          ? multiWord
          : allPool;
    return shuffle(source).slice(0, 7);
  }, [allPool]);

  const [index, setIndex] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [struggledIds, setStruggledIds] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const current = deck[index];
  const tier = getTierConfig(index);
  const [timeLeft, setTimeLeft] = useState<number | null>(tier.timerSeconds);

  useEffect(() => {
    setTimeLeft(tier.timerSeconds);
    setTimedOut(false);
  }, [index, tier.timerSeconds]);

  useEffect(() => {
    if (tier.timerSeconds === null || checked) return;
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
  }, [index, tier.timerSeconds, checked]);

  const { targetTokens, bankTiles } = useMemo(() => {
    if (!current) return { targetTokens: [], bankTiles: [] };
    const tokens = tokenizeFrenchPhrase(current.French);
    const lowerTarget = new Set(tokens.map((t) => t.toLowerCase()));

    const otherWords = shuffle(
      allPool
        .filter((i) => i.ID !== current.ID)
        .flatMap((i) => tokenizeFrenchPhrase(i.French))
        .filter((w) => w.length >= 2 && !lowerTarget.has(w.toLowerCase()))
    );

    const uniqueDecoys: string[] = [];
    for (const w of [...otherWords, ...shuffle(FALLBACK_DECOYS)]) {
      if (!lowerTarget.has(w.toLowerCase()) && !uniqueDecoys.includes(w)) {
        uniqueDecoys.push(w);
      }
      if (uniqueDecoys.length === tier.decoyCount) break;
    }

    const tiles: WordTile[] = [
      ...tokens.map((word, i) => ({ id: `t-${i}-${word}`, word, isDecoy: false })),
      ...uniqueDecoys.map((word, i) => ({ id: `d-${i}-${word}`, word, isDecoy: true })),
    ];

    return {
      targetTokens: tokens,
      bankTiles: shuffle(tiles),
    };
  }, [current, allPool, tier.decoyCount]);

  const buildResult = (
    nextCorrect: number,
    nextStruggled: string[],
    nextCompleted: string[],
    answeredTotal: number
  ): GameSessionResult => {
    const newIds = new Set(queueNew.map((i) => i.ID));
    return {
      gameName: 'Phrase & Saying Builder',
      accuracy: answeredTotal > 0 ? Math.round((nextCorrect / answeredTotal) * 100) : 100,
      struggledIds: nextStruggled,
      completedIds: nextCompleted,
      newCount: nextCompleted.filter((id) => newIds.has(id)).length,
      totalQuestions: answeredTotal,
      correctCount: nextCorrect,
    };
  };

  // Auto-fail if per-phrase timer hits 0
  useEffect(() => {
    if (timeLeft === 0 && !checked && current) {
      setTimedOut(true);
      setChecked(true);
      setIsCorrect(false);
      setStreak(0);
      const nextCompleted = Array.from(new Set([...completedIds, current.ID]));
      const nextStruggled = Array.from(new Set([...struggledIds, current.ID]));
      setCompletedIds(nextCompleted);
      setStruggledIds(nextStruggled);
      void hapticError();
      void speakFrench(current.French);
      onProgressUpdate?.(buildResult(correctCount, nextStruggled, nextCompleted, index + 1));
    }
  }, [timeLeft, checked, current]);

  if (!current) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        No phrases or sayings available yet.
      </div>
    );
  }

  const selectedTiles = selectedIds
    .map((id) => bankTiles.find((t) => t.id === id))
    .filter((t): t is WordTile => Boolean(t));

  const toggleBankTile = (tile: WordTile) => {
    if (checked) return;
    void hapticTap();
    if (selectedIds.includes(tile.id)) {
      setSelectedIds((prev) => prev.filter((id) => id !== tile.id));
    } else {
      setSelectedIds((prev) => [...prev, tile.id]);
    }
  };

  const handleCheck = () => {
    if (checked || selectedTiles.length === 0) return;
    const built = selectedTiles.map((t) => t.word).join(' ');
    const expected = targetTokens.join(' ');
    const ok = normalizeFrench(built, false) === normalizeFrench(expected, false);

    setChecked(true);
    setIsCorrect(ok);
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

  const handleNext = () => {
    void hapticTap();
    if (index + 1 >= deck.length) {
      onComplete(buildResult(correctCount, struggledIds, completedIds, deck.length));
      return;
    }
    setIndex((i) => i + 1);
    setSelectedIds([]);
    setChecked(false);
    setIsCorrect(false);
    setTimedOut(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <GameHud
        current={index + (checked ? 1 : 0)}
        total={deck.length}
        stageLabel={tier.label}
        streak={streak}
        timeLeft={timeLeft}
        maxTime={tier.timerSeconds ?? 25}
      />

      {/* Prompt */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-5 flex items-center gap-4">
        <SpriteIcon item={current} sprites={sprites} size={80} />
        <div className="min-w-0 flex-1">
          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/15 text-violet-600 dark:text-violet-300 mb-1.5">
            {current.Type}
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
            {current.English}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Dodge {tier.decoyCount} decoy{tier.decoyCount > 1 ? 's' : ''} • Tap words in order
          </p>
        </div>
      </div>

      {/* Answer Construction Tray */}
      <div className="min-h-[84px] rounded-3xl bg-white dark:bg-amoled-surface border-2 border-dashed border-slate-200 dark:border-amoled-border p-3.5 flex flex-wrap gap-2 items-center">
        {selectedTiles.length === 0 ? (
          <span className="text-xs text-slate-400 dark:text-slate-500 mx-auto">
            Tap French words below to assemble the phrase...
          </span>
        ) : (
          selectedTiles.map((tile) => (
            <motion.button
              key={tile.id}
              layout
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              type="button"
              disabled={checked}
              onClick={() => toggleBankTile(tile)}
              className="px-3.5 min-h-[44px] rounded-xl bg-indigo-600 text-white font-semibold text-sm shadow-sm active:scale-95 transition-transform"
            >
              {tile.word}
            </motion.button>
          ))
        )}
      </div>

      {/* Word Bank */}
      <div className="flex flex-wrap gap-2 justify-center py-1">
        {bankTiles.map((tile) => {
          const used = selectedIds.includes(tile.id);
          return (
            <button
              key={tile.id}
              type="button"
              disabled={used || checked}
              onClick={() => toggleBankTile(tile)}
              className={`px-4 min-h-[48px] rounded-2xl border font-semibold text-sm transition-all active:scale-95 ${
                used
                  ? 'opacity-25 bg-slate-100 dark:bg-amoled-elevated border-transparent'
                  : 'bg-slate-50 dark:bg-amoled-elevated border-slate-200 dark:border-amoled-border text-slate-900 dark:text-white'
              }`}
            >
              {tile.word}
            </button>
          );
        })}
      </div>

      {/* Actions */}
      {!checked ? (
        <div className="flex gap-2.5 mt-1">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => {
              void hapticTap();
              setSelectedIds([]);
            }}
            className="px-4 min-h-[56px] rounded-2xl bg-slate-100 dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-slate-600 dark:text-slate-300 disabled:opacity-40"
            aria-label="Clear tray"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleCheck}
            className="flex-1 min-h-[56px] rounded-2xl bg-indigo-600 disabled:opacity-40 text-white font-semibold text-sm active:scale-[0.98] transition-transform"
          >
            Check Phrase
          </button>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-3xl p-4 border ${
              isCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-rose-500/10 border-rose-500/30'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">
                    {isCorrect
                      ? 'Très bien !'
                      : timedOut
                        ? `Time's up! ${current.French}`
                        : current.French}
                  </p>
                  {current.Notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {current.Notes}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void speakFrench(current.French, true)}
                className="p-2.5 rounded-xl bg-white/80 dark:bg-amoled-elevated text-indigo-500 shrink-0"
                aria-label="Speak phrase"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="mt-3 w-full min-h-[54px] rounded-2xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              {index + 1 >= deck.length ? 'Finish Builder' : 'Next Phrase'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};
