import { del, get, keys, set } from 'idb-keyval';

const SPRITE_PREFIX = 'sprite:';

export async function getCachedSprites(): Promise<Record<string, string>> {
  try {
    const allKeys = await keys();
    const spriteKeys = allKeys.filter(
      (k): k is string => typeof k === 'string' && k.startsWith(SPRITE_PREFIX)
    );
    const result: Record<string, string> = {};
    await Promise.all(
      spriteKeys.map(async (key) => {
        const value = await get<string>(key);
        if (value) {
          result[key.slice(SPRITE_PREFIX.length)] = value;
        }
      })
    );
    return result;
  } catch {
    return {};
  }
}

export async function cacheSprites(sprites: Record<string, string>): Promise<void> {
  try {
    await Promise.all(
      Object.entries(sprites).map(([filename, dataUrl]) => {
        if (!filename || !dataUrl) return Promise.resolve();
        return set(`${SPRITE_PREFIX}${filename}`, dataUrl);
      })
    );
  } catch {
    // IndexedDB unavailable in restricted webview contexts; fail silently
  }
}

export async function clearSpriteCache(): Promise<number> {
  try {
    const allKeys = await keys();
    const spriteKeys = allKeys.filter(
      (k): k is string => typeof k === 'string' && k.startsWith(SPRITE_PREFIX)
    );
    await Promise.all(spriteKeys.map((k) => del(k)));
    return spriteKeys.length;
  } catch {
    return 0;
  }
}

export async function getSpriteCacheStats(): Promise<{ count: number; approxKB: number }> {
  try {
    const cached = await getCachedSprites();
    const entries = Object.values(cached);
    const totalChars = entries.reduce((sum, s) => sum + s.length, 0);
    return {
      count: entries.length,
      approxKB: Math.round(totalChars / 1024),
    };
  } catch {
    return { count: 0, approxKB: 0 };
  }
}
