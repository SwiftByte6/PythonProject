'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FiCheck,
  FiCompass,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiList,
  FiLoader,
  FiPlus,
  FiTarget,
  FiTrash2,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { supabase } from '@/lib/supabaseClient';
import { useUserIdentity } from '@/lib/useUserIdentity';
import { LIFE_CONTEXT_SECTIONS } from '@/lib/lifeContext/personalFactsService';
import {
  PERSONAL_GOAL_CATEGORIES,
  PERSONAL_GOAL_STATUSES,
} from '@/lib/lifeContext/personalGoalsService';

export default function LifeContextWorkspace() {
  const user = useUserIdentity();
  const [activeTab, setActiveTab] = useState('facts'); // 'facts' | 'goals' | 'memories'
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [savingFact, setSavingFact] = useState(false);
  const [syncingBrain, setSyncingBrain] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Personal Facts state
  const [facts, setFacts] = useState([]);
  const [selectedSection, setSelectedSection] = useState('about_me');
  const [factDraft, setFactDraft] = useState({
    id: null,
    title: '',
    content: '',
    importance: 3,
    ai_accessible: true,
  });

  // Personal Goals state
  const [personalGoals, setPersonalGoals] = useState([]);
  const [goalDraft, setGoalDraft] = useState({
    id: null,
    category: 'achieve',
    title: '',
    description: '',
    target_date: '',
  });
  const [convertingGoal, setConvertingGoal] = useState(null);
  const [convertTasksText, setConvertTasksText] = useState('');

  // Kia Memories Approval state
  const [kiaMemories, setKiaMemories] = useState([]);

  const getToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  }, []);

  const loadAll = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };

      const [factsRes, goalsRes, memRes] = await Promise.all([
        fetch('/api/life-context', { headers }),
        fetch('/api/personal-goals', { headers }),
        fetch('/api/kia-memory', { headers }),
      ]);

      const [factsData, goalsData, memData] = await Promise.all([
        factsRes.json(),
        goalsRes.json(),
        memRes.json(),
      ]);

      setFacts(factsData.facts || []);
      setPersonalGoals(goalsData.goals || []);
      setKiaMemories(memData.memories || []);
      setSchemaReady(
        factsData.schemaReady !== false &&
          goalsData.schemaReady !== false &&
          memData.schemaReady !== false
      );
    } catch (err) {
      setError(err?.message || 'Unable to load Life Context.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, getToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const sectionFacts = useMemo(
    () => facts.filter((f) => f.section === selectedSection),
    [facts, selectedSection]
  );

  const pendingSuggestions = useMemo(
    () => kiaMemories.filter((m) => m.status === 'pending'),
    [kiaMemories]
  );
  const approvedMemories = useMemo(
    () => kiaMemories.filter((m) => m.status === 'approved'),
    [kiaMemories]
  );

  // --- Personal Facts Handlers ---
  const handleSaveFact = async (e) => {
    e.preventDefault();
    if (!factDraft.title.trim() || !factDraft.content.trim() || savingFact) return;
    setError('');
    setSavingFact(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/life-context', {
        method: factDraft.id ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(factDraft.id ? { id: factDraft.id } : {}),
          section: selectedSection,
          title: factDraft.title.trim(),
          content: factDraft.content.trim(),
          importance: Number(factDraft.importance) || 3,
          ai_accessible: factDraft.ai_accessible,
          auto_format: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save life context.');
      setFactDraft({ id: null, title: '', content: '', importance: 3, ai_accessible: true });
      const memCount = Array.isArray(data.syncedMemories) ? data.syncedMemories.length : 0;
      setNotice(
        memCount > 0
          ? `Life context formatted & stored in Kia's memory (${memCount} memory item${memCount > 1 ? 's' : ''}).`
          : 'Life context saved.'
      );
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not save fact.');
    } finally {
      setSavingFact(false);
    }
  };

  const handleSyncAllToKia = async () => {
    if (syncingBrain) return;
    setError('');
    setSyncingBrain(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/life-context/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ autoFormat: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sync failed.');
      setNotice(
        `Kia optimized ${data.processedCount || 0} context item(s) into ${data.memoryCount || 0} fast memories!`
      );
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not sync life context to Kia.');
    } finally {
      setSyncingBrain(false);
    }
  };

  const handleDeleteFact = async (id) => {
    try {
      const token = await getToken();
      await fetch(`/api/life-context?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setFacts((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      setError(err?.message || 'Delete failed.');
    }
  };

  // --- Personal Goals Handlers ---
  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (!goalDraft.title.trim()) return;
    setError('');
    try {
      const token = await getToken();
      const res = await fetch('/api/personal-goals', {
        method: goalDraft.id ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(goalDraft.id ? { id: goalDraft.id } : {}),
          category: goalDraft.category,
          title: goalDraft.title.trim(),
          description: goalDraft.description.trim(),
          target_date: goalDraft.target_date || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save goal.');
      setGoalDraft({ id: null, category: 'achieve', title: '', description: '', target_date: '' });
      setNotice('Personal goal saved.');
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not save goal.');
    }
  };

  const handleUpdateGoalStatus = async (goal, status) => {
    try {
      const token = await getToken();
      await fetch('/api/personal-goals', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id: goal.id, status }),
      });
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not update goal status.');
    }
  };

  const handleConvertGoalSubmit = async (e) => {
    e.preventDefault();
    if (!convertingGoal) return;
    const tasks = convertTasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((title) => ({ title, priority: 'medium' }));

    if (tasks.length === 0) {
      setError('Enter at least one task line to create inside your Todo list.');
      return;
    }

    try {
      const token = await getToken();
      const res = await fetch('/api/personal-goals', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: convertingGoal.id,
          action: 'convert_to_tasks',
          tasks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Conversion failed.');

      setNotice(
        `Created ${data.createdTasks?.length || tasks.length} actionable task(s) in your Todo & Goals system!`
      );
      setConvertingGoal(null);
      setConvertTasksText('');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hiyori:tasks-mutated'));
      }
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not convert goal into tasks.');
    }
  };

  const handleDeleteGoal = async (id) => {
    try {
      const token = await getToken();
      await fetch(`/api/personal-goals?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setPersonalGoals((prev) => prev.filter((g) => g.id !== id));
    } catch (err) {
      setError(err?.message || 'Could not delete goal.');
    }
  };

  // --- Kia Memory Approval Handlers ---
  const handleMemoryDecision = async (id, status, patch = {}) => {
    try {
      const token = await getToken();
      const res = await fetch('/api/kia-memory', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id, status, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update memory.');
      setKiaMemories((prev) => prev.map((m) => (m.id === id ? data.memory : m)));
      setNotice(status === 'approved' ? 'Memory approved for Kia.' : 'Suggestion dismissed.');
    } catch (err) {
      setError(err?.message || 'Memory action failed.');
    }
  };

  const handleDeleteKiaMemory = async (id) => {
    try {
      const token = await getToken();
      await fetch(`/api/kia-memory?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setKiaMemories((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err?.message || 'Could not delete memory.');
    }
  };

  if (!user?.id) {
    return (
      <div className="pt-4">
        <div className="border-2 border-black rounded-2xl bg-white p-8 shadow-[6px_6px_0px_#000] text-center space-y-3">
          <h1 className="text-xl font-black text-black">Life Context &amp; Personal Goals</h1>
          <p className="text-xs font-semibold text-black/65">
            Sign in to organize your life context, ambitions, and Kia&apos;s memory approvals.
          </p>
          <Link
            href="/login"
            className="inline-block px-5 py-2 border-2 border-black rounded-xl bg-[#f5d34e] text-xs font-black uppercase text-black shadow-[3px_3px_0px_#000]"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const activeSectionMeta =
    LIFE_CONTEXT_SECTIONS.find((s) => s.id === selectedSection) || LIFE_CONTEXT_SECTIONS[0];

  return (
    <div className="pt-4 space-y-4 text-black">
      <header className="border-2 border-black rounded-2xl bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#000] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 border-2 border-black rounded-xl bg-[#f5d34e]">
              <FiCompass className="w-4 h-4 text-black" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Life Context &amp; Ambitions
            </h1>
          </div>
          <p className="text-xs font-semibold text-black/65 mt-1">
            Teach Kia about your life, manage long-term personal goals, and approve suggested memories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('facts')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-black rounded-xl text-xs font-black uppercase ${
              activeTab === 'facts' ? 'bg-[#f5d34e]' : 'bg-[#fdfbf4]'
            }`}
          >
            <FiUser className="w-3.5 h-3.5" />
            Life Context
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('goals')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-black rounded-xl text-xs font-black uppercase ${
              activeTab === 'goals' ? 'bg-[#9fd3b2]' : 'bg-[#fdfbf4]'
            }`}
          >
            <FiTarget className="w-3.5 h-3.5" />
            Personal Goals ({personalGoals.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('memories')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-black rounded-xl text-xs font-black uppercase ${
              activeTab === 'memories' ? 'bg-[#b9dcff]' : 'bg-[#fdfbf4]'
            }`}
          >
            Kia Approvals
            {pendingSuggestions.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                {pendingSuggestions.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {!schemaReady && (
        <div className="border-2 border-black rounded-xl bg-amber-100 px-4 py-3 text-xs font-bold">
          Life Context tables are not set up yet. Run <code>life_context_schema.sql</code> in Supabase SQL Editor.
        </div>
      )}

      {(error || notice) && (
        <div
          className={`border-2 border-black rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-between ${
            error ? 'bg-rose-100 text-rose-900' : 'bg-[#9fd3b2] text-black'
          }`}
        >
          <span>{error || notice}</span>
          <button
            type="button"
            onClick={() => {
              setError('');
              setNotice('');
            }}
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-xs font-bold text-black/60 gap-2">
          <FiLoader className="w-4 h-4 animate-spin" />
          <span>Loading your life context…</span>
        </div>
      ) : activeTab === 'facts' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4 items-start">
          {/* 8 Life Context Sections Sidebar */}
          <aside className="border-2 border-black rounded-2xl bg-white p-2.5 shadow-[4px_4px_0px_#000] space-y-1">
            {LIFE_CONTEXT_SECTIONS.map((sec) => {
              const count = facts.filter((f) => f.section === sec.id).length;
              const isSelected = sec.id === selectedSection;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setSelectedSection(sec.id);
                    setFactDraft({
                      id: null,
                      title: '',
                      content: '',
                      importance: 3,
                      ai_accessible: true,
                    });
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border-2 text-left text-xs font-bold transition ${
                    isSelected
                      ? 'border-black bg-[#f5d34e] shadow-[2px_2px_0px_#000]'
                      : 'border-transparent hover:bg-[#fdfbf4]'
                  }`}
                >
                  <span>{sec.label}</span>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-white border border-black/30">
                    {count}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Active Section Cards & Form */}
          <div className="space-y-4">
            <form
              onSubmit={handleSaveFact}
              className="border-2 border-black rounded-2xl bg-white p-4 shadow-[4px_4px_0px_#000] space-y-3"
            >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-black uppercase">{activeSectionMeta.label}</h2>
                <p className="text-[11px] font-semibold text-black/60">{activeSectionMeta.hint}</p>
              </div>
              <button
                type="button"
                onClick={handleSyncAllToKia}
                disabled={syncingBrain || facts.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1 border-2 border-black rounded-xl bg-[#b9dcff] hover:bg-[#9ecbff] disabled:opacity-50 text-[11px] font-black uppercase shadow-[2px_2px_0px_#000]"
              >
                {syncingBrain ? <FiLoader className="w-3 h-3 animate-spin" /> : <FiCompass className="w-3 h-3" />}
                {syncingBrain ? 'Optimizing…' : 'Sync & Format All to Kia'}
              </button>
            </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={factDraft.title}
                  onChange={(e) => setFactDraft((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Short heading (e.g. Current Degree, Study Style)..."
                  className="sm:col-span-2 border-2 border-black rounded-xl px-3 py-1.5 text-xs font-bold bg-[#fdfbf4]"
                  required
                />
                <select
                  value={factDraft.importance}
                  onChange={(e) =>
                    setFactDraft((p) => ({ ...p, importance: Number(e.target.value) }))
                  }
                  className="border-2 border-black rounded-xl px-2.5 py-1.5 text-xs font-bold bg-white"
                >
                  <option value={5}>Importance 5 (Core)</option>
                  <option value={4}>Importance 4 (High)</option>
                  <option value={3}>Importance 3 (Normal)</option>
                  <option value={2}>Importance 2 (Low)</option>
                  <option value={1}>Importance 1 (Minor)</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={factDraft.content}
                onChange={(e) => setFactDraft((p) => ({ ...p, content: e.target.value }))}
                placeholder="Write clearly so Kia understands your context..."
                className="w-full border-2 border-black rounded-xl p-2.5 text-xs bg-[#fdfbf4] resize-y"
                required
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFactDraft((p) => ({ ...p, ai_accessible: !p.ai_accessible }))
                  }
                  className={`inline-flex items-center gap-1 px-3 py-1 border-2 border-black rounded-xl text-xs font-bold ${
                    factDraft.ai_accessible ? 'bg-[#9fd3b2]' : 'bg-gray-100'
                  }`}
                >
                  {factDraft.ai_accessible ? (
                    <FiEye className="w-3.5 h-3.5" />
                  ) : (
                    <FiEyeOff className="w-3.5 h-3.5" />
                  )}
                  {factDraft.ai_accessible ? 'Kia Can Use' : 'Hidden from Kia'}
                </button>

                <div className="flex gap-2">
                  {factDraft.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setFactDraft({
                          id: null,
                          title: '',
                          content: '',
                          importance: 3,
                          ai_accessible: true,
                        })
                      }
                      className="px-3 py-1.5 border-2 border-black rounded-xl bg-white text-xs font-bold"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={savingFact}
                    className="inline-flex items-center gap-1 px-4 py-1.5 border-2 border-black rounded-xl bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 text-xs font-black uppercase shadow-[2px_2px_0px_#000]"
                  >
                    {savingFact ? <FiLoader className="w-3.5 h-3.5 animate-spin" /> : <FiPlus className="w-3.5 h-3.5" />}
                    {savingFact ? 'Saving & Distilling…' : factDraft.id ? 'Update' : 'Add Fact'}
                  </button>
                </div>
              </div>
            </form>

            {sectionFacts.length === 0 ? (
              <div className="border-2 border-black rounded-2xl bg-white p-6 text-center text-xs font-bold text-black/60 shadow-[4px_4px_0px_#000]">
                Nothing added under {activeSectionMeta.label} yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sectionFacts.map((fact) => (
                  <div
                    key={fact.id}
                    className="border-2 border-black rounded-2xl bg-white p-3.5 shadow-[4px_4px_0px_#000] flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-black">{fact.title}</h3>
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#f5d34e] border border-black">
                          Imp {fact.importance}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-black/80 mt-1 whitespace-pre-wrap">
                        {fact.content}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-black/15">
                      <span className="text-[10px] font-bold uppercase text-black/55">
                        {fact.ai_accessible ? 'AI Visible' : 'Private'}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setFactDraft({
                              id: fact.id,
                              title: fact.title,
                              content: fact.content,
                              importance: fact.importance,
                              ai_accessible: fact.ai_accessible,
                            })
                          }
                          className="p-1 border border-black rounded bg-[#fdfbf4] hover:bg-[#f5d34e]"
                        >
                          <FiEdit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFact(fact.id)}
                          className="p-1 border border-black rounded bg-white hover:bg-rose-100 text-rose-600"
                        >
                          <FiTrash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'goals' ? (
        <div className="space-y-4">
          {/* Create Personal Goal */}
          <form
            onSubmit={handleSaveGoal}
            className="border-2 border-black rounded-2xl bg-white p-4 shadow-[4px_4px_0px_#000] space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase">
                Add Goal, Skill, Project, Place, or Ambition
              </h2>
              <Link
                href="/dashboard/goals"
                className="text-[11px] font-black underline text-black/70"
              >
                Open Core Goals Tracker →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select
                value={goalDraft.category}
                onChange={(e) => setGoalDraft((p) => ({ ...p, category: e.target.value }))}
                className="border-2 border-black rounded-xl px-2.5 py-2 text-xs font-bold bg-white"
              >
                {PERSONAL_GOAL_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={goalDraft.title}
                onChange={(e) => setGoalDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="What do you want to achieve, learn, build, or visit?"
                className="sm:col-span-2 border-2 border-black rounded-xl px-3 py-2 text-xs font-bold bg-[#fdfbf4]"
                required
              />

              <input
                type="date"
                value={goalDraft.target_date}
                onChange={(e) => setGoalDraft((p) => ({ ...p, target_date: e.target.value }))}
                className="border-2 border-black rounded-xl px-2.5 py-2 text-xs font-bold bg-[#fdfbf4]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={goalDraft.description}
                onChange={(e) => setGoalDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Why this matters / milestone details..."
                className="flex-1 min-w-[220px] border-2 border-black rounded-xl px-3 py-1.5 text-xs bg-[#fdfbf4]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-1.5 border-2 border-black rounded-xl bg-[#f5d34e] hover:bg-[#efc932] text-xs font-black uppercase shadow-[2px_2px_0px_#000]"
              >
                <FiPlus className="w-3.5 h-3.5" />
                Save Goal
              </button>
            </div>
          </form>

          {/* Convert Goal Modal/Card */}
          {convertingGoal && (
            <form
              onSubmit={handleConvertGoalSubmit}
              className="border-2 border-black rounded-2xl bg-[#fdfbf4] p-4 shadow-[6px_6px_0px_#000] space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase">
                  Convert &ldquo;{convertingGoal.title}&rdquo; into Actionable Todo Tasks
                </h3>
                <button type="button" onClick={() => setConvertingGoal(null)}>
                  <FiX className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] font-semibold text-black/65">
                Enter one task per line — they will be created directly inside your existing Todo &amp; Goals tables:
              </p>
              <textarea
                rows={4}
                value={convertTasksText}
                onChange={(e) => setConvertTasksText(e.target.value)}
                placeholder={'Research fundamentals\nBuild first small prototype\nReview progress with Kia'}
                className="w-full border-2 border-black rounded-xl p-2.5 text-xs bg-white"
              />
              <button
                type="submit"
                className="px-4 py-1.5 border-2 border-black rounded-xl bg-[#9fd3b2] text-xs font-black uppercase shadow-[2px_2px_0px_#000]"
              >
                Create Todo Tasks
              </button>
            </form>
          )}

          {/* Goals List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {personalGoals.map((goal) => (
              <div
                key={goal.id}
                className="border-2 border-black rounded-2xl bg-white p-4 shadow-[4px_4px_0px_#000] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#f5d34e] border border-black">
                        {goal.category}
                      </span>
                      {goal.target_date && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#fdfbf4] border border-black/30">
                          Target: {goal.target_date}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black">{goal.title}</h3>
                    {goal.description && (
                      <p className="text-xs font-medium text-black/75 mt-1">{goal.description}</p>
                    )}
                  </div>

                  <select
                    value={goal.status}
                    onChange={(e) => handleUpdateGoalStatus(goal, e.target.value)}
                    className="border-2 border-black rounded-lg px-2 py-1 text-[10px] font-black uppercase bg-[#fdfbf4]"
                  >
                    {PERSONAL_GOAL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {Array.isArray(goal.linkedTasks) && goal.linkedTasks.length > 0 && (
                  <div className="border-t border-black/15 pt-2 space-y-1">
                    <p className="text-[10px] font-black uppercase text-black/60">
                      Linked Todo Tasks ({goal.linkedTasks.filter((t) => t.completed).length}/
                      {goal.linkedTasks.length} done)
                    </p>
                    {goal.linkedTasks.slice(0, 4).map((t) => (
                      <div key={t.id} className="text-[11px] font-semibold flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full border border-black ${
                            t.completed ? 'bg-emerald-400' : 'bg-white'
                          }`}
                        />
                        <span className={t.completed ? 'line-through text-black/45' : ''}>
                          {t.title}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConvertingGoal(goal);
                      setConvertTasksText('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border-2 border-black rounded-lg bg-[#b9dcff] hover:bg-sky-200 text-[10px] font-black uppercase"
                  >
                    <FiList className="w-3 h-3" />
                    Convert to Todo Tasks
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteGoal(goal.id)}
                    className="p-1.5 border border-black rounded-lg bg-white hover:bg-rose-100 text-rose-600"
                    title="Delete goal"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Kia Memory Approval Queue */
        <div className="space-y-4">
          <section className="border-2 border-black rounded-2xl bg-white p-4 shadow-[4px_4px_0px_#000] space-y-3">
            <h2 className="text-sm font-black uppercase">
              Pending Memory Suggestions ({pendingSuggestions.length})
            </h2>
            {pendingSuggestions.length === 0 ? (
              <p className="text-xs font-semibold text-black/60">
                No pending suggestions right now. Chat with Kia and she will suggest meaningful life facts for your approval here.
              </p>
            ) : (
              <div className="space-y-2">
                {pendingSuggestions.map((m) => (
                  <div
                    key={m.id}
                    className="border-2 border-black rounded-xl bg-amber-50 p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5 flex-1 min-w-[200px]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#f5d34e] border border-black">
                          {m.category}
                        </span>
                        <span className="text-[10px] font-bold text-black/55">
                          Source: {m.sources?.[0]?.source_type || 'conversation'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-black">{m.content}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMemoryDecision(m.id, 'approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border-2 border-black rounded-lg bg-[#9fd3b2] text-xs font-black"
                      >
                        <FiCheck className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMemoryDecision(m.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border-2 border-black rounded-lg bg-rose-100 text-xs font-black text-rose-800"
                      >
                        <FiX className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="border-2 border-black rounded-2xl bg-white p-4 shadow-[4px_4px_0px_#000] space-y-2.5">
            <h2 className="text-sm font-black uppercase">
              Approved Kia Memories ({approvedMemories.length})
            </h2>
            {approvedMemories.length === 0 ? (
              <p className="text-xs font-semibold text-black/60">No approved Kia memories yet.</p>
            ) : (
              <div className="space-y-2">
                {approvedMemories.map((m) => (
                  <div
                    key={m.id}
                    className="border border-black rounded-xl bg-[#fdfbf4] p-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-[#e8eef9] border border-black/25 mr-1.5">
                        {m.category}
                      </span>
                      <span className="text-xs font-semibold">{m.content}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteKiaMemory(m.id)}
                      className="p-1 border border-black rounded bg-white hover:bg-rose-100 text-rose-600"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
