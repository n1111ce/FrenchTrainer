import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Flame,
  Grid2x2,
  Layers,
  Puzzle,
  RefreshCw,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { ApiResponse, OtaStatus, PermanentGameId } from '../types';
import { hapticTap } from '../services/haptics';

interface HomePageProps {
  data: ApiResponse;
  dataSource: 'live' | 'demo' | 'offline-cache';
  otaStatus: OtaStatus;
  refreshing: boolean;
  onRefreshAndCheckOta: () => void;
  onLaunchDaily: () => void;
  onLaunchGame: (gameId: PermanentGameId) => void;
}

const PERMANENT_GAMES: {
  id: PermanentGameId;
  title: string;
  subtitle: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'pretest',
    title: 'Pretest Guess',
    subtitle: '2 → 4 → 6 icon waves • Audio + streaks',
    accent: 'bg-sky-500/15 text-sky-500 dark:text-sky-400',
    icon: Zap,
  },
  {
    id: 'refill-match',
    title: '5×5 Refill Match',
    subtitle: '60s Time Attack • +5s combo bonuses',
    accent: 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400',
    icon: Grid2x2,
  },
  {
    id: 'cloze',
    title: 'Illustrated Cloze',
    subtitle: '3 → 5 choices → Type Boss stage',
    accent: 'bg-amber-500/15 text-amber-500 dark:text-amber-400',
    icon: BookOpen,
  },
  {
    id: 'phrase-builder',
    title: 'Phrase & Saying Builder',
    subtitle: '1 → 3 decoys • 25s/20s timed tiers',
    accent: 'bg-violet-500/15 text-violet-500 dark:text-violet-400',
    icon: Puzzle,
  },
  {
    id: 'visual-recall',
    title: 'Pure Visual Recall',
    subtitle: 'Warm-up → 15s → 10s Lightning',
    accent: 'bg-rose-500/15 text-rose-500 dark:text-rose-400',
    icon: Brain,
  },
];

function getMetric(data: ApiResponse, key: string, fallback: string): string {
  const found = data.dashboard.find(
    (m) => String(m.Metric).toLowerCase() === key.toLowerCase()
  );
  return found && found.Value !== '' && found.Value !== undefined
    ? String(found.Value)
    : fallback;
}

export const HomePage: React.FC<HomePageProps> = ({
  data,
  dataSource,
  otaStatus,
  refreshing,
  onRefreshAndCheckOta,
  onLaunchDaily,
  onLaunchGame,
}) => {
  const level = getMetric(data, 'Current_Level', 'A2');
  const streak = getMetric(data, 'Daily_Streak', '—');
  const activeTopic =
    getMetric(data, 'Active_Topic', '') ||
    data.queueNew[0]?.Topic ||
    data.queueReview[0]?.Topic ||
    'Daily French';
  const mastered = getMetric(data, 'Words_Mastered', String(data.queueReview.length));

  const totalQueue = data.queueNew.length + data.queueReview.length;
  const reviewShare =
    totalQueue > 0 ? Math.round((data.queueReview.length / totalQueue) * 100) : 0;

  return (
    <div className="flex flex-col gap-5 pb-nav-safe">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              French Arcade
            </h1>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                dataSource === 'live'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : dataSource === 'offline-cache'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {dataSource === 'live' ? 'Live' : dataSource === 'offline-cache' ? 'Cached' : 'Demo'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            v{otaStatus.currentVersion} • {data.queueNew.length} new • {data.queueReview.length}{' '}
            review
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void hapticTap();
            onRefreshAndCheckOta();
          }}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-2xl bg-slate-100 dark:bg-amoled-surface border border-slate-200 dark:border-amoled-border text-xs font-semibold text-slate-700 dark:text-slate-200 active:scale-95 transition-transform disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Sync / OTA
        </button>
      </div>

      {/* Dashboard Stats Grid */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-3.5">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold">Level</span>
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {level}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-3.5">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold">Streak</span>
            <Flame className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {streak}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-3.5">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-semibold">Mastered</span>
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {mastered}
          </p>
        </div>
      </div>

      {/* Active Topic Progress */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Topic
            </p>
            <p className="text-base font-bold text-slate-900 dark:text-white">{activeTopic}</p>
          </div>
          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            {totalQueue} in queue
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-amoled-elevated overflow-hidden flex">
          <div
            className="h-full bg-indigo-500 transition-all duration-300"
            style={{ width: `${100 - reviewShare}%` }}
            title="New items"
          />
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${reviewShare}%` }}
            title="Review items"
          />
        </div>
        <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
          <span>{data.queueNew.length} New (Box 0)</span>
          <span>{data.queueReview.length} Due Review</span>
        </div>
      </div>

      {/* Featured Daily OTA Game Card */}
      <motion.button
        whileTap={{ scale: 0.985 }}
        type="button"
        onClick={() => {
          void hapticTap();
          onLaunchDaily();
        }}
        className="w-full text-left rounded-3xl p-5 bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-xl shadow-indigo-600/20 relative overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              Daily OTA Mini-Game
            </span>
            <h2 className="text-xl font-black tracking-tight mt-2.5">
              {data.dailyGameName ? data.dailyGameName.replace(/\.html$/i, '') : "Today's Challenge"}
            </h2>
            <p className="text-xs text-indigo-100/90 mt-1">
              {data.dailyGameHtml
                ? 'Live AI-generated game loaded & ready to play'
                : 'No daily HTML file found in Daily_Games/ yet'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <ArrowRight className="w-5 h-5" />
          </div>
        </div>
      </motion.button>

      {/* 5 Permanent Games Quick-Launch */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 mb-2.5">
          Permanent Arcade
        </h3>
        <div className="flex flex-col gap-2.5">
          {PERMANENT_GAMES.map(({ id, title, subtitle, accent, icon: Icon }) => (
            <motion.button
              key={id}
              whileTap={{ scale: 0.985 }}
              type="button"
              onClick={() => {
                void hapticTap();
                onLaunchGame(id);
              }}
              className="w-full min-h-[68px] px-4 py-3 rounded-2xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border flex items-center gap-3.5 text-left active:bg-slate-100 dark:active:bg-amoled-elevated transition-colors"
            >
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-900 dark:text-white">{title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};
