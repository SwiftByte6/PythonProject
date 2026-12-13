'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FiCheck,
  FiEdit2,
  FiExternalLink,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiStar,
  FiTrash2,
  FiVolume2,
  FiVolumeX,
  FiX,
} from 'react-icons/fi';

import { MIC_LANGUAGE_OPTIONS } from '@/hooks/useVoiceInput';

const CATEGORY_OPTIONS = [
  'goal',
  'preference',
  'project',
  'personal_event',
  'commitment',
  'recurring_context',
  'other',
];

export default function CompanionSettingsDrawer({
  voice,
  voiceInput,
  proactiveEnabled,
  onToggleProactive,
  memories,
  kiaMemories = [],
  onRefreshMemories,
  onRefreshKiaMemories,
  onAddMemory,
  onEditMemory,
  onDeleteMemory,
  onUpdateKiaMemory,
  onDeleteKiaMemory,
  aiMode = 'auto',
  onChangeAiMode,
  aiStatus = null,
  activeAiMeta = null,
  onRefreshAiStatus,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [newMemoryText, setNewMemoryText] = useState('');
  const [newMemoryCategory, setNewMemoryCategory] = useState('preference');
  const [editingId, setEditingId] = useState(null);
  const [editDraftText, setEditDraftText] = useState('');
  const [editDraftCategory, setEditDraftCategory] = useState('other');
  const [editingSuggestionId, setEditingSuggestionId] = useState(null);
  const [suggestionDraftText, setSuggestionDraftText] = useState('');

  const pendingSuggestions = useMemo(
    () => (kiaMemories || []).filter((m) => m.status === 'pending'),
    [kiaMemories]
  );

  const approvedKiaMemories = useMemo(
    () => (kiaMemories || []).filter((m) => m.status === 'approved'),
    [kiaMemories]
  );

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const combined = [
      ...approvedKiaMemories.map((m) => ({ ...m, _sourceTable: 'kia_memory' })),
      ...memories.map((m) => ({ ...m, _sourceTable: 'companion_memories' })),
    ];
    return combined.filter((m) => {
      if (categoryFilter && m.category !== categoryFilter) return false;
      if (q && !m.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [memories, approvedKiaMemories, searchQuery, categoryFilter]);

  const handleAddMemory = async (e) => {
    e.preventDefault();
    const text = newMemoryText.trim();
    if (!text || !onAddMemory) return;
    const isEpisodic = ['personal_event', 'commitment'].includes(newMemoryCategory);
    await onAddMemory({
      content: text,
      category: newMemoryCategory,
      memory_type: isEpisodic ? 'episodic' : 'profile',
      importance: 4,
    });
    setNewMemoryText('');
  };

  const startEdit = (m) => {
    setEditingId(m.id);
    setEditDraftText(m.content);
    setEditDraftCategory(CATEGORY_OPTIONS.includes(m.category) ? m.category : 'other');
  };

  const saveEdit = async (item) => {
    const text = editDraftText.trim();
    if (!text) return;
    if (item._sourceTable === 'kia_memory') {
      if (onUpdateKiaMemory) {
        await onUpdateKiaMemory(item.id, { content: text, category: editDraftCategory });
      }
    } else if (onEditMemory) {
      await onEditMemory(item.id, { content: text, category: editDraftCategory });
    }
    setEditingId(null);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-4 bg-[#fdfbf4] text-black">
      {/* AI Engine (Online Gemini / Offline Ollama) */}
      <section className="border-2 border-black rounded-xl bg-white p-3 space-y-2.5 shadow-[2px_2px_0px_#000]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider">AI Engine</h3>
            <p className="text-[11px] text-black/60 font-medium">
              Online via Groq (instant) / Gemini, offline locally via Ollama.
            </p>
          </div>
          {onRefreshAiStatus && (
            <button
              type="button"
              onClick={onRefreshAiStatus}
              title="Refresh AI status"
              className="inline-flex items-center gap-1 px-2 py-1 border-2 border-black rounded-lg bg-[#fdfbf4] hover:bg-[#e8eef9] text-[10px] font-bold"
            >
              <FiRefreshCw className="w-3 h-3" />
              Check
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'auto', label: 'Auto' },
            { id: 'online', label: 'Online' },
            { id: 'offline', label: 'Offline' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeAiMode && onChangeAiMode(opt.id)}
              className={`px-2 py-1.5 border-2 border-black rounded-lg text-[10px] font-black transition ${
                aiMode === opt.id
                  ? 'bg-[#f5d34e] text-black'
                  : 'bg-white hover:bg-gray-50 text-black/75'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-1 text-[10px] font-semibold bg-[#fdfbf4] border border-black/20 rounded-lg p-2">
          <div className="flex items-center justify-between">
            <span>Online Primary (Groq)</span>
            <span
              className={`font-black ${
                aiStatus?.groq?.configured ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {aiStatus?.groq?.configured
                ? `Ready (${aiStatus.groq.model})`
                : 'Needs GROQ_API_KEY'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Online Fallback (Gemini)</span>
            <span
              className={`font-black ${
                aiStatus?.gemini?.configured ? 'text-emerald-700' : 'text-black/50'
              }`}
            >
              {aiStatus?.gemini?.configured
                ? `Ready (${aiStatus.gemini.model})`
                : 'Optional (GEMINI_API_KEY)'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Offline Local (Ollama)</span>
            <span
              className={`font-black ${
                aiStatus?.ollama?.reachable && aiStatus?.ollama?.modelReady
                  ? 'text-emerald-700'
                  : aiStatus?.ollama?.reachable
                  ? 'text-amber-700'
                  : 'text-rose-700'
              }`}
            >
              {aiStatus?.ollama?.reachable
                ? aiStatus.ollama.modelReady
                  ? `Ready (${aiStatus.ollama.configuredModel})`
                  : `Pull ${aiStatus.ollama.configuredModel}`
                : 'Server Offline'}
            </span>
          </div>
          {activeAiMeta?.provider && (
            <div className="flex items-center justify-between pt-1 border-t border-black/10 text-black/70">
              <span>Last response</span>
              <span className="font-black uppercase">
                {activeAiMeta.provider}
                {activeAiMeta.model ? ` • ${activeAiMeta.model}` : ''}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Voice Settings */}
      <section className="border-2 border-black rounded-xl bg-white p-3 space-y-2.5 shadow-[2px_2px_0px_#000]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider">Voice & Speech</h3>
            {voice.elevenLabsConfigured && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-purple-100 border border-purple-300 text-purple-800">
                ElevenLabs
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={voice.toggleMute}
            className={`inline-flex items-center gap-1 px-2.5 py-1 border-2 border-black rounded-lg text-[11px] font-bold ${
              voice.muted ? 'bg-rose-100 text-rose-800' : 'bg-[#9fd3b2] text-black'
            }`}
          >
            {voice.muted ? <FiVolumeX className="w-3.5 h-3.5" /> : <FiVolume2 className="w-3.5 h-3.5" />}
            {voice.muted ? 'Muted' : 'Active'}
          </button>
        </div>

        {!voice.supported ? (
          <p className="text-[11px] text-black/65 font-medium">
            Speech playback is unavailable in this browser.
          </p>
        ) : (
          <>
            <label className="block text-[11px] font-bold">
              Kia Voice
              <select
                value={voice.selectedVoiceURI}
                onChange={(e) => voice.setSelectedVoiceURI(e.target.value)}
                className="mt-1 w-full border-2 border-black rounded-lg px-2 py-1 text-xs font-medium bg-white"
              >
                {voice.voices.length === 0 ? (
                  <option value="">Default System Voice</option>
                ) : (
                  voice.voices.map((v) => (
                    <option key={v.key} value={v.key}>
                      {v.label}
                    </option>
                  ))
                )}
              </select>
            </label>

            {voiceInput?.supported && (
              <label className="block text-[11px] font-bold">
                Microphone Language
                <select
                  value={voiceInput.lang}
                  onChange={(e) => voiceInput.setLang(e.target.value)}
                  className="mt-1 w-full border-2 border-black rounded-lg px-2 py-1 text-xs font-medium bg-white"
                >
                  {MIC_LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span>Speaking Speed</span>
                <span>{voice.rate.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.2}
                step={0.05}
                value={voice.rate}
                onChange={(e) => voice.setRate(Number(e.target.value))}
                className="w-full accent-black cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={voice.testVoice}
              disabled={voice.muted}
              className="w-full py-1.5 border-2 border-black rounded-lg bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-45 text-xs font-bold"
            >
              Test Kia&apos;s Voice
            </button>
          </>
        )}
      </section>

      {/* Proactive Behaviour */}
      <section className="border-2 border-black rounded-xl bg-white p-3 space-y-1.5 shadow-[2px_2px_0px_#000]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider">Proactive Check-ins</h3>
            <p className="text-[11px] text-black/60 font-medium">
              Greet on dashboard open and react when you complete tasks.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleProactive}
            className={`px-3 py-1 border-2 border-black rounded-lg text-xs font-bold shrink-0 ${
              proactiveEnabled ? 'bg-[#f5d34e]' : 'bg-gray-100'
            }`}
          >
            {proactiveEnabled ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      {/* Memory Management Interface */}
      <section className="border-2 border-black rounded-xl bg-white p-3 space-y-2.5 shadow-[2px_2px_0px_#000]">
        {/* Quick Links to My Journal & Life Context */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-black/15">
          <span className="text-[10px] font-black uppercase text-black/60">
            Personal Context Sources
          </span>
          <div className="flex gap-1.5">
            <Link
              href="/dashboard/journal"
              className="inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-[#fdfbf4] hover:bg-[#f5d34e] text-[10px] font-bold text-black"
            >
              My Journal <FiExternalLink className="w-2.5 h-2.5" />
            </Link>
            <Link
              href="/dashboard/life-context"
              className="inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-[#fdfbf4] hover:bg-[#b9dcff] text-[10px] font-bold text-black"
            >
              Life Context <FiExternalLink className="w-2.5 h-2.5" />
            </Link>
          </div>
        </div>

        {/* Pending Approval Suggestions */}
        {pendingSuggestions.length > 0 && (
          <div className="border-2 border-black rounded-xl bg-amber-50 p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-900">
                Suggested Memories Pending Approval ({pendingSuggestions.length})
              </span>
            </div>
            <div className="space-y-1.5">
              {pendingSuggestions.map((s) => {
                const isEditingSug = editingSuggestionId === s.id;
                return (
                  <div
                    key={s.id}
                    className="border border-black rounded-lg bg-white p-2 space-y-1.5"
                  >
                    {isEditingSug ? (
                      <div className="space-y-1.5">
                        <textarea
                          rows={2}
                          value={suggestionDraftText}
                          onChange={(e) => setSuggestionDraftText(e.target.value)}
                          className="w-full border border-black rounded p-1 text-[11px] resize-none"
                        />
                        <div className="flex gap-1 justify-end">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!suggestionDraftText.trim() || !onUpdateKiaMemory) return;
                              await onUpdateKiaMemory(s.id, {
                                content: suggestionDraftText.trim(),
                                status: 'approved',
                              });
                              setEditingSuggestionId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-[#9fd3b2] text-[10px] font-bold"
                          >
                            <FiCheck className="w-3 h-3" /> Save &amp; Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSuggestionId(null)}
                            className="px-2 py-0.5 border border-black rounded bg-white text-[10px] font-bold"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-[#f5d34e] border border-black/40">
                            {s.category}
                          </span>
                          <span className="text-[9px] font-bold text-black/55">
                            from {s.sources?.[0]?.source_type || 'conversation'}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-black">{s.content}</p>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateKiaMemory && onUpdateKiaMemory(s.id, { status: 'approved' })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-[#9fd3b2] hover:bg-emerald-300 text-[10px] font-bold"
                          >
                            <FiCheck className="w-3 h-3" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSuggestionId(s.id);
                              setSuggestionDraftText(s.content);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-white hover:bg-gray-100 text-[10px] font-bold"
                          >
                            <FiEdit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateKiaMemory && onUpdateKiaMemory(s.id, { status: 'rejected' })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-rose-100 hover:bg-rose-200 text-rose-800 text-[10px] font-bold ml-auto"
                          >
                            <FiX className="w-3 h-3" /> Reject
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider">
            Approved Memories ({filteredMemories.length}/{memories.length + approvedKiaMemories.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              if (onRefreshMemories) onRefreshMemories();
              if (onRefreshKiaMemories) onRefreshKiaMemories();
            }}
            title="Refresh memories"
            className="p-1 border border-black rounded bg-[#f7f3df] hover:bg-[#f5d34e]"
          >
            <FiRefreshCw className="w-3 h-3" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <FiSearch className="w-3.5 h-3.5 text-black/45 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memories…"
              className="w-full border-2 border-black rounded-lg pl-7 pr-2 py-1 text-[11px] font-medium bg-white"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border-2 border-black rounded-lg px-2 py-1 text-[11px] font-bold bg-white"
          >
            <option value="">All</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Add Memory Manually */}
        <form onSubmit={handleAddMemory} className="flex gap-1.5">
          <input
            type="text"
            value={newMemoryText}
            onChange={(e) => setNewMemoryText(e.target.value)}
            placeholder="Tell Kia something to remember…"
            className="flex-1 min-w-0 border-2 border-black rounded-lg px-2 py-1 text-[11px] font-medium bg-[#fdfbf4]"
          />
          <select
            value={newMemoryCategory}
            onChange={(e) => setNewMemoryCategory(e.target.value)}
            className="border-2 border-black rounded-lg px-1.5 py-1 text-[10px] font-bold bg-white"
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!newMemoryText.trim()}
            title="Save memory"
            className="p-1.5 border-2 border-black rounded-lg bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-40"
          >
            <FiPlus className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Saved Memory List */}
        {filteredMemories.length === 0 ? (
          <p className="text-[11px] text-black/60 font-medium py-2 text-center">
            {memories.length === 0
              ? 'No memories saved yet. Tell Kia about your goals, projects, or preferences!'
              : 'No memories match your search/filter.'}
          </p>
        ) : (
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
            {filteredMemories.map((m) => {
              const isEditing = editingId === m.id;
              const isImportant = (m.importance || 3) >= 5;

              return (
                <div
                  key={m.id}
                  className={`p-2 border rounded-lg ${
                    isImportant
                      ? 'border-amber-500 bg-amber-50/70'
                      : 'border-black/30 bg-[#fdfbf4]'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-1.5">
                      <textarea
                        rows={2}
                        value={editDraftText}
                        onChange={(e) => setEditDraftText(e.target.value)}
                        className="w-full border border-black rounded p-1.5 text-[11px] bg-white resize-none"
                      />
                      <div className="flex items-center gap-1.5">
                        <select
                          value={editDraftCategory}
                          onChange={(e) => setEditDraftCategory(e.target.value)}
                          className="border border-black rounded px-1.5 py-0.5 text-[10px] font-bold bg-white"
                        >
                          {CATEGORY_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => saveEdit(m)}
                          className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-[#9fd3b2] text-[10px] font-bold"
                        >
                          <FiCheck className="w-3 h-3" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 border border-black rounded bg-white text-[10px] font-bold"
                        >
                          <FiX className="w-3 h-3" /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 flex-wrap mb-0.5">
                          <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#e8eef9] border border-black/20">
                            {m.category}
                          </span>
                          <span className="text-[9px] font-bold uppercase text-black/50">
                            {m.memory_type || 'profile'} • imp {m.importance || 3}/5
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-black/85 break-words">
                          {m.content}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const nextImp = isImportant ? 3 : 5;
                            if (m._sourceTable === 'kia_memory') {
                              if (onUpdateKiaMemory) onUpdateKiaMemory(m.id, { importance: nextImp });
                            } else if (onEditMemory) {
                              onEditMemory(m.id, { importance: nextImp });
                            }
                          }}
                          title={isImportant ? 'Unmark important' : 'Mark as important'}
                          className={`p-1 border border-black/30 rounded ${
                            isImportant
                              ? 'bg-[#f5d34e] text-black'
                              : 'bg-white hover:bg-amber-100 text-black/50'
                          }`}
                        >
                          <FiStar className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          title="Edit memory"
                          className="p-1 border border-black/30 rounded bg-white hover:bg-gray-100 text-black/75"
                        >
                          <FiEdit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (m._sourceTable === 'kia_memory') {
                              if (onDeleteKiaMemory) onDeleteKiaMemory(m.id);
                            } else if (onDeleteMemory) {
                              onDeleteMemory(m.id);
                            }
                          }}
                          title="Delete memory"
                          className="p-1 border border-black/30 rounded bg-white hover:bg-rose-100 text-rose-600"
                        >
                          <FiTrash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
