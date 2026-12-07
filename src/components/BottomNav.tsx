import React from 'react';
import { motion } from 'framer-motion';
import { Gamepad2, Home, Settings, Sparkles } from 'lucide-react';
import type { TabId } from '../types';
import { hapticTap } from '../services/haptics';

interface BottomNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  hasDailyGame: boolean;
  pendingSyncCount: number;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Today', icon: Home },
  { id: 'daily', label: 'Daily OTA', icon: Sparkles },
  { id: 'arcade', label: 'Arcade', icon: Gamepad2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelect,
  hasDailyGame,
  pendingSyncCount,
}) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#090A0E]/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-amoled-border pb-safe"
    >
      <div className="max-w-lg mx-auto grid grid-cols-4 px-2 py-1.5 gap-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (!isActive) {
                  void hapticTap();
                  onSelect(id);
                }
              }}
              className={`relative flex flex-col items-center justify-center min-h-[56px] rounded-2xl transition-colors ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400 active:scale-95'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-pill"
                  transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                  className="absolute inset-x-2 inset-y-1 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/15"
                />
              )}
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[2]'}`} />
                {id === 'daily' && hasDailyGame && (
                  <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#090A0E]" />
                )}
                {id === 'settings' && pendingSyncCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-[10px] font-bold text-black flex items-center justify-center">
                    {pendingSyncCount}
                  </span>
                )}
              </div>
              <span className="relative text-[11px] font-semibold mt-1 tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
