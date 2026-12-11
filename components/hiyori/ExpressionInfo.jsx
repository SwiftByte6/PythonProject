'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export function SpeechBubble({ expression }) {
  if (!expression) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={expression.id}
        initial={{ opacity: 0, y: 8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.96 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="relative max-w-xs sm:max-w-sm rounded-2xl bg-white/90 backdrop-blur-md border border-pink-200/80 px-4 py-2.5 shadow-[0_8px_24px_rgba(236,72,153,0.10)] text-center"
      >
        <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
          &ldquo;{expression.speech}&rdquo;
        </p>
        <div
          className="hidden sm:block absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white/90 border-r border-b border-pink-200/80"
          aria-hidden="true"
        />
      </motion.div>
    </AnimatePresence>
  );
}

export default function ExpressionInfo({
  expression,
  currentIndex,
  totalCount,
  isPlaying,
  progress,
}) {
  if (!expression) return null;

  return (
    <div className="w-full max-w-xl mx-auto text-center space-y-2">
      <AnimatePresence mode="wait">
        <motion.div
          key={expression.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24 }}
          className="space-y-1"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-white/85 border border-pink-200/80 px-3.5 py-1 shadow-xs">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: expression.accent }}
            />
            <span className="text-sm sm:text-base font-bold text-slate-800">
              {expression.name}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-pink-600 bg-pink-50 px-2 py-0.5 rounded-full">
              {expression.badge}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {currentIndex + 1}/{totalCount}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 px-4">
            {expression.description}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Smooth 2-second auto-demo progress bar */}
      <div className="max-w-xs mx-auto h-1.5 rounded-full bg-white/80 border border-pink-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-[width] duration-75"
          style={{
            width: `${isPlaying ? Math.round(progress * 100) : 100}%`,
            backgroundColor: expression.accent,
            opacity: isPlaying ? 0.9 : 0.35,
          }}
        />
      </div>
    </div>
  );
}
