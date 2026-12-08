import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Image as ImageIcon, Languages } from 'lucide-react';
import type { GameSessionResult, VocabItem } from '../types';
import { SpriteIcon } from '../components/SpriteIcon';
import { GameHud } from '../components/GameHud';
import { hapticError, hapticSuccess, hapticTap } from '../services/haptics';
import { speakFrench } from '../services/speech';
import { shuffle } from '../utils/french';

interface RefillMatchGameProps {
  queueNew: VocabItem[];
  queueReview: VocabItem[];
  sprites: Record<string, string>;
  onComplete: (result: GameSessionResult) => void;
  onProgressUpdate?: (partial: GameSessionResult) => void;
}

interface SlotEntry {
  item: VocabItem;
  cleared: boolean;
}

const BOARD_SIZE = 5;
const TARGET_MATCHES = 12;
const INITIAL_SECONDS = 60;

function pickWeightedItem(
  queueNew: VocabItem[],
  queueReview: VocabItem[],
  excludeIds: Set<string>
): VocabItem | null {
  const availNew = queueNew.filter((i) => !excludeIds.has(i.ID));
  const availReview = queueReview.filter((i) => !excludeIds.has(i.ID));

  if (availNew.length === 0 && availReview.length === 0) return null;
  if (availNew.length === 0) return availReview[Math.floor(Math.random() * availReview.length)];
  if (availReview.length === 0) return availNew[Math.floor(Math.random() * availNew.length)];

  const pickFromNew = Math.random() < 0.6;
  const pool = pickFromNew ? availNew : availReview;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const RefillMatchGame: React.FC<RefillMatchGameProps> = ({
  queueNew,
  queueReview,
  sprites,
  onComplete,
  onProgressUpdate,
}) => {
  const uniquePool = useMemo(() => {
    const map = new Map<string, VocabItem>();
    [...queueNew, ...queueReview].forEach((i) => map.set(i.ID, i));
    return Array.from(map.values());
  }, [queueNew, queueReview]);

  const initialBoardSize = Math.min(BOARD_SIZE, uniquePool.length);

  const [rightMode, setRightMode] = useState<'icons' | 'english'>('icons');
  const [leftSlots, setLeftSlots] = useState<SlotEntry[]>([]);
  const [rightSlots, setRightSlots] = useState<SlotEntry[]>([]);
  const [selectedLeftIdx, setSelectedLeftIdx] = useState<number | null>(null);
  const [selectedRightIdx, setSelectedRightIdx] = useState<number | null>(null);
  const [wrongPair, setWrongPair] = useState<{ left: number; right: number } | null>(null);

  const [matchesDone, setMatchesDone] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(INITIAL_SECONDS);
  const [timeBonusText, setTimeBonusText] = useState<string | null>(null);

  const struggledRef = useRef<Set<string>>(new Set());
  const completedRef = useRef<Set<string>>(new Set());
  const refillTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const buildResult = useCallback(
    (finalMatches: number, finalMistakes: number): GameSessionResult => {
      const totalAttempts = finalMatches + finalMistakes;
      const accuracy = totalAttempts > 0 ? Math.round((finalMatches / totalAttempts) * 100) : 100;
      const newIds = new Set(queueNew.map((i) => i.ID));
      const completed = Array.from(completedRef.current);
      return {
        gameName: '5×5 Refill Match',
        accuracy,
        struggledIds: Array.from(struggledRef.current),
        completedIds: completed,
        newCount: completed.filter((id) => newIds.has(id)).length,
        totalQuestions: Math.max(finalMatches, 1),
        correctCount: Math.max(0, finalMatches - struggledRef.current.size),
      };
    },
    [queueNew]
  );

  const finishGame = useCallback(
    (finalMatches: number, finalMistakes: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (refillTimerRef.current) window.clearTimeout(refillTimerRef.current);
      onComplete(buildResult(finalMatches, finalMistakes));
    },
    [buildResult, onComplete]
  );

  const initBoard = useCallback(() => {
    const chosen: VocabItem[] = [];
    const activeIds = new Set<string>();
    for (let i = 0; i < initialBoardSize; i++) {
      const picked = pickWeightedItem(queueNew, queueReview, activeIds);
      if (picked) {
        chosen.push(picked);
        activeIds.add(picked.ID);
      }
    }
    setLeftSlots(chosen.map((item) => ({ item, cleared: false })));
    setRightSlots(shuffle(chosen).map((item) => ({ item, cleared: false })));
    setSelectedLeftIdx(null);
    setSelectedRightIdx(null);
    setWrongPair(null);
  }, [initialBoardSize, queueNew, queueReview]);

  useEffect(() => {
    initBoard();
    return () => {
      if (refillTimerRef.current) window.clearTimeout(refillTimerRef.current);
    };
  }, [initBoard]);

  // 60s Time Attack countdown
  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishGame(matchesDone, mistakes);
    }
  }, [timeLeft, matchesDone, mistakes, finishGame]);

  const isFever = matchesDone >= 6;
  const refillDelayMs = isFever ? 600 : 800;

  // Refill 2 cleared pairs after pause
  useEffect(() => {
    if (finishedRef.current) return;
    const clearedLeftIndices = leftSlots
      .map((s, idx) => (s.cleared ? idx : -1))
      .filter((idx) => idx !== -1);
    const clearedRightIndices = rightSlots
      .map((s, idx) => (s.cleared ? idx : -1))
      .filter((idx) => idx !== -1);

    const remainingNeeded = TARGET_MATCHES - matchesDone;
    const activeCount = leftSlots.filter((s) => !s.cleared).length;

    if (matchesDone >= TARGET_MATCHES && activeCount === 0) {
      finishGame(matchesDone, mistakes);
      return;
    }

    if (
      clearedLeftIndices.length >= 2 &&
      clearedRightIndices.length >= 2 &&
      remainingNeeded > activeCount
    ) {
      if (refillTimerRef.current) window.clearTimeout(refillTimerRef.current);
      refillTimerRef.current = window.setTimeout(() => {
        setLeftSlots((prevLeft) => {
          const activeIds = new Set(prevLeft.filter((s) => !s.cleared).map((s) => s.item.ID));
          const toFillLeft = prevLeft
            .map((s, idx) => (s.cleared ? idx : -1))
            .filter((idx) => idx !== -1)
            .slice(0, 2);

          const freshItems: VocabItem[] = [];
          for (let i = 0; i < toFillLeft.length; i++) {
            const candidate = pickWeightedItem(queueNew, queueReview, activeIds);
            if (candidate) {
              freshItems.push(candidate);
              activeIds.add(candidate.ID);
            }
          }
          if (freshItems.length === 0) return prevLeft;

          const nextLeft = [...prevLeft];
          toFillLeft.forEach((slotIdx, i) => {
            if (freshItems[i]) {
              nextLeft[slotIdx] = { item: freshItems[i], cleared: false };
            }
          });

          const shuffledFresh = shuffle(freshItems);
          setRightSlots((prevRight) => {
            const toFillRight = prevRight
              .map((s, idx) => (s.cleared ? idx : -1))
              .filter((idx) => idx !== -1)
              .slice(0, shuffledFresh.length);
            const nextRight = [...prevRight];
            toFillRight.forEach((slotIdx, i) => {
              if (shuffledFresh[i]) {
                nextRight[slotIdx] = { item: shuffledFresh[i], cleared: false };
              }
            });
            return nextRight;
          });

          return nextLeft;
        });
      }, refillDelayMs);
    } else if (matchesDone >= TARGET_MATCHES) {
      finishGame(matchesDone, mistakes);
    }
  }, [leftSlots, rightSlots, matchesDone, mistakes, queueNew, queueReview, finishGame, refillDelayMs]);

  const checkPair = (lIdx: number, rIdx: number) => {
    const leftEntry = leftSlots[lIdx];
    const rightEntry = rightSlots[rIdx];
    if (!leftEntry || !rightEntry || leftEntry.cleared || rightEntry.cleared) return;

    if (leftEntry.item.ID === rightEntry.item.ID) {
      void hapticSuccess();
      completedRef.current.add(leftEntry.item.ID);
      const nextMatches = matchesDone + 1;
      const nextStreak = streak + 1;
      setMatchesDone(nextMatches);
      setStreak(nextStreak);

      // Every 3 consecutive clean matches -> +5s Time Bonus!
      if (nextStreak % 3 === 0) {
        setTimeLeft((t) => Math.min(INITIAL_SECONDS, t + 5));
        setTimeBonusText('+5s!');
        window.setTimeout(() => setTimeBonusText(null), 950);
      }

      onProgressUpdate?.(buildResult(nextMatches, mistakes));

      setLeftSlots((prev) => prev.map((s, i) => (i === lIdx ? { ...s, cleared: true } : s)));
      setRightSlots((prev) => prev.map((s, i) => (i === rIdx ? { ...s, cleared: true } : s)));
      setSelectedLeftIdx(null);
      setSelectedRightIdx(null);

      if (nextMatches >= TARGET_MATCHES) {
        window.setTimeout(() => finishGame(nextMatches, mistakes), 400);
      }
    } else {
      void hapticError();
      struggledRef.current.add(leftEntry.item.ID);
      struggledRef.current.add(rightEntry.item.ID);
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setStreak(0);
      onProgressUpdate?.(buildResult(matchesDone, nextMistakes));
      setWrongPair({ left: lIdx, right: rIdx });
      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedLeftIdx(null);
        setSelectedRightIdx(null);
      }, 420);
    }
  };

  const handleLeftTap = (idx: number) => {
    if (wrongPair || leftSlots[idx]?.cleared) return;
    void hapticTap();
    void speakFrench(leftSlots[idx].item.French);
    if (selectedLeftIdx === idx) {
      setSelectedLeftIdx(null);
      return;
    }
    setSelectedLeftIdx(idx);
    if (selectedRightIdx !== null) {
      checkPair(idx, selectedRightIdx);
    }
  };

  const handleRightTap = (idx: number) => {
    if (wrongPair || rightSlots[idx]?.cleared) return;
    void hapticTap();
    if (selectedRightIdx === idx) {
      setSelectedRightIdx(null);
      return;
    }
    setSelectedRightIdx(idx);
    if (selectedLeftIdx !== null) {
      checkPair(selectedLeftIdx, idx);
    }
  };

  if (uniquePool.length < 2) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        Need at least 2 vocabulary items to play 5×5 Refill Match.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <GameHud
        current={matchesDone}
        total={TARGET_MATCHES}
        stageLabel={isFever ? 'Fever Wave • Fast Refill' : 'Time Attack • 60/40'}
        streak={streak}
        timeLeft={timeLeft}
        maxTime={INITIAL_SECONDS}
        timeBonusText={timeBonusText}
      />

      {/* Mode Toggle */}
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          3-streak = <strong className="text-emerald-500">+5s bonus</strong>
        </span>
        <button
          type="button"
          onClick={() => {
            void hapticTap();
            setRightMode((m) => (m === 'icons' ? 'english' : 'icons'));
          }}
          className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl text-xs font-semibold bg-slate-100 dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
        >
          {rightMode === 'icons' ? (
            <>
              <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
              Icons
            </>
          ) : (
            <>
              <Languages className="w-3.5 h-3.5 text-indigo-500" />
              English
            </>
          )}
        </button>
      </div>

      {/* 5x5 Matching Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2.5">
          {leftSlots.map((slot, idx) => {
            const isSelected = selectedLeftIdx === idx;
            const isWrong = wrongPair?.left === idx;
            return (
              <motion.button
                key={`L-${idx}-${slot.item.ID}`}
                layout
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{
                  opacity: slot.cleared ? 0.14 : 1,
                  scale: slot.cleared ? 0.95 : 1,
                  x: isWrong ? [0, -6, 6, -4, 4, 0] : 0,
                }}
                transition={{ duration: 0.22 }}
                disabled={slot.cleared}
                onClick={() => handleLeftTap(idx)}
                className={`min-h-[80px] px-3 py-2 rounded-2xl border text-center flex flex-col items-center justify-center transition-colors ${
                  isWrong
                    ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-300'
                    : isSelected
                      ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/25'
                      : 'bg-slate-50 dark:bg-amoled-surface border-slate-200/80 dark:border-amoled-border text-slate-900 dark:text-white'
                }`}
              >
                <span className="font-bold text-sm leading-snug">{slot.item.French}</span>
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5">
          {rightSlots.map((slot, idx) => {
            const isSelected = selectedRightIdx === idx;
            const isWrong = wrongPair?.right === idx;
            return (
              <motion.button
                key={`R-${idx}-${slot.item.ID}`}
                layout
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{
                  opacity: slot.cleared ? 0.14 : 1,
                  scale: slot.cleared ? 0.95 : 1,
                  x: isWrong ? [0, -6, 6, -4, 4, 0] : 0,
                }}
                transition={{ duration: 0.22 }}
                disabled={slot.cleared}
                onClick={() => handleRightTap(idx)}
                className={`min-h-[80px] px-3 py-2 rounded-2xl border flex items-center justify-center transition-colors ${
                  isWrong
                    ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-300'
                    : isSelected
                      ? 'bg-indigo-500/15 border-indigo-500 ring-2 ring-indigo-500/30 text-indigo-700 dark:text-indigo-200'
                      : 'bg-slate-50 dark:bg-amoled-surface border-slate-200/80 dark:border-amoled-border text-slate-800 dark:text-slate-100'
                }`}
              >
                {rightMode === 'icons' ? (
                  <SpriteIcon item={slot.item} sprites={sprites} size={62} />
                ) : (
                  <span className="font-semibold text-sm text-center leading-snug">
                    {slot.item.English}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
