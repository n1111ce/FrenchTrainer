import { MOCK_API_RESPONSE } from '../data/mockData';
import type { ApiResponse, GameResultPayload, QueuedSubmission } from '../types';
import { cacheSprites, getCachedSprites } from './spriteCache';
import { loadOfflineQueue, saveOfflineQueue } from './storage';

const LAST_DATA_KEY = 'french_arcade_last_payload_v1';

function buildEndpointUrl(baseUrl: string, apiKey: string): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) return '';
  if (!apiKey.trim()) return trimmed;
  const separator = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${separator}key=${encodeURIComponent(apiKey.trim())}`;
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
    const endpoint = buildEndpointUrl(apiUrl, apiKey);
    const response = await fetch(endpoint, {
      method: 'GET',
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from Apps Script`);
    }

    const json = (await response.json()) as Partial<ApiResponse> & { error?: string };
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
      // Cache non-sprite payload in localStorage for instant offline fallback
      const { sprites: _omit, ...withoutSprites } = merged;
      localStorage.setItem(LAST_DATA_KEY, JSON.stringify(withoutSprites));
    } catch {
      // ignore quota errors
    }

    return { data: merged, source: 'live' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';

    // Try last live snapshot before falling back to demo data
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
  const endpoint = buildEndpointUrl(apiUrl, apiKey);
  const res = await fetch(endpoint, {
    method: 'POST',
    // text/plain avoids CORS preflight OPTIONS requests on Google Apps Script
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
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
