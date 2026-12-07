import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { MOCK_API_RESPONSE } from '../data/mockData';
import type { ApiResponse, GameResultPayload, QueuedSubmission } from '../types';
import { cacheSprites, getCachedSprites } from './spriteCache';
import { loadOfflineQueue, saveOfflineQueue } from './storage';

const LAST_DATA_KEY = 'french_arcade_last_payload_v1';

function buildEndpointUrl(baseUrl: string, apiKey: string, bustCache = false): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) return '';
  const params: string[] = [];
  if (apiKey.trim()) {
    params.push(`key=${encodeURIComponent(apiKey.trim())}`);
  }
  if (bustCache) {
    params.push(`_t=${Date.now()}`);
  }
  if (params.length === 0) return trimmed;
  const separator = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${separator}${params.join('&')}`;
}

function parseJsonBody(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object') {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('<')) {
      throw new Error(
        'Apps Script returned HTML instead of JSON. Ensure Code.gs is updated and deployed with Who has access: Anyone.'
      );
    }
    return JSON.parse(trimmed) as Record<string, unknown>;
  }
  throw new Error('Empty response from Apps Script');
}

async function nativeAwareGetJson(url: string): Promise<Record<string, unknown>> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url,
      connectTimeout: 20000,
      readTimeout: 25000,
    });
    if (res.status < 200 || res.status >= 400) {
      throw new Error(`HTTP ${res.status} from Apps Script`);
    }
    return parseJsonBody(res.data);
  }

  // Plain GET without extra headers so Google Apps Script never sees a CORS preflight
  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from Apps Script`);
  }
  const text = await response.text();
  return parseJsonBody(text);
}

export interface FetchDataResult {
  data: ApiResponse;
  source: 'live' | 'demo' | 'offline-cache';
  error?: string;
}

export async function fetchAppData(apiUrl: string, apiKey = ''): Promise<FetchDataResult> {
  const cachedSprites = await getCachedSprites();

  if (!apiUrl.trim()) {
    await cacheSprites(MOCK_API_RESPONSE.sprites);
    return {
      data: {
        ...MOCK_API_RESPONSE,
        sprites: { ...cachedSprites, ...MOCK_API_RESPONSE.sprites },
      },
      source: 'demo',
    };
  }

  try {
    const endpoint = buildEndpointUrl(apiUrl, apiKey, true);
    const json = (await nativeAwareGetJson(endpoint)) as Partial<ApiResponse> & {
      error?: string;
    };

    if (json.error) {
      throw new Error(json.error);
    }

    const incomingSprites = json.sprites ?? {};
    if (Object.keys(incomingSprites).length > 0) {
      await cacheSprites(incomingSprites);
    }

    const merged: ApiResponse = {
      dashboard: Array.isArray(json.dashboard) ? json.dashboard : [],
      queueNew: Array.isArray(json.queueNew) ? json.queueNew : [],
      queueReview: Array.isArray(json.queueReview) ? json.queueReview : [],
      srsConfig: Array.isArray(json.srsConfig) ? json.srsConfig : [],
      sprites: { ...cachedSprites, ...incomingSprites },
      dailyGameName: json.dailyGameName ?? '',
      dailyGameHtml: json.dailyGameHtml ?? '',
    };

    try {
      const { sprites: _omit, ...withoutSprites } = merged;
      localStorage.setItem(LAST_DATA_KEY, JSON.stringify(withoutSprites));
    } catch {
      // ignore quota errors
    }

    return { data: merged, source: 'live' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';

    try {
      const raw = localStorage.getItem(LAST_DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Omit<ApiResponse, 'sprites'>;
        return {
          data: { ...parsed, sprites: cachedSprites },
          source: 'offline-cache',
          error: message,
        };
      }
    } catch {
      // ignore
    }

    return {
      data: {
        ...MOCK_API_RESPONSE,
        sprites: { ...cachedSprites, ...MOCK_API_RESPONSE.sprites },
      },
      source: 'demo',
      error: message,
    };
  }
}

async function postPayloadDirect(
  apiUrl: string,
  apiKey: string,
  payload: GameResultPayload
): Promise<void> {
  const endpoint = buildEndpointUrl(apiUrl, apiKey, false);

  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.post({
      url: endpoint,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      data: JSON.stringify(payload),
      connectTimeout: 20000,
      readTimeout: 25000,
    });
    if (res.status < 200 || res.status >= 400) {
      throw new Error(`HTTP ${res.status} while syncing results`);
    }
    return;
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} while syncing results`);
  }
}

export async function submitGameResult(
  apiUrl: string,
  apiKey: string,
  payload: GameResultPayload
): Promise<{ status: 'synced' | 'queued' | 'demo'; pendingCount: number }> {
  if (!apiUrl.trim()) {
    return { status: 'demo', pendingCount: 0 };
  }

  try {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error('Offline');
    }
    await postPayloadDirect(apiUrl, apiKey, payload);
    const queue = await loadOfflineQueue();
    return { status: 'synced', pendingCount: queue.length };
  } catch {
    const queue = await loadOfflineQueue();
    const entry: QueuedSubmission = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      payload,
    };
    const nextQueue = [...queue, entry];
    await saveOfflineQueue(nextQueue);
    return { status: 'queued', pendingCount: nextQueue.length };
  }
}

export async function flushOfflineQueue(
  apiUrl: string,
  apiKey: string
): Promise<{ syncedCount: number; remainingCount: number }> {
  if (!apiUrl.trim()) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  const queue = await loadOfflineQueue();
  if (queue.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { syncedCount: 0, remainingCount: queue.length };
  }

  const remaining: QueuedSubmission[] = [];
  let syncedCount = 0;

  for (const item of queue) {
    try {
      await postPayloadDirect(apiUrl, apiKey, item.payload);
      syncedCount += 1;
    } catch {
      remaining.push(item);
    }
  }

  await saveOfflineQueue(remaining);
  return { syncedCount, remainingCount: remaining.length };
}
