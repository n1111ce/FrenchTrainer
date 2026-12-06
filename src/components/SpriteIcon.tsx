import React from 'react';
import { ImageOff } from 'lucide-react';
import type { VocabItem } from '../types';

interface SpriteIconProps {
  item: Pick<VocabItem, 'Sprite_Sheet' | 'Sprite_Coords' | 'French' | 'English'>;
  sprites: Record<string, string>;
  size?: number;
  className?: string;
}

interface ParsedCoords {
  rows: number;
  cols: number;
  row: number;
  col: number;
}

function parseSpriteCoords(coords: string): ParsedCoords | null {
  if (!coords) return null;
  const match = coords.trim().match(/^(\d+)x(\d+):(\d+),(\d+)$/i);
  if (!match) return null;
  const rows = Math.max(1, parseInt(match[1], 10));
  const cols = Math.max(1, parseInt(match[2], 10));
  const row = Math.min(rows, Math.max(1, parseInt(match[3], 10)));
  const col = Math.min(cols, Math.max(1, parseInt(match[4], 10)));
  return { rows, cols, row, col };
}

export const SpriteIcon: React.FC<SpriteIconProps> = ({
  item,
  sprites,
  size = 84,
  className = '',
}) => {
  const sheetUrl = item.Sprite_Sheet ? sprites[item.Sprite_Sheet] : undefined;
  const parsed = parseSpriteCoords(item.Sprite_Coords);

  const padding = Math.max(4, Math.round(size * 0.07));
  const innerSize = size - padding * 2;
  const radius = Math.max(12, Math.round(size * 0.22));

  if (!sheetUrl || !parsed) {
    return (
      <div
        style={{ width: size, height: size, borderRadius: radius }}
        className={`flex flex-col items-center justify-center bg-white text-slate-400 shadow-sprite-card ring-1 ring-black/5 shrink-0 select-none ${className}`}
        aria-label={item.English || item.French}
      >
        <ImageOff className="w-6 h-6 opacity-60" />
      </div>
    );
  }

  const { rows, cols, row: r, col: c } = parsed;
  const bgSize = `${cols * 100}% ${rows * 100}%`;
  const xPercent = cols > 1 ? ((c - 1) / (cols - 1)) * 100 : 0;
  const yPercent = rows > 1 ? ((r - 1) / (rows - 1)) * 100 : 0;
  const bgPosition = `${xPercent}% ${yPercent}%`;

  return (
    <div
      style={{ width: size, height: size, borderRadius: radius, padding }}
      className={`bg-white shadow-sprite-card ring-1 ring-black/5 dark:ring-white/10 flex items-center justify-center shrink-0 overflow-hidden select-none ${className}`}
      role="img"
      aria-label={item.English || item.French}
    >
      <div
        style={{
          width: innerSize,
          height: innerSize,
          borderRadius: Math.max(8, radius - 4),
          backgroundImage: `url("${sheetUrl}")`,
          backgroundSize: bgSize,
          backgroundPosition: bgPosition,
          backgroundRepeat: 'no-repeat',
        }}
      />
    </div>
  );
};
