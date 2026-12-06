import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import type { ApiResponse, GameResultPayload } from '../types';
import { hapticCelebration, hapticTap } from '../services/haptics';

interface DailyGamePageProps {
  data: ApiResponse;
  onGameComplete: (payload: GameResultPayload) => Promise<'synced' | 'queued' | 'demo'>;
}

interface DailyCompleteSummary {
  gameName: string;
  accuracy: number;
  completedCount: number;
  struggledCount: number;
  syncStatus: 'synced' | 'queued' | 'demo';
}

export const DailyGamePage: React.FC<DailyGamePageProps> = ({ data, onGameComplete }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [summary, setSummary] = useState<DailyCompleteSummary | null>(null);

  const sendInitData = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: 'INIT_DATA',
        queueNew: data.queueNew,
        queueReview: data.queueReview,
        sprites: data.sprites,
      },
      '*'
    );
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only trust messages originating from our sandboxed iframe
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const msg = event.data;
      if (!msg || typeof msg !== 'object' || msg.type !== 'GAME_COMPLETE') {
        return;
      }

      const completedIds: string[] = Array.isArray(msg.completedIds) ? msg.completedIds : [];
      const struggledIds: string[] = Array.isArray(msg.struggledIds) ? msg.struggledIds : [];
      const newIds = new Set(data.queueNew.map((i) => i.ID));

      const payload: GameResultPayload = {
        gameName: typeof msg.gameName === 'string' && msg.gameName ? msg.gameName : data.dailyGameName || 'Daily OTA Game',
        accuracy: typeof msg.accuracy === 'number' ? Math.round(msg.accuracy) : 100,
        struggledIds,
        completedIds,
        newCount: completedIds.filter((id) => newIds.has(id)).length,
      };

      void hapticCelebration();
      void onGameComplete(payload).then((syncStatus) => {
        setSummary({
          gameName: payload.gameName,
          accuracy: payload.accuracy,
          completedCount: completedIds.length,
          struggledCount: struggledIds.length,
          syncStatus,
        });
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [data.queueNew, data.dailyGameName, onGameComplete]);

  if (!data.dailyGameHtml) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-20 px-6 gap-3">
        <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
          <Sparkles className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          No Daily Game Loaded
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
          Add an HTML mini-game into your Drive <code className="text-indigo-500">Daily_Games/</code>{' '}
          folder and tap Sync on Home.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-104px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]">
      {/* Slim Header Bar */}
      <div className="flex items-center justify-between gap-2 pb-2.5 shrink-0">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-500">
            Daily OTA Game
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {data.dailyGameName || 'Today’s Mini-Game'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void hapticTap();
            setSummary(null);
            setReloadNonce((n) => n + 1);
          }}
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-slate-100 dark:bg-amoled-surface border border-slate-200 dark:border-amoled-border text-xs font-semibold text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restart
        </button>
      </div>

      {/* Sync Confirmation Banner when GAME_COMPLETE fires */}
      {summary && (
        <div className="mb-2.5 px-3.5 py-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 truncate">
              {summary.accuracy}% • {summary.completedCount} logged (
              {summary.syncStatus === 'synced'
                ? 'Synced'
                : summary.syncStatus === 'queued'
                  ? 'Queued offline'
                  : 'Demo'}
              )
            </p>
          </div>
        </div>
      )}

      {/* Full-Height Sandboxed Iframe */}
      <div className="flex-1 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-amoled-border bg-[#090a0f]">
        <iframe
          key={`${data.dailyGameName}-${reloadNonce}`}
          ref={iframeRef}
          title={data.dailyGameName || 'Daily French Mini-Game'}
          sandbox="allow-scripts"
          srcDoc={data.dailyGameHtml}
          onLoad={sendInitData}
          className="w-full h-full border-0 block"
        />
      </div>
    </div>
  );
};
