"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import GlassCard from "./GlassCard";
import { motion, AnimatePresence } from "framer-motion";
import { FiAlertTriangle, FiChevronRight, FiTarget, FiX } from "react-icons/fi";

export default function BehaviorInsights({ userId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [mounted, setMounted] = useState(false);

  const fallbackPayload = {
    glimpse: 50,
    burnout: "low",
    productivity_score: 50,
    consistency_score: 50,
    tasks_total: 0,
    tasks_completed: 0,
    tasks_overdue: 0,
    focus_time: "afternoon",
    goal_at_risk: null,
    risk_level: "low",
    predicted_missed_tasks: [],
    behavior_pattern: "inconsistent planner",
    insight: "Not enough data yet for a strong behavior signal.",
    suggestion: "Complete 3-5 tasks this week to improve analysis quality.",
    next_best_action: "Finish one pending task today and set its due date.",
  };

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (!userId) {
      setData(null);
      setLoading(false);
      return;
    }
    fetchInsights();
  }, [userId]);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/ai/productivity-intelligence/${userId}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch productivity intelligence");
      const json = await res.json();
      setData(json);
      setWarning(null);
    } catch (err) {
      console.error(err);
      setWarning("Live AI unavailable - showing fallback glimpse");
      setData(fallbackPayload);
    } finally {
      setLoading(false);
    }
  };

  const handleShowMore = () => {
    if (!data) return;
    setShowModal(true);
  };

  if (loading) {
    return <div className="text-black/40 text-xs font-black uppercase tracking-widest animate-pulse">Syncing neural patterns...</div>;
  }
  if (!data) return null;

  const burnoutColors = {
    low: "text-emerald-700 bg-emerald-100 border-emerald-400",
    medium: "text-amber-700 bg-amber-100 border-amber-400",
    high: "text-rose-700 bg-rose-100 border-rose-400",
  };

  const burnout = String(data.burnout || "low").toLowerCase();
  const riskLevel = String(data.risk_level || "low").toLowerCase();

  return (
    <>
      <div className="flex flex-col gap-4">
        {warning && (
          <div className="text-amber-700 text-[10px] font-bold uppercase tracking-wider">
            {warning}
          </div>
        )}

        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-black/70">AI Glimpse</h3>
          <button
            onClick={handleShowMore}
            className="text-[10px] font-black uppercase tracking-wider text-black/60 hover:text-black transition-colors"
          >
            Open Full View
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <GlassCard className="p-4! bg-[#f5f5f5] border-black/20 flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer hover:bg-[#e8eef9] transition-colors" onClick={handleShowMore}>
            <FiTarget className="text-violet-500 mb-2" size={16} />
            <div className="text-3xl font-black text-black leading-none mb-1">
              {data.productivity_score}%
            </div>
            <div className="text-[10px] font-black text-black/45 uppercase tracking-widest">Productivity</div>
          </GlassCard>

          <GlassCard className="p-4! bg-[#f5f5f5] border-black/20 flex flex-col items-center justify-center group cursor-pointer hover:bg-[#e8eef9] transition-colors" onClick={handleShowMore}>
            <FiAlertTriangle className={`mb-2 ${burnout === "high" ? "text-rose-500" : burnout === "medium" ? "text-amber-500" : "text-emerald-500"}`} size={16} />
            <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${burnoutColors[burnout] || burnoutColors.low}`}>
              {burnout} Burnout
            </div>
            <div className="mt-2 text-[10px] font-black text-black/45 uppercase tracking-widest">Risk Signal</div>
          </GlassCard>
        </div>

        <GlassCard className="p-4! bg-[#f5f5f5] border-black/20">
          <div className="grid grid-cols-3 gap-2 text-center mb-3">
            <div>
              <div className="text-lg font-black text-violet-500">{data.glimpse}</div>
              <div className="text-[9px] font-black text-black/45 uppercase tracking-wider">Glimpse</div>
            </div>
            <div>
              <div className="text-lg font-black text-sky-600">{data.consistency_score}%</div>
              <div className="text-[9px] font-black text-black/45 uppercase tracking-wider">Consistency</div>
            </div>
            <div>
              <div className="text-lg font-black text-amber-600">{data.focus_time}</div>
              <div className="text-[9px] font-black text-black/45 uppercase tracking-wider">Focus Time</div>
            </div>
          </div>

          <p className="text-xs font-semibold text-black/75 line-clamp-2">{data.insight}</p>
        </GlassCard>

        <button
          onClick={handleShowMore}
          className="group relative px-4 py-2 rounded-lg bg-[#f5f5f5] border border-black/20 hover:border-black/40 hover:bg-[#e8eef9] transition-all flex items-center justify-between text-sm font-black text-black/70"
        >
          <span>Show Full Intelligence</span>
          <FiChevronRight className="group-hover:translate-x-1 transition-transform" size={16} />
        </button>
      </div>

      {mounted
        ? createPortal(
            <>
              <AnimatePresence>
                {showModal ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/45 backdrop-blur-sm z-9998"
                    onClick={() => setShowModal(false)}
                  />
                ) : null}
              </AnimatePresence>

              <AnimatePresence>
                {showModal ? (
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 30 }}
                    className="fixed inset-10 z-9999 border-2 border-black bg-[#f7f3df] shadow-[10px_10px_0px_#111] overflow-y-auto"
                  >
                    <motion.div className="min-h-full" onClick={(e) => e.stopPropagation()}>
              <div className="sticky top-0 z-10 flex items-center justify-between p-5 border-b-2 border-black bg-[#f5d34e]">
                <div>
                  <h2 className="text-2xl font-black text-black">Productivity Intelligence</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-black/65">Full AI breakdown</p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 border-2 border-black bg-white hover:bg-[#e8eef9] transition-colors"
                >
                  <FiX size={18} />
                </button>
              </div>

              <div className="p-5 space-y-4 text-black">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Glimpse</p>
                    <p className="text-2xl font-black">{data.glimpse}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Productivity</p>
                    <p className="text-2xl font-black">{data.productivity_score}%</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Consistency</p>
                    <p className="text-2xl font-black">{data.consistency_score}%</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Burnout</p>
                    <p className="text-2xl font-black capitalize">{data.burnout}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Tasks Total</p>
                    <p className="text-2xl font-black">{data.tasks_total}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Tasks Completed</p>
                    <p className="text-2xl font-black">{data.tasks_completed}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Tasks Overdue</p>
                    <p className="text-2xl font-black">{data.tasks_overdue}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Focus Time</p>
                    <p className="text-xl font-black capitalize">{data.focus_time}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Goal At Risk</p>
                    <p className="text-sm font-black">{data.goal_at_risk || "None"}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Risk Level</p>
                    <p className="text-xl font-black capitalize">{data.risk_level}</p>
                  </div>
                </div>

                <div className="border-2 border-black bg-white p-3 text-black">
                  <p className="text-[10px] font-black uppercase tracking-widest text-black/55 mb-1">Predicted Missed Tasks</p>
                  {Array.isArray(data.predicted_missed_tasks) && data.predicted_missed_tasks.length > 0 ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm font-semibold text-black/85">
                      {data.predicted_missed_tasks.map((task, index) => (
                        <li key={`${task}-${index}`}>{task}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm font-semibold text-black/65">No predicted misses right now.</p>
                  )}
                </div>

                <div className="border-2 border-black bg-white p-3 text-black">
                  <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Behavior Pattern</p>
                  <p className="text-sm font-black capitalize mt-1">{data.behavior_pattern}</p>
                </div>

                <div className="grid gap-3 lg:grid-cols-3">
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Insight</p>
                    <p className="text-sm font-semibold text-black/80 mt-1">{data.insight}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Suggestion</p>
                    <p className="text-sm font-semibold text-black/80 mt-1">{data.suggestion}</p>
                  </div>
                  <div className="border-2 border-black bg-white p-3 text-black">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black/55">Next Best Action</p>
                    <p className="text-sm font-semibold text-black/80 mt-1">{data.next_best_action}</p>
                  </div>
                </div>
              </div>

              <div className="sticky bottom-0 flex gap-3 p-4 border-t-2 border-black bg-[#f5d34e]">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border-2 border-black bg-white text-black hover:bg-[#e8eef9] transition-colors font-black text-sm"
                >
                  Close
                </button>
              </div>
                    </motion.div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </>,
            document.body
          )
        : null}
    </>
  );
}
