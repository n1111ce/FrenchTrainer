import React, { useEffect, useState } from 'react';
import {
  CloudUpload,
  DownloadCloud,
  KeyRound,
  Link2,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  Vibrate,
  Volume2,
} from 'lucide-react';
import type { AppSettings, OtaStatus } from '../types';
import { clearSpriteCache, getSpriteCacheStats } from '../services/spriteCache';
import { hapticTap } from '../services/haptics';

interface SettingsPageProps {
  settings: AppSettings;
  dataSource: 'live' | 'demo' | 'offline-cache';
  otaStatus: OtaStatus;
  pendingSyncCount: number;
  onUpdateSettings: (next: AppSettings) => void;
  onTestAndSyncApi: (url: string, key: string) => void;
  onCheckOta: () => void;
  onFlushOfflineQueue: () => void;
  onShowToast: (text: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  dataSource,
  otaStatus,
  pendingSyncCount,
  onUpdateSettings,
  onTestAndSyncApi,
  onCheckOta,
  onFlushOfflineQueue,
  onShowToast,
}) => {
  const [urlDraft, setUrlDraft] = useState(settings.apiUrl);
  const [keyDraft, setKeyDraft] = useState(settings.apiKey);
  const [cacheStats, setCacheStats] = useState({ count: 0, approxKB: 0 });

  useEffect(() => {
    setUrlDraft(settings.apiUrl);
    setKeyDraft(settings.apiKey);
  }, [settings.apiUrl, settings.apiKey]);

  const refreshCacheStats = () => {
    void getSpriteCacheStats().then(setCacheStats);
  };

  useEffect(() => {
    refreshCacheStats();
  }, []);

  const handleSaveApi = (e: React.FormEvent) => {
    e.preventDefault();
    void hapticTap();
    const cleanedUrl = urlDraft.trim();
    const cleanedKey = keyDraft.trim();
    onUpdateSettings({
      ...settings,
      apiUrl: cleanedUrl,
      apiKey: cleanedKey,
    });
    onTestAndSyncApi(cleanedUrl, cleanedKey);
  };

  const handleClearSprites = async () => {
    void hapticTap();
    const removed = await clearSpriteCache();
    refreshCacheStats();
    onShowToast(`Cleared ${removed} cached sprite sheet(s).`, 'info');
  };

  const toggleSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    void hapticTap();
    onUpdateSettings({ ...settings, [key]: value });
  };

  return (
    <div className="flex flex-col gap-5 pb-nav-safe">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          Settings & Sync
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Google Apps Script backend, device preferences, and OTA shell status
        </p>
      </div>

      {/* Backend API Card */}
      <form
        onSubmit={handleSaveApi}
        className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-4 flex flex-col gap-3.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-indigo-500" />
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">
              Apps Script JSON Endpoint
            </h2>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
              dataSource === 'live'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            {dataSource === 'live' ? 'Connected' : 'Demo Mode'}
          </span>
        </div>

        <input
          type="url"
          value={urlDraft}
          onChange={(e) => setUrlDraft(e.target.value)}
          placeholder="https://script.google.com/macros/s/.../exec"
          className="w-full min-h-[50px] px-3.5 rounded-2xl bg-white dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <div className="relative">
          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="password"
            value={keyDraft}
            onChange={(e) => setKeyDraft(e.target.value)}
            placeholder="Optional ?key= secret token"
            className="w-full min-h-[50px] pl-10 pr-3.5 rounded-2xl bg-white dark:bg-amoled-elevated border border-slate-200 dark:border-amoled-border text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[52px] rounded-2xl bg-indigo-600 text-white font-semibold text-sm active:scale-[0.98] transition-transform"
        >
          Save & Sync Now
        </button>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Leave URL blank to use built-in Demo/Offline Mode with sample café & routine sprites.
        </p>
      </form>

      {/* Preferences Card */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border divide-y divide-slate-200/70 dark:divide-amoled-border overflow-hidden">
        {/* Theme */}
        <button
          type="button"
          onClick={() => toggleSetting('theme', settings.theme === 'dark' ? 'light' : 'dark')}
          className="w-full min-h-[60px] px-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            {settings.theme === 'dark' ? (
              <Moon className="w-4 h-4 text-indigo-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            <div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white">Display Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings.theme === 'dark' ? 'AMOLED True Black' : 'Crisp Light Mode'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-200/70 dark:bg-amoled-elevated text-slate-700 dark:text-slate-200">
            {settings.theme === 'dark' ? 'Dark' : 'Light'}
          </span>
        </button>

        {/* Audio */}
        <button
          type="button"
          onClick={() => toggleSetting('audioEnabled', !settings.audioEnabled)}
          className="w-full min-h-[60px] px-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-emerald-500" />
            <div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white">
                French Audio (fr-FR)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auto-pronounce words & sentences
              </p>
            </div>
          </div>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
              settings.audioEnabled ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>

        {/* Haptics */}
        <button
          type="button"
          onClick={() => toggleSetting('hapticsEnabled', !settings.hapticsEnabled)}
          className="w-full min-h-[60px] px-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Vibrate className="w-4 h-4 text-violet-500" />
            <div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white">
                Tactile Haptics
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Subtle feedback on taps & answers
              </p>
            </div>
          </div>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
              settings.hapticsEnabled ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>

        {/* Accent-tolerant typing */}
        <button
          type="button"
          onClick={() => toggleSetting('accentTolerant', !settings.accentTolerant)}
          className="w-full min-h-[60px] px-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <span className="w-4 h-4 flex items-center justify-center font-bold text-amber-500 text-sm">
              é
            </span>
            <div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white">
                Accent-Tolerant Typing
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Accept &quot;cafe&quot; for &quot;café&quot; in Recall &amp; Cloze
              </p>
            </div>
          </div>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
              settings.accentTolerant ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>
      </div>

      {/* Offline Sync Queue + Sprite Cache */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CloudUpload className="w-4 h-4 text-amber-500" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">
                Offline Sync Queue
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {pendingSyncCount === 0
                  ? 'All sessions synced'
                  : `${pendingSyncCount} session(s) waiting to sync`}
              </p>
            </div>
          </div>
          {pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={() => {
                void hapticTap();
                onFlushOfflineQueue();
              }}
              className="px-3.5 min-h-[40px] rounded-xl bg-amber-500 text-black font-bold text-xs"
            >
              Sync Now
            </button>
          )}
        </div>

        <div className="h-px bg-slate-200/70 dark:bg-amoled-border" />

        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-sm text-slate-900 dark:text-white">
              IndexedDB Sprite Cache
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {cacheStats.count} sheet(s) cached (~{cacheStats.approxKB} KB)
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleClearSprites()}
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 font-semibold text-xs active:scale-95 transition-transform"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* OTA Bundle Status */}
      <div className="rounded-3xl bg-slate-50 dark:bg-amoled-surface border border-slate-200/80 dark:border-amoled-border p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DownloadCloud className="w-4 h-4 text-indigo-500" />
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">
              App Shell OTA (GitHub Releases)
            </h2>
          </div>
          <span className="text-xs font-mono font-bold text-indigo-500">
            v{otaStatus.currentVersion}
          </span>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <p>
            Latest release:{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {otaStatus.latestVersion ? `v${otaStatus.latestVersion}` : 'Not checked yet'}
            </span>
          </p>
          {otaStatus.message && <p>{otaStatus.message}</p>}
          {otaStatus.lastChecked && <p className="opacity-70">Checked at {otaStatus.lastChecked}</p>}
        </div>

        <button
          type="button"
          disabled={otaStatus.state === 'checking' || otaStatus.state === 'downloading'}
          onClick={() => {
            void hapticTap();
            onCheckOta();
          }}
          className="w-full min-h-[48px] rounded-2xl bg-slate-200/70 dark:bg-amoled-elevated border border-slate-300/60 dark:border-amoled-border text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              otaStatus.state === 'checking' || otaStatus.state === 'downloading'
                ? 'animate-spin'
                : ''
            }`}
          />
          Check for OTA Update
        </button>
      </div>
    </div>
  );
};
