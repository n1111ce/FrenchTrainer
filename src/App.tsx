import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { MOCK_API_RESPONSE } from './data/mockData';
import type {
  ApiResponse,
  AppSettings,
  GameResultPayload,
  OtaStatus,
  PermanentGameId,
  TabId,
} from './types';
import {
  DEFAULT_SETTINGS,
  loadOfflineQueue,
  loadSettings,
  saveSettings,
} from './services/storage';
import { fetchAppData, flushOfflineQueue, submitGameResult } from './services/api';
import { setHapticsEnabled } from './services/haptics';
import { setAudioEnabled } from './services/speech';
import {
  APP_BUNDLE_VERSION,
  checkAndApplyOtaUpdate,
  notifyOtaAppReady,
} from './services/ota';
import { BottomNav } from './components/BottomNav';
import { Toast, type ToastMessage } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { DailyGamePage } from './pages/DailyGamePage';
import { ArcadePage } from './pages/ArcadePage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [data, setData] = useState<ApiResponse>(MOCK_API_RESPONSE);
  const [dataSource, setDataSource] = useState<'live' | 'demo' | 'offline-cache'>('demo');
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeArcadeGame, setActiveArcadeGame] = useState<PermanentGameId | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [otaStatus, setOtaStatus] = useState<OtaStatus>({
    currentVersion: APP_BUNDLE_VERSION,
    latestVersion: null,
    state: 'idle',
  });

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}`;
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 2800);
    },
    []
  );

  // Sync theme class + native Android status bar appearance
  useEffect(() => {
    const isDark = settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#000000' : '#ffffff');
    }

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
      void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
      void StatusBar.setBackgroundColor({ color: '#00000000' }).catch(() => {});
    }
  }, [settings.theme]);

  useEffect(() => {
    setAudioEnabled(settings.audioEnabled);
    setHapticsEnabled(settings.hapticsEnabled);
  }, [settings.audioEnabled, settings.hapticsEnabled]);

  const syncData = useCallback(
    async (apiUrl: string, apiKey: string, silent = false) => {
      setRefreshing(true);
      const res = await fetchAppData(apiUrl, apiKey);
      setData(res.data);
      setDataSource(res.source);
      setRefreshing(false);

      if (!silent) {
        if (res.source === 'live') {
          showToast('Synced latest vocabulary & daily game.', 'success');
        } else if (res.source === 'offline-cache') {
          showToast(`Offline mode: ${res.error || 'using cached data'}`, 'warning');
        } else if (res.error) {
          showToast(`API unreachable (${res.error}) — Demo Mode active.`, 'warning');
        } else {
          showToast('Demo Mode active. Add your Apps Script URL in Settings.', 'info');
        }
      }
    },
    [showToast]
  );

  const runOtaCheck = useCallback(
    async (silent = false) => {
      const status = await checkAndApplyOtaUpdate(setOtaStatus);
      if (!silent) {
        if (status.state === 'ready') {
          showToast(`Updated to v${status.latestVersion}!`, 'success');
        } else if (status.state === 'up-to-date') {
          showToast(`App shell v${status.currentVersion} is up to date.`, 'success');
        } else if (status.state === 'web-only' && status.message) {
          showToast(status.message, 'info');
        } else if (status.state === 'error' && status.message) {
          showToast(status.message, 'warning');
        }
      }
    },
    [showToast]
  );

  const handleFlushQueue = useCallback(
    async (apiUrl: string, apiKey: string, silent = false) => {
      const { syncedCount, remainingCount } = await flushOfflineQueue(apiUrl, apiKey);
      setPendingSyncCount(remainingCount);
      if (syncedCount > 0 && !silent) {
        showToast(`Synced ${syncedCount} queued offline session(s)!`, 'success');
      }
    },
    [showToast]
  );

  // Initial bootstrap: mark OTA bundle healthy, load settings, fetch data, check OTA, flush offline queue
  useEffect(() => {
    void notifyOtaAppReady();

    void (async () => {
      const loaded = await loadSettings();
      setSettings(loaded);

      const queue = await loadOfflineQueue();
      setPendingSyncCount(queue.length);

      await syncData(loaded.apiUrl, loaded.apiKey, true);
      if (loaded.apiUrl && queue.length > 0) {
        await handleFlushQueue(loaded.apiUrl, loaded.apiKey, false);
      }

      // Silent background OTA check on launch
      await runOtaCheck(true);
    })();
  }, [syncData, handleFlushQueue, runOtaCheck]);

  // Auto-sync offline queue whenever connectivity returns
  useEffect(() => {
    const onOnline = () => {
      if (settings.apiUrl) {
        void handleFlushQueue(settings.apiUrl, settings.apiKey, false);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [settings.apiUrl, settings.apiKey, handleFlushQueue]);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    void saveSettings(next);
  };

  const handleSubmitGameResult = useCallback(
    async (payload: GameResultPayload): Promise<'synced' | 'queued' | 'demo'> => {
      const res = await submitGameResult(settings.apiUrl, settings.apiKey, payload);
      setPendingSyncCount(res.pendingCount);
      if (res.status === 'synced') {
        showToast('Sheet updated automatically.', 'success');
        // Silently refresh Dashboard & queues in the background
        void syncData(settings.apiUrl, settings.apiKey, true);
      } else if (res.status === 'queued') {
        showToast('Offline — result saved & will sync automatically.', 'warning');
      }
      return res.status;
    },
    [settings.apiUrl, settings.apiKey, showToast, syncData]
  );

  return (
    <div className="min-h-dvh bg-white dark:bg-black text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Toast toast={toast} />

      <main className="max-w-lg mx-auto px-4 pt-safe">
        {activeTab === 'home' && (
          <HomePage
            data={data}
            dataSource={dataSource}
            otaStatus={otaStatus}
            refreshing={refreshing}
            onRefreshAndCheckOta={() => {
              void syncData(settings.apiUrl, settings.apiKey, false);
              void runOtaCheck(false);
            }}
            onLaunchDaily={() => setActiveTab('daily')}
            onLaunchGame={(gameId) => {
              setActiveArcadeGame(gameId);
              setActiveTab('arcade');
            }}
          />
        )}

        {activeTab === 'daily' && (
          <DailyGamePage data={data} onGameComplete={handleSubmitGameResult} />
        )}

        {activeTab === 'arcade' && (
          <ArcadePage
            data={data}
            activeGame={activeArcadeGame}
            accentTolerant={settings.accentTolerant}
            onSelectGame={setActiveArcadeGame}
            onSubmitResult={handleSubmitGameResult}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            dataSource={dataSource}
            otaStatus={otaStatus}
            pendingSyncCount={pendingSyncCount}
            onUpdateSettings={handleUpdateSettings}
            onTestAndSyncApi={(url, key) => {
              void syncData(url, key, false);
              if (url) {
                void handleFlushQueue(url, key, false);
              }
            }}
            onCheckOta={() => void runOtaCheck(false)}
            onFlushOfflineQueue={() =>
              void handleFlushQueue(settings.apiUrl, settings.apiKey, false)
            }
            onShowToast={showToast}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelect={(tab) => {
          if (tab !== 'arcade') {
            setActiveArcadeGame(null);
          }
          setActiveTab(tab);
        }}
        hasDailyGame={Boolean(data.dailyGameHtml)}
        pendingSyncCount={pendingSyncCount}
      />
    </div>
  );
};

export default App;
