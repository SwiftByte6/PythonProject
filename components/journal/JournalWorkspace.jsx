'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FiBookOpen,
  FiCalendar,
  FiClock,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiImage,
  FiLoader,
  FiPlus,
  FiSearch,
  FiTag,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import { supabase } from '@/lib/supabaseClient';
import { useUserIdentity } from '@/lib/useUserIdentity';

const MOODS = [
  'happy',
  'grateful',
  'calm',
  'motivated',
  'reflective',
  'tired',
  'stressed',
  'anxious',
  'sad',
  'excited',
];

const REFLECTION_FIELDS = [
  { key: 'highlights', label: 'What happened today / Highlights' },
  { key: 'achievements', label: 'Achievements & Wins' },
  { key: 'challenges', label: 'Challenges or Failures' },
  { key: 'lessons', label: 'Lessons Learned' },
  { key: 'remember', label: 'Things I Want to Remember' },
  { key: 'aspirations', label: 'Future Aspirations & Ideas' },
];

const TIMELINE_CATEGORIES = [
  { id: '', label: 'All Types' },
  { id: 'journal', label: 'Journal Entries' },
  { id: 'experience', label: 'Experiences' },
  { id: 'decision', label: 'Important Decisions' },
  { id: 'achievement', label: 'Achievements & Completed Goals' },
  { id: 'goal', label: 'Active Goals' },
];

function formatDateLabel(dateStr) {
  if (!dateStr) return 'Unknown date';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function emptyDraft() {
  return {
    id: null,
    title: '',
    content: '',
    entry_date: new Date().toISOString().slice(0, 10),
    entry_type: 'freewrite',
    reflection_data: {},
    mood: '',
    tagsText: '',
    attachments: [],
    ai_accessible: true,
  };
}

function renderFormattedText(text) {
  return String(text || '')
    .split('\n')
    .map((line, idx) => {
      if (line.startsWith('## ')) {
        return (
          <h4 key={idx} className="text-sm font-black text-black mt-2 mb-1">
            {line.slice(3)}
          </h4>
        );
      }
      if (line.startsWith('> ')) {
        return (
          <blockquote
            key={idx}
            className="border-l-4 border-[#f5d34e] pl-2.5 italic text-black/80 my-1"
          >
            {line.slice(2)}
          </blockquote>
        );
      }
      if (line.startsWith('- ')) {
        return (
          <li key={idx} className="ml-4 list-disc text-black/85">
            {line.slice(2)}
          </li>
        );
      }
      return (
        <p key={idx} className="min-h-[1rem] whitespace-pre-wrap break-words text-black/85">
          {line}
        </p>
      );
    });
}

export default function JournalWorkspace() {
  const user = useUserIdentity();
  const [activeView, setActiveView] = useState('journal'); // 'journal' | 'timeline'
  const [entries, setEntries] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [aiOnlyFilter, setAiOnlyFilter] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [previewMarkdown, setPreviewMarkdown] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);

  // Timeline state
  const [timelineItems, setTimelineItems] = useState([]);
  const [timelineYears, setTimelineYears] = useState([]);
  const [timelineYear, setTimelineYear] = useState('');
  const [timelineCategory, setTimelineCategory] = useState('');
  const [loadingTimeline, setLoadingTimeline] = useState(false);

  const getToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  }, []);

  const loadEntries = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) return;
      const qs = new URLSearchParams();
      if (searchQuery.trim()) qs.set('q', searchQuery.trim());
      if (moodFilter) qs.set('mood', moodFilter);
      if (tagFilter) qs.set('tag', tagFilter);
      if (aiOnlyFilter) qs.set('aiOnly', 'true');

      const res = await fetch(`/api/journal?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load journal');
      setEntries(data.entries || []);
      setAllTags(data.tags || []);
      setSchemaReady(data.schemaReady !== false);
    } catch (err) {
      setError(err?.message || 'Unable to load journal entries.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, getToken, searchQuery, moodFilter, tagFilter, aiOnlyFilter]);

  const loadTimeline = useCallback(async () => {
    if (!user?.id) return;
    setLoadingTimeline(true);
    try {
      const token = await getToken();
      if (!token) return;
      const qs = new URLSearchParams();
      if (timelineYear) qs.set('year', timelineYear);
      if (timelineCategory) qs.set('category', timelineCategory);
      const res = await fetch(`/api/timeline?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setTimelineItems(data.items || []);
        setTimelineYears(data.years || []);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingTimeline(false);
    }
  }, [user?.id, getToken, timelineYear, timelineCategory]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    if (activeView === 'timeline') {
      loadTimeline();
    }
  }, [activeView, loadTimeline]);

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/journal/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image upload failed.');
      setDraft((prev) => ({
        ...prev,
        attachments: [...prev.attachments, data.attachment],
      }));
    } catch (err) {
      setError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setError('Please enter a title for your journal entry.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const token = await getToken();
      const tags = draft.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        ...(draft.id ? { id: draft.id } : {}),
        title: draft.title.trim(),
        content: draft.content,
        entry_date: draft.entry_date,
        entry_type: draft.entry_type,
        reflection_data: draft.reflection_data,
        mood: draft.mood || null,
        tags,
        attachments: draft.attachments,
        ai_accessible: draft.ai_accessible,
      };

      const res = await fetch('/api/journal', {
        method: draft.id ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save entry.');

      setNotice(draft.id ? 'Journal entry updated.' : 'Journal entry saved.');
      setDraft(emptyDraft());
      setShowEditor(false);
      await loadEntries();
    } catch (err) {
      setError(err?.message || 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditEntry = (entry) => {
    setDraft({
      id: entry.id,
      title: entry.title || '',
      content: entry.content || '',
      entry_date: entry.entry_date || new Date().toISOString().slice(0, 10),
      entry_type: entry.entry_type || 'freewrite',
      reflection_data: entry.reflection_data || {},
      mood: entry.mood || '',
      tagsText: (entry.tags || []).join(', '),
      attachments: Array.isArray(entry.attachments) ? entry.attachments : [],
      ai_accessible: entry.ai_accessible !== false,
    });
    setPreviewMarkdown(false);
    setShowEditor(true);
  };

  const handleToggleAiAccess = async (entry) => {
    try {
      const token = await getToken();
      const res = await fetch('/api/journal', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: entry.id,
          ai_accessible: !entry.ai_accessible,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update AI permission.');
      setEntries((prev) =>
        prev.map((item) => (item.id === entry.id ? data.entry : item))
      );
    } catch (err) {
      setError(err?.message || 'Could not toggle AI access.');
    }
  };

  const handleDeleteEntry = async (id) => {
    if (typeof window !== 'undefined' && !window.confirm('Delete this journal entry permanently?')) {
      return;
    }
    try {
      const token = await getToken();
      const res = await fetch(`/api/journal?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed.');
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      setError(err?.message || 'Could not delete entry.');
    }
  };

  const appendMarkdownSnippet = (snippet) => {
    setDraft((prev) => ({
      ...prev,
      content: prev.content ? `${prev.content}\n${snippet}` : snippet,
    }));
  };

  const aiAccessibleCount = useMemo(
    () => entries.filter((e) => e.ai_accessible).length,
    [entries]
  );

  if (!user?.id) {
    return (
      <div className="pt-4">
        <div className="border-2 border-black rounded-2xl bg-white p-8 shadow-[6px_6px_0px_#000] text-center space-y-3">
          <h1 className="text-xl font-black text-black">My Journal</h1>
          <p className="text-xs font-semibold text-black/65">
            Sign in to document your daily experiences, reflections, and personal timeline.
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

  return (
    <div className="pt-4 space-y-4 text-black">
      {/* Header Banner */}
      <header className="border-2 border-black rounded-2xl bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#000] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 border-2 border-black rounded-xl bg-[#f5d34e]">
              <FiBookOpen className="w-4 h-4 text-black" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">My Journal</h1>
          </div>
          <p className="text-xs font-semibold text-black/65 mt-1">
            Capture daily life, thoughts, lessons, and milestones. Kia reads only entries marked AI Visible ({aiAccessibleCount}/{entries.length}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveView('journal')}
            className={`px-3 py-1.5 border-2 border-black rounded-xl text-xs font-black uppercase ${
              activeView === 'journal' ? 'bg-[#f5d34e]' : 'bg-[#fdfbf4] hover:bg-gray-100'
            }`}
          >
            Entries
          </button>
          <button
            type="button"
            onClick={() => setActiveView('timeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-black rounded-xl text-xs font-black uppercase ${
              activeView === 'timeline' ? 'bg-[#b9dcff]' : 'bg-[#fdfbf4] hover:bg-gray-100'
            }`}
          >
            <FiClock className="w-3.5 h-3.5" />
            Life Timeline
          </button>
          {activeView === 'journal' && (
            <button
              type="button"
              onClick={() => {
                setDraft(emptyDraft());
                setPreviewMarkdown(false);
                setShowEditor((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border-2 border-black rounded-xl bg-[#9fd3b2] hover:bg-emerald-300 text-xs font-black uppercase shadow-[3px_3px_0px_#000]"
            >
              <FiPlus className="w-4 h-4" />
              New Entry
            </button>
          )}
        </div>
      </header>

      {!schemaReady && (
        <div className="border-2 border-black rounded-xl bg-amber-100 px-4 py-3 text-xs font-bold">
          Journal database tables are not created yet. Run <code>life_context_schema.sql</code> in your Supabase SQL Editor to enable saving and search.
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

      {activeView === 'journal' ? (
        <>
          {/* Entry Editor */}
          {showEditor && (
            <form
              onSubmit={handleSaveEntry}
              className="border-2 border-black rounded-2xl bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#000] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-3">
                <h2 className="text-sm font-black uppercase tracking-wider">
                  {draft.id ? 'Edit Journal Entry' : 'Write New Entry'}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, entry_type: 'freewrite' }))}
                    className={`px-2.5 py-1 border-2 border-black rounded-lg text-[11px] font-black uppercase ${
                      draft.entry_type === 'freewrite' ? 'bg-[#f5d34e]' : 'bg-white'
                    }`}
                  >
                    Freewrite
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, entry_type: 'reflection' }))}
                    className={`px-2.5 py-1 border-2 border-black rounded-lg text-[11px] font-black uppercase ${
                      draft.entry_type === 'reflection' ? 'bg-[#b9dcff]' : 'bg-white'
                    }`}
                  >
                    Daily Reflection
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEditor(false)}
                    className="p-1.5 border-2 border-black rounded-lg bg-white hover:bg-gray-100"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Entry title..."
                  className="sm:col-span-2 border-2 border-black rounded-xl px-3 py-2 text-sm font-bold bg-[#fdfbf4]"
                  required
                />
                <input
                  type="date"
                  value={draft.entry_date}
                  onChange={(e) => setDraft((p) => ({ ...p, entry_date: e.target.value }))}
                  className="border-2 border-black rounded-xl px-3 py-2 text-xs font-bold bg-[#fdfbf4]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={draft.mood}
                  onChange={(e) => setDraft((p) => ({ ...p, mood: e.target.value }))}
                  className="border-2 border-black rounded-xl px-3 py-2 text-xs font-bold bg-white"
                >
                  <option value="">Mood (optional)</option>
                  {MOODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={draft.tagsText}
                  onChange={(e) => setDraft((p) => ({ ...p, tagsText: e.target.value }))}
                  placeholder="Tags (comma-separated, e.g. coding, win, travel)"
                  className="sm:col-span-2 border-2 border-black rounded-xl px-3 py-2 text-xs font-semibold bg-[#fdfbf4]"
                />
              </div>

              {draft.entry_type === 'reflection' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 border-2 border-black rounded-xl bg-[#fdfbf4]">
                  {REFLECTION_FIELDS.map((rf) => (
                    <label key={rf.key} className="block space-y-1">
                      <span className="text-[11px] font-black uppercase text-black/75">
                        {rf.label}
                      </span>
                      <textarea
                        rows={2}
                        value={draft.reflection_data?.[rf.key] || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            reflection_data: {
                              ...p.reflection_data,
                              [rf.key]: e.target.value,
                            },
                          }))
                        }
                        placeholder="Write your reflection..."
                        className="w-full border-2 border-black rounded-lg px-2.5 py-1.5 text-xs bg-white resize-y"
                      />
                    </label>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => appendMarkdownSnippet('## Heading')}
                      className="px-2 py-0.5 border border-black rounded bg-[#fdfbf4] text-[10px] font-bold"
                    >
                      ## Heading
                    </button>
                    <button
                      type="button"
                      onClick={() => appendMarkdownSnippet('- Key point')}
                      className="px-2 py-0.5 border border-black rounded bg-[#fdfbf4] text-[10px] font-bold"
                    >
                      • List
                    </button>
                    <button
                      type="button"
                      onClick={() => appendMarkdownSnippet('> Highlight')}
                      className="px-2 py-0.5 border border-black rounded bg-[#fdfbf4] text-[10px] font-bold"
                    >
                      &gt; Quote
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewMarkdown((p) => !p)}
                    className="px-2.5 py-0.5 border border-black rounded bg-white text-[10px] font-black uppercase"
                  >
                    {previewMarkdown ? 'Edit Markdown' : 'Preview'}
                  </button>
                </div>

                {previewMarkdown ? (
                  <div className="min-h-[160px] border-2 border-black rounded-xl p-3 bg-[#fdfbf4] text-xs space-y-1">
                    {renderFormattedText(draft.content)}
                  </div>
                ) : (
                  <textarea
                    rows={6}
                    value={draft.content}
                    onChange={(e) => setDraft((p) => ({ ...p, content: e.target.value }))}
                    placeholder="Write freely in Markdown or plain text — what happened today, ideas, experiences, things you want to remember..."
                    className="w-full border-2 border-black rounded-xl p-3 text-xs leading-relaxed bg-[#fdfbf4] resize-y"
                  />
                )}
              </div>

              {/* Image Attachments & AI Permission */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-black rounded-xl bg-white hover:bg-[#e8eef9] text-xs font-bold cursor-pointer">
                    <FiImage className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading…' : 'Attach Image'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleUploadImage}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({ ...p, ai_accessible: !p.ai_accessible }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-black rounded-xl text-xs font-bold ${
                      draft.ai_accessible
                        ? 'bg-[#9fd3b2] text-black'
                        : 'bg-gray-100 text-black/70'
                    }`}
                  >
                    {draft.ai_accessible ? (
                      <FiEye className="w-3.5 h-3.5" />
                    ) : (
                      <FiEyeOff className="w-3.5 h-3.5" />
                    )}
                    {draft.ai_accessible ? 'Kia Can Access' : 'Private (No AI)'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 border-2 border-black rounded-xl bg-[#f5d34e] hover:bg-[#efc932] text-xs font-black uppercase shadow-[3px_3px_0px_#000] disabled:opacity-50"
                >
                  {saving ? 'Saving…' : draft.id ? 'Update Entry' : 'Save Entry'}
                </button>
              </div>

              {draft.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {draft.attachments.map((att, idx) => (
                    <div
                      key={att.path || idx}
                      className="relative border-2 border-black rounded-xl overflow-hidden bg-[#fdfbf4] w-24 h-24"
                    >
                      {att.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={att.url}
                          alt={att.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="p-2 text-[10px] font-bold truncate">{att.name}</div>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            attachments: p.attachments.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute top-1 right-1 p-0.5 rounded bg-white border border-black"
                        title="Remove attachment"
                      >
                        <FiX className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>
          )}

          {/* Search & Filters */}
          <div className="border-2 border-black rounded-2xl bg-white p-3 shadow-[4px_4px_0px_#000] flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <FiSearch className="w-3.5 h-3.5 text-black/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search journal entries..."
                className="w-full border-2 border-black rounded-xl pl-8 pr-3 py-1.5 text-xs font-semibold bg-[#fdfbf4]"
              />
            </div>

            <select
              value={moodFilter}
              onChange={(e) => setMoodFilter(e.target.value)}
              className="border-2 border-black rounded-xl px-2.5 py-1.5 text-xs font-bold bg-white"
            >
              <option value="">All Moods</option>
              {MOODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="border-2 border-black rounded-xl px-2.5 py-1.5 text-xs font-bold bg-white"
            >
              <option value="">All Tags</option>
              {allTags.map((t) => (
                <option key={t.id} value={t.name}>
                  #{t.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setAiOnlyFilter((p) => !p)}
              className={`px-3 py-1.5 border-2 border-black rounded-xl text-xs font-bold ${
                aiOnlyFilter ? 'bg-[#9fd3b2]' : 'bg-[#fdfbf4]'
              }`}
            >
              AI Visible Only
            </button>
          </div>

          {/* Entries Feed */}
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs font-bold text-black/60 gap-2">
              <FiLoader className="w-4 h-4 animate-spin" />
              <span>Loading your journal…</span>
            </div>
          ) : entries.length === 0 ? (
            <div className="border-2 border-black rounded-2xl bg-white p-8 text-center shadow-[4px_4px_0px_#000] space-y-2">
              <p className="text-sm font-black">No journal entries yet</p>
              <p className="text-xs font-semibold text-black/60">
                Start documenting your day, achievements, lessons, and future ideas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {entries.map((entry) => (
                <article
                  key={entry.id}
                  className="border-2 border-black rounded-2xl bg-white p-4 shadow-[4px_4px_0px_#000] space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-black bg-[#f5d34e]">
                          <FiCalendar className="w-3 h-3" />
                          {formatDateLabel(entry.entry_date)}
                        </span>
                        {entry.entry_type === 'reflection' && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-black bg-[#b9dcff]">
                            Daily Reflection
                          </span>
                        )}
                        {entry.mood && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-black bg-pink-100">
                            {entry.mood}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-black text-black">{entry.title}</h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleAiAccess(entry)}
                        title={
                          entry.ai_accessible
                            ? 'Kia can use this entry as context (click to make private)'
                            : 'Private from Kia (click to allow AI context)'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 border border-black rounded-lg text-[10px] font-black uppercase ${
                          entry.ai_accessible
                            ? 'bg-[#9fd3b2] text-black'
                            : 'bg-gray-100 text-black/65'
                        }`}
                      >
                        {entry.ai_accessible ? (
                          <FiEye className="w-3 h-3" />
                        ) : (
                          <FiEyeOff className="w-3 h-3" />
                        )}
                        {entry.ai_accessible ? 'AI Visible' : 'Private'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEditEntry(entry)}
                        className="p-1.5 border border-black rounded-lg bg-[#fdfbf4] hover:bg-[#f5d34e]"
                        title="Edit"
                      >
                        <FiEdit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(entry.id)}
                        className="p-1.5 border border-black rounded-lg bg-white hover:bg-rose-100 text-rose-600"
                        title="Delete"
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {entry.content && (
                    <div className="text-xs leading-relaxed space-y-0.5">
                      {renderFormattedText(entry.content)}
                    </div>
                  )}

                  {entry.reflection_data &&
                    Object.values(entry.reflection_data).some((v) => v && v.trim()) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {REFLECTION_FIELDS.filter((rf) =>
                          entry.reflection_data?.[rf.key]?.trim()
                        ).map((rf) => (
                          <div
                            key={rf.key}
                            className="border border-black/25 rounded-xl bg-[#fdfbf4] p-2.5 text-xs"
                          >
                            <p className="text-[10px] font-black uppercase text-black/60 mb-0.5">
                              {rf.label}
                            </p>
                            <p className="font-medium text-black/85 whitespace-pre-wrap">
                              {entry.reflection_data[rf.key]}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                  {Array.isArray(entry.attachments) && entry.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {entry.attachments.map((att, idx) =>
                        att.url ? (
                          <a
                            key={att.path || idx}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block border-2 border-black rounded-xl overflow-hidden w-28 h-24 bg-[#fdfbf4]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={att.url}
                              alt={att.name}
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ) : null
                      )}
                    </div>
                  )}

                  {Array.isArray(entry.tags) && entry.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {entry.tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTagFilter(t === tagFilter ? '' : t)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-black/30 bg-[#e8eef9] text-[10px] font-bold"
                        >
                          <FiTag className="w-2.5 h-2.5" />
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Chronological Life Timeline */
        <section className="space-y-3">
          <div className="border-2 border-black rounded-2xl bg-white p-3 shadow-[4px_4px_0px_#000] flex flex-wrap items-center gap-2">
            <select
              value={timelineYear}
              onChange={(e) => setTimelineYear(e.target.value)}
              className="border-2 border-black rounded-xl px-3 py-1.5 text-xs font-bold bg-[#fdfbf4]"
            >
              <option value="">All Years</option>
              {timelineYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={timelineCategory}
              onChange={(e) => setTimelineCategory(e.target.value)}
              className="border-2 border-black rounded-xl px-3 py-1.5 text-xs font-bold bg-[#fdfbf4]"
            >
              {TIMELINE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {loadingTimeline ? (
            <div className="flex items-center justify-center py-10 text-xs font-bold text-black/60 gap-2">
              <FiLoader className="w-4 h-4 animate-spin" />
              <span>Building timeline…</span>
            </div>
          ) : timelineItems.length === 0 ? (
            <div className="border-2 border-black rounded-2xl bg-white p-8 text-center shadow-[4px_4px_0px_#000] text-xs font-bold text-black/60">
              No timeline milestones match these filters yet.
            </div>
          ) : (
            <div className="relative pl-6 space-y-3 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-black">
              {timelineItems.map((item) => (
                <div
                  key={item.id}
                  className="relative border-2 border-black rounded-2xl bg-white p-3.5 shadow-[4px_4px_0px_#000]"
                >
                  <span className="absolute -left-[22px] top-4 w-3.5 h-3.5 rounded-full border-2 border-black bg-[#f5d34e]" />
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#f5d34e] border border-black">
                      {item.date || 'Undated'}
                    </span>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#e8eef9] border border-black/30">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-black">{item.title}</h3>
                  {item.summary && (
                    <p className="text-xs font-medium text-black/75 mt-1">{item.summary}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
