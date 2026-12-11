'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { FiSmile, FiX } from 'react-icons/fi';
import { HIYORI_EXPRESSIONS } from '@/lib/live2d/hiyoriExpressions';

const EMOTE_ICONS = {
  neutral: '🙂',
  happy: '😊',
  very_happy: '🤩',
  shy: '☺️',
  embarrassed: '😳',
  surprised: '😲',
  curious: '🧐',
  worried: '😟',
  sad: '🥺',
  angry: '😠',
  annoyed: '😒',
  sleepy: '😴',
};

export default function KiaEmotePicker({
  activeEmotionLabel,
  onSelectEmote,
  onClose,
  compact = false,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.98 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => e.stopPropagation()}
      className={
        compact
          ? 'border-b-2 border-black bg-[#fdfbf4] px-3 py-2.5 shrink-0'
          : 'rounded-2xl border-2 border-black bg-white/95 backdrop-blur-sm p-2.5 shadow-[4px_4px_0px_#000]'
      }
      role="region"
      aria-label="Kia Emote Picker"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <FiSmile className="w-3.5 h-3.5 text-pink-600" />
          <span className="text-[11px] font-black uppercase tracking-wider text-black">
            Kia Emotes
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close emotes"
          className="p-0.5 rounded-md border border-black/30 bg-white hover:bg-gray-100 text-black"
        >
          <FiX className="w-3.5 h-3.5" />
        </button>
      </div>

      <div
        className={`grid gap-1.5 ${
          compact
            ? 'grid-cols-4 max-h-32 overflow-y-auto pr-0.5'
            : 'grid-cols-3'
        }`}
      >
        {HIYORI_EXPRESSIONS.map((exp) => {
          const isActive =
            String(activeEmotionLabel || '').toLowerCase() ===
            exp.shortLabel.toLowerCase();

          return (
            <button
              key={exp.id}
              type="button"
              onClick={() => onSelectEmote(exp)}
              title={exp.description}
              className={`flex items-center gap-1.5 rounded-xl border-2 px-2 py-1.5 text-left transition-all active:scale-95 ${
                isActive
                  ? 'border-black bg-[#f5d34e] shadow-[2px_2px_0px_#000]'
                  : 'border-black/20 bg-white hover:border-black hover:bg-[#fdf8f2]'
              }`}
            >
              <span className="text-sm leading-none shrink-0" aria-hidden="true">
                {EMOTE_ICONS[exp.id] || '✨'}
              </span>
              <span className="text-[10px] font-bold text-black truncate">
                {exp.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
