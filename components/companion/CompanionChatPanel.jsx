'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiCheck,
  FiClock,
  FiLoader,
  FiMic,
  FiMicOff,
  FiPlus,
  FiSend,
  FiSquare,
  FiTrash2,
  FiX,
  FiAlertTriangle,
  FiBookmark,
} from 'react-icons/fi';

const QUICK_PROMPTS = [
  'Hey Kia, aaj kya haal hai?',
  'Aaj padhai ka bilkul mann nahi kar raha',
  'What should I work on now?',
  'Remember that I prefer concise answers.',
];

function formatMessageTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function CompanionChatPanel({
  messages,
  conversations = [],
  conversationId,
  hasMoreMessages = false,
  isLoadingOlder = false,
  isLoadingHistory = false,
  isThinking,
  isSpeaking,
  isListening,
  interimTranscript,
  micSupported,
  micError,
  warning,
  error,
  memoryNotice,
  pendingAction,
  onSendMessage,
  onLoadOlder,
  onSelectConversation,
  onNewConversation,
  onClearConversation,
  onDeleteConversation,
  onToggleMic,
  onStopSpeaking,
  onConfirmAction,
  onCancelAction,
  aiMode = 'auto',
  activeAiMeta = null,
  onChangeAiMode,
}) {
  const [input, setInput] = useState('');
  const [showHistoryList, setShowHistoryList] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const scrollContainerRef = useRef(null);
  const scrollEndRef = useRef(null);
  const prevLengthRef = useRef(0);

  // Auto-scroll on new messages appended at the bottom, not when prepending older history
  useEffect(() => {
    const prevLen = prevLengthRef.current;
    prevLengthRef.current = messages.length;
    if (messages.length >= prevLen && !isLoadingOlder) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isThinking, pendingAction, isLoadingOlder]);

  const submitCurrent = async () => {
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitCurrent();
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Conversation Toolbar */}
      <div className="px-3 py-1.5 border-b border-black/15 bg-[#f7f3df] flex items-center justify-between gap-1.5 text-[11px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowHistoryList((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2 py-1 border border-black rounded-lg font-bold transition ${
              showHistoryList ? 'bg-[#b9dcff]' : 'bg-white hover:bg-gray-50'
            }`}
          >
            <FiClock className="w-3 h-3" />
            <span>History ({conversations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowHistoryList(false);
              setConfirmClear(false);
              if (onNewConversation) onNewConversation();
            }}
            className="inline-flex items-center gap-1 px-2 py-1 border border-black rounded-lg font-bold bg-white hover:bg-[#f5d34e] transition"
          >
            <FiPlus className="w-3 h-3" />
            <span>New</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {onChangeAiMode && (
            <select
              aria-label="AI Engine Mode"
              value={aiMode}
              onChange={(e) => onChangeAiMode(e.target.value)}
              title={
                activeAiMeta?.provider
                  ? `Last reply: ${activeAiMeta.provider}${activeAiMeta.model ? ` (${activeAiMeta.model})` : ''}`
                  : 'Choose Auto (Groq/Gemini/Ollama), Online, or Offline'
              }
              className="border border-black rounded-lg px-1.5 py-1 text-[10px] font-black bg-white hover:bg-[#e8eef9] cursor-pointer"
            >
              <option value="auto">Auto (Fast + Fallback)</option>
              <option value="online">Online (Groq / Gemini)</option>
              <option value="offline">Offline (Ollama)</option>
            </select>
          )}

          {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1 px-2 py-1 border border-black/40 rounded-lg font-bold bg-white hover:bg-rose-100 text-black/75 disabled:opacity-35"
          >
            <FiTrash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                if (onClearConversation) onClearConversation();
              }}
              className="px-2 py-0.5 border border-black rounded bg-rose-500 text-white font-bold"
            >
              Confirm Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-2 py-0.5 border border-black rounded bg-white font-bold"
            >
              Cancel
            </button>
          </div>
        )}
        </div>
      </div>

      {/* Previous Conversations Dropdown */}
      {showHistoryList && (
        <div className="max-h-44 overflow-y-auto border-b-2 border-black bg-white p-2 space-y-1">
          {conversations.length === 0 ? (
            <p className="text-[11px] text-black/55 text-center py-2">
              No saved conversations yet.
            </p>
          ) : (
            conversations.map((conv) => {
              const isCurrent = conv.id === conversationId;
              return (
                <div
                  key={conv.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer text-xs ${
                    isCurrent
                      ? 'border-black bg-[#f5d34e] font-bold'
                      : 'border-black/20 bg-[#fdfbf4] hover:bg-[#e8eef9]'
                  }`}
                  onClick={() => {
                    setShowHistoryList(false);
                    if (onSelectConversation) onSelectConversation(conv.id);
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="truncate">{conv.title || 'Chat with Kia'}</p>
                    <p className="text-[10px] text-black/55">
                      {new Date(conv.updated_at).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      • {formatMessageTime(conv.updated_at)}
                    </p>
                  </div>
                  {onDeleteConversation && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(conv.id);
                      }}
                      title="Delete conversation"
                      className="p-1 rounded hover:bg-rose-100 text-rose-600"
                    >
                      <FiTrash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Memory Saved / Warning / Error strip */}
      {memoryNotice && (
        <div className="px-3 py-1.5 bg-purple-50 border-b border-purple-200 text-[11px] font-bold text-purple-800 flex items-center gap-1.5">
          <FiBookmark className="w-3.5 h-3.5 text-purple-600 shrink-0" />
          <span className="truncate">{memoryNotice}</span>
        </div>
      )}

      {(warning || error || micError) && (
        <div className="px-3 py-1.5 bg-amber-50 border-b border-black/15 text-[11px] font-semibold text-amber-900 flex items-center gap-1.5">
          <FiAlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="truncate">{micError || error || warning}</span>
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 bg-[#fdfbf4]"
      >
        {hasMoreMessages && (
          <div className="flex justify-center pb-1">
            <button
              type="button"
              onClick={onLoadOlder}
              disabled={isLoadingOlder}
              className="text-[11px] font-bold border border-black/40 bg-white hover:bg-[#e8eef9] px-3 py-1 rounded-full disabled:opacity-50"
            >
              {isLoadingOlder ? 'Loading earlier…' : 'Load earlier messages'}
            </button>
          </div>
        )}

        {isLoadingHistory && messages.length === 0 && (
          <div className="flex items-center justify-center py-8 text-xs font-bold text-black/50 gap-2">
            <FiLoader className="w-4 h-4 animate-spin" />
            <span>Loading conversation…</span>
          </div>
        )}

        {!isLoadingHistory && messages.length === 0 && !isThinking && (
          <div className="text-center py-4 space-y-2.5">
            <p className="text-xs font-bold text-black/65">
              Talk to Kia naturally — share how your day is going, ask for help, or tell her something to remember.
            </p>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSendMessage(q)}
                  className="text-[11px] font-semibold border border-black/30 bg-white hover:bg-[#f5d34e] px-2.5 py-1 rounded-full transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed border-2 border-black ${
                  isUser
                    ? 'bg-[#b9dcff] text-black font-semibold shadow-[2px_2px_0px_#000]'
                    : 'bg-white text-black font-medium shadow-[2px_2px_0px_#000]'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                {!isUser && msg.action && !msg.action.requiresConfirmation && (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-emerald-100 border border-emerald-400 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                    <FiCheck className="w-3 h-3" />
                    <span>{msg.action.summary}</span>
                  </div>
                )}
              </div>

              <div className="mt-0.5 px-1 flex items-center gap-1.5 text-[10px] font-bold text-black/45">
                {!isUser && msg.emotion && (
                  <span className="uppercase tracking-wider">{msg.emotion}</span>
                )}
                {msg.createdAt && (
                  <span>{formatMessageTime(msg.createdAt)}</span>
                )}
              </div>
            </motion.div>
          );
        })}

        {isThinking && (
          <div className="flex items-start">
            <div className="rounded-xl px-3 py-2 text-xs font-bold bg-white border-2 border-black shadow-[2px_2px_0px_#000] text-black/60 animate-pulse">
              Kia is thinking…
            </div>
          </div>
        )}

        {pendingAction && (
          <div className="rounded-xl border-2 border-black bg-[#ffd4d4] p-2.5 shadow-[3px_3px_0px_#000] space-y-2">
            <p className="text-xs font-black text-black">{pendingAction.summary}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onConfirmAction}
                className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-500 hover:bg-rose-600 text-white border-2 border-black rounded-lg py-1 text-xs font-bold"
              >
                <FiCheck className="w-3.5 h-3.5" />
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={onCancelAction}
                className="flex-1 inline-flex items-center justify-center gap-1 bg-white hover:bg-gray-100 text-black border-2 border-black rounded-lg py-1 text-xs font-bold"
              >
                <FiX className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Live Mic Interim Transcript */}
      {isListening && (
        <div className="px-3 py-1.5 bg-rose-50 border-t border-black/15 text-[11px] font-bold text-rose-700 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          <span className="truncate">
            {interimTranscript ? `Hearing: "${interimTranscript}"` : 'Listening... speak now'}
          </span>
        </div>
      )}

      {/* Multiline Input Bar (Enter = Send, Shift+Enter = New Line) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitCurrent();
        }}
        className="p-2.5 border-t-2 border-black bg-white flex items-end gap-1.5"
      >
        <button
          type="button"
          onClick={onToggleMic}
          disabled={!micSupported || isThinking}
          title={
            !micSupported
              ? 'Voice input is not supported in this browser'
              : isListening
              ? 'Stop listening'
              : 'Speak to Kia'
          }
          className={`p-2 border-2 border-black rounded-lg transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 ${
            isListening
              ? 'bg-rose-400 text-white'
              : 'bg-[#f7f3df] hover:bg-[#f5d34e] text-black'
          }`}
        >
          {isListening ? <FiMicOff className="w-4 h-4" /> : <FiMic className="w-4 h-4" />}
        </button>

        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isListening
              ? 'Listening…'
              : 'Message Kia… (Enter to send, Shift+Enter for newline)'
          }
          disabled={isThinking}
          className="flex-1 min-w-0 max-h-28 border-2 border-black rounded-lg px-2.5 py-1.5 text-xs font-medium bg-white text-black outline-none resize-none placeholder:text-black/40"
        />

        {isSpeaking ? (
          <button
            type="button"
            onClick={onStopSpeaking}
            title="Stop speaking"
            className="p-2 border-2 border-black rounded-lg bg-amber-300 hover:bg-amber-400 text-black shrink-0"
          >
            <FiSquare className="w-4 h-4" />
          </button>
        ) : null}

        <button
          type="submit"
          disabled={!input.trim() || isThinking}
          title="Send message (Enter)"
          className="p-2 border-2 border-black rounded-lg bg-[#f5d34e] hover:bg-[#efc932] text-black disabled:opacity-40 shrink-0"
        >
          <FiSend className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
