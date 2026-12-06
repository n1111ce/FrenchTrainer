import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { AppSettings, QueuedSubmission } from '../types';

const SETTINGS_KEY = 'french_arcade_settings_v1';
const OFFLINE_QUEUE_KEY = 'french_arcade_offline_queue_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined)?.trim() || '',
  apiKey: (import.meta.env.VITE_API_KEY as string | undefined)?.trim() || '',
  audioEnabled: true,
  hapticsEnabled: true,
  theme: 'dark',
  accentTolerant: true,
};

async function getItem(key: string): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    const { value } = await Preferences.get({ key });
    return value;
  }
  return localStorage.getItem(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key, value });
    return;
  }
  localStorage.setItem(key, value);
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadOfflineQueue(): Promise<QueuedSubmission[]> {
  try {
    const raw = await getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedSubmission[]) : [];
  } catch {
    return [];
  }
}

export async function saveOfflineQueue(queue: QueuedSubmission[]): Promise<void> {
  await setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}
