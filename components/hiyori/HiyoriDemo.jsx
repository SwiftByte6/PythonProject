'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { FiArrowLeft } from 'react-icons/fi';
import { useLive2D } from '@/hooks/useLive2D';
import { useExpressionDemo } from '@/hooks/useExpressionDemo';
import Live2DViewer from './Live2DViewer';
import ExpressionInfo, { SpeechBubble } from './ExpressionInfo';
import DemoPlaybackControls from './DemoPlaybackControls';
import ExpressionControls from './ExpressionControls';

const FLOATING_PARTICLES = [
  { id: 1, left: '10%', top: '18%', size: 10, color: 'rgba(244, 114, 182, 0.25)', duration: 7, delay: 0 },
  { id: 2, left: '22%', top: '72%', size: 14, color: 'rgba(192, 132, 252, 0.22)', duration: 9, delay: 1 },
  { id: 3, left: '34%', top: '26%', size: 8, color: 'rgba(251, 191, 36, 0.22)', duration: 8, delay: 0.5 },
  { id: 4, left: '68%', top: '20%', size: 12, color: 'rgba(244, 114, 182, 0.24)', duration: 8.5, delay: 1.4 },
  { id: 5, left: '82%', top: '42%', size: 16, color: 'rgba(167, 139, 250, 0.20)', duration: 10, delay: 0.8 },
  { id: 6, left: '76%', top: '76%', size: 9, color: 'rgba(244, 114, 182, 0.24)', duration: 7.5, delay: 2 },
  { id: 7, left: '16%', top: '48%', size: 7, color: 'rgba(251, 146, 60, 0.20)', duration: 6.8, delay: 1.2 },
  { id: 8, left: '54%', top: '14%', size: 11, color: 'rgba(192, 132, 252, 0.22)', duration: 9.2, delay: 0.4 },
];

export default function HiyoriDemo({ coreScriptUrl }) {
  const viewerRef = useRef(null);

  const {
    status,
    error,
    activeMotion,
    setExpression,
    triggerMotion,
  } = useLive2D(viewerRef, undefined, coreScriptUrl);

  const {
    expressions,
    currentIndex,
    totalCount,
    currentExpression,
    isPlaying,
    progress,
    togglePlay,
    next,
    prev,
    selectExpression,
    restart,
    resetToNeutral,
  } = useExpressionDemo({
    intervalMs: 2100,
    autoStart: true,
    onExpressionChange: (id) => {
      setExpression(id);
    },
  });

  const initialSyncedRef = useRef(false);

  // Ensure initial expression is applied once Live2D finishes loading
  useEffect(() => {
    if (status === 'ready' && !initialSyncedRef.current && currentExpression) {
      initialSyncedRef.current = true;
      setExpression(currentExpression.id, { immediate: true });
    }
    if (status !== 'ready') {
      initialSyncedRef.current = false;
    }
  }, [status, currentExpression, setExpression]);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#fdf8f2] text-slate-800 flex flex-col">
      {/* Soft Pastel Atmospheric Glow */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(252, 231, 243, 0.75) 0%, transparent 45%), radial-gradient(circle at 82% 24%, rgba(237, 233, 254, 0.75) 0%, transparent 45%), radial-gradient(circle at 50% 88%, rgba(254, 243, 199, 0.55) 0%, transparent 48%)',
        }}
      />

      {/* Subtle Floating Particles */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {FLOATING_PARTICLES.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full blur-[1px]"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
            }}
            animate={{
              y: [-10, 14, -10],
              x: [-6, 8, -6],
              opacity: [0.45, 0.85, 0.45],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Main Layout */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col justify-between gap-4">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/85 hover:bg-white border border-pink-200/80 px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-xs transition"
          >
            <FiArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </Link>

          <div className="flex items-center gap-2.5 rounded-full bg-white/85 backdrop-blur-md border border-pink-200/80 px-4 py-1.5 shadow-xs">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-800">
              Kia
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-rose-600">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  status === 'ready' ? 'bg-rose-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
              LIVE
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/80 border border-purple-200/80 px-3 py-1.5 text-[11px] font-semibold text-purple-700">
            <span>{isPlaying ? 'Auto Demo' : 'Paused'}</span>
            <span className="text-purple-300">•</span>
            <span>{activeMotion}</span>
          </div>
        </header>

        {/* Center Stage: Speech Bubble + Large Live2D Hiyori */}
        <main className="flex-1 flex flex-col items-center justify-center gap-2 min-h-0">
          <div className="z-20">
            <SpeechBubble expression={currentExpression} />
          </div>

          <div className="relative w-full max-w-2xl h-[44vh] min-h-[340px] sm:h-[52vh] sm:min-h-[420px] flex items-center justify-center">
            {/* Soft aura glow behind Hiyori */}
            <div
              className="pointer-events-none absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full blur-3xl opacity-65 transition-colors duration-700"
              style={{
                background: `radial-gradient(circle, ${currentExpression?.accent || '#f472b6'}30 0%, rgba(237,233,254,0.45) 55%, transparent 75%)`,
              }}
            />

            <Live2DViewer
              containerRef={viewerRef}
              status={status}
              error={error}
              className="z-10"
            />
          </div>

          {/* Expression Name + Description */}
          <ExpressionInfo
            expression={currentExpression}
            currentIndex={currentIndex}
            totalCount={totalCount}
            isPlaying={isPlaying}
            progress={progress}
          />
        </main>

        {/* Bottom Controls Dock */}
        <footer className="w-full rounded-3xl bg-white/75 backdrop-blur-md border border-pink-200/80 p-3.5 sm:p-4 shadow-[0_12px_36px_rgba(148,163,184,0.12)] space-y-3.5">
          <DemoPlaybackControls
            isPlaying={isPlaying}
            onTogglePlay={togglePlay}
            onPrev={prev}
            onNext={next}
            onRestart={restart}
            onResetNeutral={resetToNeutral}
            onTriggerMotion={(group) => triggerMotion(group)}
            activeMotion={activeMotion}
            disabled={status !== 'ready'}
          />

          <div className="border-t border-pink-100 pt-3">
            <ExpressionControls
              expressions={expressions}
              activeId={currentExpression?.id}
              onSelect={selectExpression}
            />
          </div>
        </footer>
      </div>
    </div>
  );
}
