'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { buildSafeCompanionResponse } from '@/lib/companion/schema';

const PROACTIVE_PREF_KEY = 'hiyori_proactive_enabled_v1';
const PROACTIVE_GREETED_KEY = 'hiyori_session_greeted_v1';
const ACTIVE_CONV_STORAGE_KEY = 'hiyori_active_conversation_id_v1';
const AI_MODE_STORAGE_KEY = 'kia_ai_mode_v1';

function mapMessageRow(m) {
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    emotion: m.emotion || 'neutral',
    gesture: m.gesture || 'idle',
    voiceStyle: m.voice_style || 'calm',
    action: m.action_payload || null,
    createdAt: m.created_at,
  };
}

export function useCompanion({
  userId,
  onUserMessageSent,
  onAssistantResponse,
  onTasksMutated,
} = {}) {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversationTitle, setConversationTitle] = useState('Chat with Kia');
  const [conversationSummary, setConversationSummary] = useState('');
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  const [memories, setMemories] = useState([]);
  const [kiaMemories, setKiaMemories] = useState([]);
  const [memoryNotice, setMemoryNotice] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [proactiveEnabled, setProactiveEnabled] = useState(true);
  const [contextSummary, setContextSummary] = useState(null);
  const [aiMode, setAiModeState] = useState('auto');
  const [aiStatus, setAiStatus] = useState(null);
  const [activeAiMeta, setActiveAiMeta] = useState(null);

  const inFlightRef = useRef(false);
  const responseCbRef = useRef(onAssistantResponse);
  const userSentCbRef = useRef(onUserMessageSent);
  const mutatedCbRef = useRef(onTasksMutated);
  const messagesRef = useRef(messages);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    responseCbRef.current = onAssistantResponse;
  }, [onAssistantResponse]);

  useEffect(() => {
    userSentCbRef.current = onUserMessageSent;
  }, [onUserMessageSent]);

  useEffect(() => {
    mutatedCbRef.current = onTasksMutated;
  }, [onTasksMutated]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(PROACTIVE_PREF_KEY);
      if (saved !== null) {
        setProactiveEnabled(saved === 'true');
      }
      const savedMode = window.localStorage.getItem(AI_MODE_STORAGE_KEY);
      if (savedMode === 'auto' || savedMode === 'online' || savedMode === 'offline') {
        setAiModeState(savedMode);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const showMemoryNotice = useCallback((text) => {
    setMemoryNotice(text);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setMemoryNotice(''), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const toggleProactive = useCallback(() => {
    setProactiveEnabled((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(PROACTIVE_PREF_KEY, String(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  }, []);

  const setAiMode = useCallback((nextMode) => {
    const valid =
      nextMode === 'online' || nextMode === 'offline' || nextMode === 'auto'
        ? nextMode
        : 'auto';
    setAiModeState(valid);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(AI_MODE_STORAGE_KEY, valid);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const getToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  }, []);

  const refreshAiStatus = useCallback(async () => {
    if (!userId) return null;
    try {
      const token = await getToken();
      if (!token) return null;
      const res = await fetch('/api/companion/ai-status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = await res.json();
      setAiStatus(data);
      return data;
    } catch {
      return null;
    }
  }, [userId, getToken]);

  const persistActiveConvId = useCallback((id) => {
    if (typeof window === 'undefined' || !id) return;
    try {
      window.localStorage.setItem(ACTIVE_CONV_STORAGE_KEY, id);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadCompanionState = useCallback(
    async (explicitConvId = null) => {
      if (!userId) {
        setMessages([]);
        setConversations([]);
        setMemories([]);
        setConversationId(null);
        return;
      }

      setIsLoadingHistory(true);
      setError('');
      try {
        const token = await getToken();
        if (!token) return;

        let targetConvId = explicitConvId;
        if (!targetConvId && typeof window !== 'undefined') {
          targetConvId = window.localStorage.getItem(ACTIVE_CONV_STORAGE_KEY);
        }

        const qs = new URLSearchParams({ limit: '20' });
        if (targetConvId) qs.set('conversationId', targetConvId);

        const res = await fetch(`/api/companion/chat?${qs.toString()}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          throw new Error('Failed to load companion state');
        }

        const data = await res.json();
        if (data.conversationId) {
          setConversationId(data.conversationId);
          persistActiveConvId(data.conversationId);
        } else {
          setConversationId(null);
        }

        setConversationTitle(data.conversationTitle || 'Chat with Kia');
        setConversationSummary(data.summary || '');
        setConversations(Array.isArray(data.conversations) ? data.conversations : []);
        setHasMoreMessages(Boolean(data.hasMore));
        setMemories(Array.isArray(data.memories) ? data.memories : []);
        setKiaMemories(Array.isArray(data.kiaMemories) ? data.kiaMemories : []);
        setContextSummary(data.contextSummary || null);
        if (data.aiStatus) {
          setAiStatus(data.aiStatus);
        }

        const loadedMessages = (data.messages || []).map(mapMessageRow);
        setMessages(loadedMessages);

        // Gentle proactive greeting once per session
        if (
          !explicitConvId &&
          proactiveEnabled &&
          typeof window !== 'undefined' &&
          !window.sessionStorage.getItem(PROACTIVE_GREETED_KEY)
        ) {
          window.sessionStorage.setItem(PROACTIVE_GREETED_KEY, '1');
          const stats = data.contextSummary?.stats;
          if (stats) {
            let greeting = null;
            if (stats.overdueCount > 0) {
              greeting = buildSafeCompanionResponse({
                reply: `Hey! You've got ${stats.overdueCount} overdue task${
                  stats.overdueCount > 1 ? 's' : ''
                } hanging around. Want to tackle one together, or just talk first?`,
                emotion: 'worried',
                intensity: 0.7,
                gesture: 'head_tilt',
                voiceStyle: 'concerned',
              });
            } else if (stats.pendingCount === 0 && stats.completedTodayCount > 0) {
              greeting = buildSafeCompanionResponse({
                reply: `Wait — you cleared everything for today?! That's ${stats.completedTodayCount} done! I'm proud of you.`,
                emotion: 'excited',
                intensity: 0.85,
                gesture: 'bounce',
                voiceStyle: 'cheerful',
              });
            } else if (loadedMessages.length === 0) {
              greeting = buildSafeCompanionResponse({
                reply: `Hey! I'm glad you opened this up. How's your day going so far?`,
                emotion: 'happy',
                intensity: 0.65,
                gesture: 'wave',
                voiceStyle: 'cheerful',
              });
            }

            if (greeting) {
              setMessages((prev) => [
                ...prev,
                {
                  id: `proactive-${Date.now()}`,
                  role: 'assistant',
                  content: greeting.reply,
                  emotion: greeting.emotion,
                  gesture: greeting.gesture,
                  voiceStyle: greeting.voiceStyle,
                  createdAt: new Date().toISOString(),
                  proactive: true,
                },
              ]);
              if (responseCbRef.current) {
                responseCbRef.current(greeting, { silent: true });
              }
            }
          }
        }
      } catch (err) {
        setError(err?.message || 'Unable to load companion.');
      } finally {
        setIsLoadingHistory(false);
      }
    },
    [userId, getToken, persistActiveConvId, proactiveEnabled]
  );

  useEffect(() => {
    loadCompanionState();
  }, [loadCompanionState]);

  const loadOlderMessages = useCallback(async () => {
    if (!userId || !conversationId || !hasMoreMessages || isLoadingOlder) return;
    const oldest = messagesRef.current.find((m) => m.createdAt && !String(m.id).startsWith('proactive-'));
    if (!oldest?.createdAt) return;

    setIsLoadingOlder(true);
    try {
      const token = await getToken();
      const qs = new URLSearchParams({
        conversationId,
        before: oldest.createdAt,
        limit: '20',
      });
      const res = await fetch(`/api/companion/chat?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const older = (data.messages || []).map(mapMessageRow);
      setHasMoreMessages(Boolean(data.hasMore));
      if (older.length > 0) {
        setMessages((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueOlder = older.filter((o) => !existingIds.has(o.id));
          return [...uniqueOlder, ...prev];
        });
      }
    } finally {
      setIsLoadingOlder(false);
    }
  }, [userId, conversationId, hasMoreMessages, isLoadingOlder, getToken]);

  const loadConversation = useCallback(
    async (targetConversationId) => {
      if (!targetConversationId) return;
      setPendingAction(null);
      await loadCompanionState(targetConversationId);
    },
    [loadCompanionState]
  );

  const startNewConversation = useCallback(async () => {
    if (!userId || inFlightRef.current) return null;
    setError('');
    setPendingAction(null);

    try {
      const token = await getToken();
      const res = await fetch('/api/companion/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: 'Chat with Kia',
          finalizeConversationId: conversationId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start a new conversation.');

      const conv = data.conversation;
      setConversationId(conv.id);
      persistActiveConvId(conv.id);
      setConversationTitle(conv.title);
      setConversationSummary('');
      setHasMoreMessages(false);
      setMessages([]);
      setConversations((prev) => [conv, ...prev.filter((c) => c.id !== conv.id)]);
      return conv;
    } catch (err) {
      setError(err?.message || 'Could not start a new conversation.');
      return null;
    }
  }, [userId, conversationId, getToken, persistActiveConvId]);

  const clearCurrentConversation = useCallback(async () => {
    if (!userId || !conversationId) {
      setMessages([]);
      return;
    }
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/companion/conversations?mode=clear&id=${encodeURIComponent(conversationId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) throw new Error('Failed to clear conversation.');

      setMessages([]);
      setConversationSummary('');
      setHasMoreMessages(false);
      setConversationTitle('Chat with Kia');
      setPendingAction(null);
    } catch (err) {
      setError(err?.message || 'Could not clear conversation.');
    }
  }, [userId, conversationId, getToken]);

  const deleteConversationById = useCallback(
    async (targetId) => {
      if (!userId || !targetId) return;
      try {
        const token = await getToken();
        const res = await fetch(
          `/api/companion/conversations?mode=delete&id=${encodeURIComponent(targetId)}`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!res.ok) throw new Error('Failed to delete conversation.');

        const remaining = conversations.filter((c) => c.id !== targetId);
        setConversations(remaining);

        if (targetId === conversationId) {
          if (remaining.length > 0) {
            await loadCompanionState(remaining[0].id);
          } else {
            await startNewConversation();
          }
        }
      } catch (err) {
        setError(err?.message || 'Could not delete conversation.');
      }
    },
    [userId, conversationId, conversations, getToken, loadCompanionState, startNewConversation]
  );

  // Listen to productivity events from existing Todo/Today/Dashboard pages
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleTaskEvent = (event) => {
      if (!proactiveEnabled) return;
      const detail = event?.detail || {};
      let reaction = null;

      if (detail.type === 'all_completed') {
        reaction = buildSafeCompanionResponse({
          reply: "Wait, seriously? You finished everything?! Now I'm actually proud of you!",
          emotion: 'excited',
          intensity: 0.9,
          gesture: 'bounce',
          voiceStyle: 'cheerful',
        });
      } else if (detail.type === 'task_completed' && detail.title) {
        reaction = buildSafeCompanionResponse({
          reply: `Nice! "${detail.title}" is checked off. Keep that momentum going~`,
          emotion: 'happy',
          intensity: 0.78,
          gesture: 'nod',
          voiceStyle: 'cheerful',
        });
      }

      if (reaction) {
        setMessages((prev) => [
          ...prev,
          {
            id: `event-${Date.now()}`,
            role: 'assistant',
            content: reaction.reply,
            emotion: reaction.emotion,
            gesture: reaction.gesture,
            voiceStyle: reaction.voiceStyle,
            createdAt: new Date().toISOString(),
            proactive: true,
          },
        ]);
        if (responseCbRef.current) {
          responseCbRef.current(reaction, { silent: true });
        }
      }
    };

    window.addEventListener('hiyori:task-event', handleTaskEvent);
    return () => window.removeEventListener('hiyori:task-event', handleTaskEvent);
  }, [proactiveEnabled]);

  const sendMessage = useCallback(
    async (rawText, options = {}) => {
      const text = String(rawText || '').trim();
      if (!text || inFlightRef.current || !userId) return null;

      inFlightRef.current = true;
      setIsThinking(true);
      setError('');
      setWarning('');

      if (userSentCbRef.current) {
        userSentCbRef.current(text);
      }

      const optimisticId = `user-${Date.now()}`;
      const userEntry = {
        id: optimisticId,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userEntry]);

      try {
        const token = await getToken();
        if (!token) {
          throw new Error('Please log in to chat with Hiyori.');
        }

        const localHistory = messagesRef.current.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch('/api/companion/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: text,
            conversationId,
            localHistory,
            proactiveHint: options.proactiveHint,
            aiMode,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Companion request failed.');
        }

        if (data.conversationId) {
          setConversationId(data.conversationId);
          persistActiveConvId(data.conversationId);
        }
        if (typeof data.summary === 'string') {
          setConversationSummary(data.summary);
        }
        if (data.warning) {
          setWarning(data.warning);
        }
        if (data.aiProvider) {
          setActiveAiMeta({
            provider: data.aiProvider,
            model: data.aiModel || null,
            fallbackReason: data.fallbackReason || null,
          });
        }

        const aiResponse = buildSafeCompanionResponse(data.response || {});
        const savedAssistant = data.savedMessages?.[1];

        const assistantEntry = {
          id: savedAssistant?.id || `assistant-${Date.now()}`,
          role: 'assistant',
          content: aiResponse.reply,
          emotion: aiResponse.emotion,
          intensity: aiResponse.intensity,
          gesture: aiResponse.gesture,
          voiceStyle: aiResponse.voiceStyle,
          action: aiResponse.action,
          executedActions: data.executedActions || [],
          createdAt: savedAssistant?.created_at || new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantEntry]);

        if (aiResponse.action?.requiresConfirmation && aiResponse.action?.taskId) {
          setPendingAction(aiResponse.action);
        }

        if (Array.isArray(data.memoryEvents) && data.memoryEvents.length > 0) {
          const savedEvt = data.memoryEvents.find((e) => e.type === 'saved');
          const forgotEvt = data.memoryEvents.find((e) => e.type === 'forgotten');
          if (savedEvt?.memory?.content) {
            showMemoryNotice(`Memory saved: "${savedEvt.memory.content}"`);
          } else if (forgotEvt) {
            showMemoryNotice(`Removed ${forgotEvt.deletedCount} saved memory item(s).`);
          }
        }

        if (Array.isArray(data.newlySavedMemories) && data.newlySavedMemories.length > 0) {
          setMemories((prev) => {
            const byId = new Map(prev.map((m) => [m.id, m]));
            data.newlySavedMemories.forEach((m) => byId.set(m.id, m));
            return Array.from(byId.values());
          });
        }

        if (Array.isArray(data.newlySuggestedMemories) && data.newlySuggestedMemories.length > 0) {
          setKiaMemories((prev) => {
            const byId = new Map(prev.map((m) => [m.id, m]));
            data.newlySuggestedMemories.forEach((m) => byId.set(m.id, m));
            return Array.from(byId.values());
          });
          showMemoryNotice(
            `Kia suggested ${data.newlySuggestedMemories.length} new memory item(s) for approval.`
          );
        }

        if (data.memoryEvents?.some((e) => e.type === 'forgotten')) {
          refreshMemories();
        }

        if (data.taskUpdated) {
          if (mutatedCbRef.current) mutatedCbRef.current();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('hiyori:tasks-mutated'));
          }
        }

        if (responseCbRef.current) {
          responseCbRef.current(aiResponse, { silent: Boolean(options.silent) });
        }

        return aiResponse;
      } catch (err) {
        const msg = err?.message || 'Unable to reach Hiyori right now.';
        setError(msg);
        const fallback = buildSafeCompanionResponse({
          reply: `Something went wrong on my end (${msg}). Give me a second and try again.`,
          emotion: 'worried',
          intensity: 0.7,
          gesture: 'head_tilt',
          voiceStyle: 'concerned',
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: fallback.reply,
            emotion: fallback.emotion,
            gesture: fallback.gesture,
            voiceStyle: fallback.voiceStyle,
            createdAt: new Date().toISOString(),
          },
        ]);
        if (responseCbRef.current) {
          responseCbRef.current(fallback, { silent: true });
        }
        return null;
      } finally {
        inFlightRef.current = false;
        setIsThinking(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, conversationId, aiMode, getToken, persistActiveConvId, showMemoryNotice]
  );

  const confirmPendingAction = useCallback(async () => {
    if (!pendingAction?.taskId) return;
    try {
      const token = await getToken();
      const res = await fetch('/api/companion/confirm-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          actionType: 'confirm_delete_task',
          taskId: pendingAction.taskId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Confirmation failed');

      setPendingAction(null);
      const confirmationReply = buildSafeCompanionResponse({
        reply: `Done — I deleted "${data.task?.title || pendingAction.taskTitle}" for you.`,
        emotion: 'neutral',
        intensity: 0.65,
        gesture: 'nod',
        voiceStyle: 'calm',
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `confirm-${Date.now()}`,
          role: 'assistant',
          content: confirmationReply.reply,
          emotion: confirmationReply.emotion,
          gesture: confirmationReply.gesture,
          voiceStyle: confirmationReply.voiceStyle,
          createdAt: new Date().toISOString(),
        },
      ]);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hiyori:tasks-mutated'));
      }
      if (responseCbRef.current) {
        responseCbRef.current(confirmationReply, { silent: false });
      }
    } catch (err) {
      setError(err?.message || 'Could not confirm action.');
    }
  }, [pendingAction, getToken]);

  const cancelPendingAction = useCallback(() => {
    setPendingAction(null);
    const cancelReply = buildSafeCompanionResponse({
      reply: 'Got it, I left that task untouched.',
      emotion: 'neutral',
      intensity: 0.6,
      gesture: 'nod',
      voiceStyle: 'calm',
    });
    setMessages((prev) => [
      ...prev,
      {
        id: `cancel-${Date.now()}`,
        role: 'assistant',
        content: cancelReply.reply,
        emotion: cancelReply.emotion,
        gesture: cancelReply.gesture,
        voiceStyle: cancelReply.voiceStyle,
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const refreshMemories = useCallback(
    async (search = '', category = '') => {
      if (!userId) return;
      try {
        const token = await getToken();
        const qs = new URLSearchParams();
        if (search) qs.set('q', search);
        if (category) qs.set('category', category);
        const res = await fetch(`/api/companion/memories?${qs.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        setMemories(Array.isArray(data.memories) ? data.memories : []);
      } catch {
        // Ignore refresh errors
      }
    },
    [userId, getToken]
  );

  const addMemory = useCallback(
    async ({ content, category = 'other', memory_type = 'profile', importance = 4 }) => {
      if (!userId || !String(content || '').trim()) return null;
      try {
        const token = await getToken();
        const res = await fetch('/api/companion/memories', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content, category, memory_type, importance }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to save memory.');
        if (data.memory) {
          setMemories((prev) => [data.memory, ...prev.filter((m) => m.id !== data.memory.id)]);
          showMemoryNotice(`Memory saved: "${data.memory.content}"`);
        }
        return data.memory;
      } catch (err) {
        setError(err?.message || 'Unable to save memory.');
        return null;
      }
    },
    [userId, getToken, showMemoryNotice]
  );

  const editMemory = useCallback(
    async (id, patch) => {
      if (!userId || !id) return null;
      try {
        const token = await getToken();
        const res = await fetch('/api/companion/memories', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id, ...patch }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update memory.');
        if (data.memory) {
          setMemories((prev) => prev.map((m) => (m.id === id ? data.memory : m)));
        }
        return data.memory;
      } catch (err) {
        setError(err?.message || 'Unable to update memory.');
        return null;
      }
    },
    [userId, getToken]
  );

  const deleteUserMemory = useCallback(
    async (memoryId) => {
      if (!userId || !memoryId) return;
      try {
        const token = await getToken();
        const res = await fetch(`/api/companion/memories?id=${encodeURIComponent(memoryId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to delete memory');
        setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      } catch (err) {
        setError(err?.message || 'Unable to delete memory.');
      }
    },
    [userId, getToken]
  );

  const refreshKiaMemories = useCallback(async () => {
    if (!userId) return;
    try {
      const token = await getToken();
      const res = await fetch('/api/kia-memory', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setKiaMemories(Array.isArray(data.memories) ? data.memories : []);
    } catch {
      // Ignore refresh errors
    }
  }, [userId, getToken]);

  const updateKiaMemoryStatus = useCallback(
    async (id, patch) => {
      if (!userId || !id) return null;
      try {
        const token = await getToken();
        const res = await fetch('/api/kia-memory', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id, ...patch }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update Kia memory.');
        if (data.memory) {
          setKiaMemories((prev) => prev.map((m) => (m.id === id ? data.memory : m)));
          if (patch.status === 'approved') {
            showMemoryNotice('Approved memory saved for Kia.');
          }
        }
        return data.memory;
      } catch (err) {
        setError(err?.message || 'Unable to update Kia memory.');
        return null;
      }
    },
    [userId, getToken, showMemoryNotice]
  );

  const deleteKiaMemoryItem = useCallback(
    async (id) => {
      if (!userId || !id) return;
      try {
        const token = await getToken();
        const res = await fetch(`/api/kia-memory?id=${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to delete Kia memory');
        setKiaMemories((prev) => prev.filter((m) => m.id !== id));
      } catch (err) {
        setError(err?.message || 'Unable to delete Kia memory.');
      }
    },
    [userId, getToken]
  );

  return {
    messages,
    conversations,
    conversationId,
    conversationTitle,
    conversationSummary,
    hasMoreMessages,
    isLoadingOlder,
    memories,
    kiaMemories,
    memoryNotice,
    contextSummary,
    isLoadingHistory,
    isThinking,
    error,
    warning,
    pendingAction,
    proactiveEnabled,
    toggleProactive,
    aiMode,
    setAiMode,
    aiStatus,
    activeAiMeta,
    refreshAiStatus,
    sendMessage,
    loadOlderMessages,
    loadConversation,
    startNewConversation,
    clearCurrentConversation,
    deleteConversationById,
    confirmPendingAction,
    cancelPendingAction,
    refreshMemories,
    refreshKiaMemories,
    addMemory,
    editMemory,
    deleteUserMemory,
    updateKiaMemoryStatus,
    deleteKiaMemoryItem,
    reload: loadCompanionState,
  };
}
