import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'warning';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  return (
    <div className="fixed top-0 inset-x-0 z-50 pointer-events-none flex justify-center pt-safe px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 12, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-xl border backdrop-blur-md ${
              toast.tone === 'success'
                ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/40'
                : toast.tone === 'warning'
                  ? 'bg-amber-950/90 text-amber-200 border-amber-500/40'
                  : 'bg-slate-900/90 text-slate-100 border-slate-700/70'
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
