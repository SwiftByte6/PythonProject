'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FiMaximize2,
  FiMessageCircle,
  FiMinimize2,
  FiSettings,
  FiSmile,
  FiVolume2,
  FiVolumeX,
} from 'react-icons/fi';
import { useUserIdentity } from '@/lib/useUserIdentity';
import { useLive2D } from '@/hooks/useLive2D';
import { useHiyoriEmotion } from '@/hooks/useHiyoriEmotion';
import { useCompanionVoice } from '@/hooks/useCompanionVoice';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { useCompanion } from '@/hooks/useCompanion';
import Live2DViewer from '@/components/hiyori/Live2DViewer';
import CompanionChatPanel from './CompanionChatPanel';
import CompanionSettingsDrawer from './CompanionSettingsDrawer';
import KiaEmotePicker from './KiaEmotePicker';

export default function HiyoriCompanion({ mode = 'auto' }) {
  const user = useUserIdentity();
  const pathname = usePathname();
  const isDedicated = mode === 'dedicated' || pathname === '/dashboard/companion';

  const [isOpen, setIsOpen] = useState(isDedicated);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'settings'
  const [currentEmotion, setCurrentEmotion] = useState('Neutral');
  const [showEmotePicker, setShowEmotePicker] = useState(false);
  const [proactiveBanner, setProactiveBanner] = useState('');

  const bannerTimerRef = useRef(null);
  const [hasMountedViewer, setHasMountedViewer] = useState(isDedicated);

  useEffect(() => {
    if ((isOpen || isDedicated) && !hasMountedViewer) {
      setHasMountedViewer(true);
    }
  }, [isOpen, isDedicated, hasMountedViewer]);

  useEffect(() => {
    if (!isDedicated && pathname?.includes('/canvas')) {
      setIsOpen(false);
    }
  }, [pathname, isDedicated]);

  const live2d = useLive2D(
    null,
    undefined,
    undefined,
    isDedicated || hasMountedViewer,
    isDedicated || isOpen,
    false
  );
  const { applyCompanionState, reactToUserMessage } = useHiyoriEmotion({
    setExpression: live2d.setExpression,
    triggerMotion: live2d.triggerMotion,
  });

  const handleSelectEmote = useCallback(
    (exp) => {
      if (!exp) return;
      const resolved = applyCompanionState({
        emotion: exp.id,
        intensity: 1,
        gesture: 'idle',
      });
      setCurrentEmotion(resolved?.shortLabel || exp.shortLabel || 'Neutral');
    },
    [applyCompanionState]
  );

  const handleMouthUpdate = useCallback(
    (openAmount, speaking) => {
      live2d.setSpeakingMouth(openAmount, speaking);
    },
    [live2d]
  );

  const voice = useCompanionVoice({
    userId: user?.id || null,
    onMouthUpdate: handleMouthUpdate,
  });

  const handleAssistantResponse = useCallback(
    (aiResponse, options = {}) => {
      if (!aiResponse) return;
      const resolved = applyCompanionState({
        emotion: aiResponse.emotion,
        intensity: aiResponse.intensity,
        gesture: aiResponse.gesture,
      });
      setCurrentEmotion(resolved?.shortLabel || aiResponse.emotion || 'Neutral');

      if (options.silent) {
        if (!isOpen && !isDedicated && aiResponse.reply) {
          setProactiveBanner(aiResponse.reply);
          if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
          bannerTimerRef.current = setTimeout(() => setProactiveBanner(''), 6000);
        }
        return;
      }

      if (aiResponse.speaking && aiResponse.speechText) {
        voice.speak(aiResponse.speechText, {
          voiceStyle: aiResponse.voiceStyle,
        });
      }
    },
    [applyCompanionState, isOpen, isDedicated, voice]
  );

  const companion = useCompanion({
    userId: user?.id || null,
    onUserMessageSent: reactToUserMessage,
    onAssistantResponse: handleAssistantResponse,
  });

  const voiceInput = useVoiceInput({
    onFinalTranscript: (transcript) => {
      if (transcript && user?.id) {
        setActiveTab('chat');
        companion.sendMessage(transcript);
      }
    },
  });

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  // Dedicated full side-by-side workspace on /dashboard/companion (rendered persistently inside DashboardLayout)
  if (isDedicated) {
    return (
      <div
        className="fixed top-4 bottom-4 right-3 sm:right-5 z-20 flex flex-col"
        style={{ left: 'calc(var(--dashboard-sidebar-width) + 2rem)' }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 items-stretch flex-1 min-h-0">
          {/* Left Stage: Live2D Kia */}
          <section className="relative border-2 border-black rounded-2xl bg-[#fdf8f2] shadow-[6px_6px_0px_#000] overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b-2 border-black bg-[#f5d34e] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-black">
                  Kia
                </h1>
                <span className="rounded-full border border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase">
                  {currentEmotion}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {companion.isThinking && (
                  <span className="text-[10px] font-bold text-black/75 animate-pulse">
                    Thinking…
                  </span>
                )}
                {!companion.isThinking && voice.isSpeaking && (
                  <span className="text-[10px] font-bold text-rose-700 animate-pulse">
                    Speaking…
                  </span>
                )}
              </div>
            </div>

            <div className="relative flex-1 min-h-[280px]">
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 42%, rgba(252, 231, 243, 0.78) 0%, rgba(237, 233, 254, 0.55) 55%, transparent 80%)',
                }}
              />
              <Live2DViewer
                containerRef={live2d.setContainerRef}
                status={live2d.status}
                error={live2d.error}
                className="z-10"
                onStageClick={() => setShowEmotePicker((prev) => !prev)}
              />

              {!showEmotePicker && (
                <button
                  type="button"
                  onClick={() => setShowEmotePicker(true)}
                  className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 rounded-full border-2 border-black bg-white/90 hover:bg-[#f5d34e] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-black shadow-[2px_2px_0px_#000] transition"
                >
                  <FiSmile className="w-3 h-3 text-pink-600" />
                  Emotes
                </button>
              )}

              {showEmotePicker && (
                <div className="absolute inset-x-3 bottom-3 z-30">
                  <KiaEmotePicker
                    activeEmotionLabel={currentEmotion}
                    onSelectEmote={handleSelectEmote}
                    onClose={() => setShowEmotePicker(false)}
                  />
                </div>
              )}
            </div>

            <div className="px-4 py-2 border-t-2 border-black bg-white flex items-center justify-between text-[11px] font-bold text-black/70">
              <span>{user?.id ? companion.conversationTitle : 'Preview Mode'}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={voice.toggleMute}
                  className={`inline-flex items-center gap-1 px-2 py-1 border border-black rounded-lg ${
                    voice.muted ? 'bg-rose-100 text-rose-800' : 'bg-[#9fd3b2] text-black'
                  }`}
                >
                  {voice.muted ? <FiVolumeX className="w-3.5 h-3.5" /> : <FiVolume2 className="w-3.5 h-3.5" />}
                  {voice.muted ? 'Muted' : 'Voice On'}
                </button>
              </div>
            </div>
          </section>

          {/* Right Workspace: Persistent Chat + Memory Manager (or Sign In prompt) */}
          <section className="border-2 border-black rounded-2xl bg-white shadow-[6px_6px_0px_#000] overflow-hidden flex flex-col min-h-0">
            {!user?.id ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4 bg-[#fdfbf4]">
                <div className="space-y-1.5 max-w-md">
                  <h2 className="text-lg font-black text-black">Sign in to chat with Kia</h2>
                  <p className="text-xs font-semibold text-black/65 leading-relaxed">
                    Kia connects to your tasks, remembers your goals across chats, and speaks in Hindi or English once you sign in.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="px-5 py-2 border-2 border-black rounded-xl bg-[#f5d34e] hover:bg-[#efc932] text-xs font-black uppercase tracking-wider text-black shadow-[3px_3px_0px_#000]"
                >
                  Sign In
                </Link>
              </div>
            ) : (
              <>
                <header className="px-4 py-2.5 border-b-2 border-black bg-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('chat')}
                      className={`px-3 py-1 border-2 border-black rounded-lg text-xs font-black uppercase ${
                        activeTab === 'chat' ? 'bg-[#f5d34e]' : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className={`inline-flex items-center gap-1 px-3 py-1 border-2 border-black rounded-lg text-xs font-black uppercase ${
                        activeTab === 'settings' ? 'bg-[#b9dcff]' : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      <FiSettings className="w-3.5 h-3.5" />
                      Memories & Voice ({companion.memories.length + companion.kiaMemories.filter((m) => m.status === 'approved').length})
                      {companion.kiaMemories.some((m) => m.status === 'pending') && (
                        <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px]">
                          {companion.kiaMemories.filter((m) => m.status === 'pending').length}
                        </span>
                      )}
                    </button>
                  </div>
                </header>

                {activeTab === 'chat' ? (
                  <CompanionChatPanel
                    messages={companion.messages}
                    conversations={companion.conversations}
                    conversationId={companion.conversationId}
                    hasMoreMessages={companion.hasMoreMessages}
                    isLoadingOlder={companion.isLoadingOlder}
                    isLoadingHistory={companion.isLoadingHistory}
                    isThinking={companion.isThinking}
                    isSpeaking={voice.isSpeaking}
                    isListening={voiceInput.isListening}
                    interimTranscript={voiceInput.interimTranscript}
                    micSupported={voiceInput.supported}
                    micError={voiceInput.micError}
                    warning={companion.warning}
                    error={companion.error}
                    memoryNotice={companion.memoryNotice}
                    pendingAction={companion.pendingAction}
                    onSendMessage={(txt) => companion.sendMessage(txt)}
                    onLoadOlder={companion.loadOlderMessages}
                    onSelectConversation={companion.loadConversation}
                    onNewConversation={companion.startNewConversation}
                    onClearConversation={companion.clearCurrentConversation}
                    onDeleteConversation={companion.deleteConversationById}
                    onToggleMic={voiceInput.toggleListening}
                    onStopSpeaking={voice.stopSpeaking}
                    onConfirmAction={companion.confirmPendingAction}
                    onCancelAction={companion.cancelPendingAction}
                    aiMode={companion.aiMode}
                    activeAiMeta={companion.activeAiMeta}
                    onChangeAiMode={companion.setAiMode}
                  />
                ) : (
                  <CompanionSettingsDrawer
                    voice={voice}
                    voiceInput={voiceInput}
                    proactiveEnabled={companion.proactiveEnabled}
                    onToggleProactive={companion.toggleProactive}
                    memories={companion.memories}
                    kiaMemories={companion.kiaMemories}
                    onRefreshMemories={companion.refreshMemories}
                    onRefreshKiaMemories={companion.refreshKiaMemories}
                    onAddMemory={companion.addMemory}
                    onEditMemory={companion.editMemory}
                    onDeleteMemory={companion.deleteUserMemory}
                    onUpdateKiaMemory={companion.updateKiaMemoryStatus}
                    onDeleteKiaMemory={companion.deleteKiaMemoryItem}
                    aiMode={companion.aiMode}
                    onChangeAiMode={companion.setAiMode}
                    aiStatus={companion.aiStatus}
                    activeAiMeta={companion.activeAiMeta}
                    onRefreshAiStatus={companion.refreshAiStatus}
                  />
                )}
              </>
            )}
          </section>
        </div>
      </div>
    );
  }

  // Floating dock across Todo/Dashboard routes
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {!isOpen && proactiveBanner && (
        <div
          onClick={() => {
            setProactiveBanner('');
            setIsOpen(true);
          }}
          className="max-w-xs cursor-pointer rounded-2xl border-2 border-black bg-white px-3.5 py-2.5 shadow-[4px_4px_0px_#000] text-xs font-semibold text-black hover:bg-[#fdfbf4]"
        >
          <p className="text-[10px] font-black uppercase tracking-wider text-pink-600 mb-0.5">
            Kia
          </p>
          <p className="line-clamp-2">{proactiveBanner}</p>
        </div>
      )}

      {hasMountedViewer && (
        <section
          className={`${
            isOpen ? 'flex' : 'hidden'
          } flex-col w-[calc(100vw-2rem)] sm:w-[400px] h-[610px] max-h-[84vh] border-2 border-black rounded-2xl bg-white shadow-[8px_8px_0px_#000] overflow-hidden`}
          aria-label="Kia AI Companion"
        >
          <header className="flex items-center justify-between gap-2 px-3 py-2 border-b-2 border-black bg-[#f5d34e] text-black">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-black tracking-tight">Kia</span>
              <span className="rounded-full border border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase">
                {currentEmotion}
              </span>
              {companion.isThinking && (
                <span className="text-[10px] font-bold text-black/70 animate-pulse">
                  Thinking…
                </span>
              )}
              {!companion.isThinking && voice.isSpeaking && (
                <span className="text-[10px] font-bold text-rose-700 animate-pulse">
                  Speaking…
                </span>
              )}
              {!companion.isThinking && !voice.isSpeaking && voiceInput.isListening && (
                <span className="text-[10px] font-bold text-rose-700 animate-pulse">
                  Listening…
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {user?.id && (
                <>
                  <button
                    type="button"
                    onClick={voice.toggleMute}
                    title={voice.muted ? 'Unmute Kia' : 'Mute Kia'}
                    className={`p-1.5 border-2 border-black rounded-lg ${
                      voice.muted ? 'bg-rose-200' : 'bg-white hover:bg-gray-100'
                    }`}
                  >
                    {voice.muted ? (
                      <FiVolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <FiVolume2 className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveTab((prev) => (prev === 'chat' ? 'settings' : 'chat'))
                    }
                    title={activeTab === 'chat' ? 'Memories & Voice' : 'Back to Chat'}
                    className={`p-1.5 border-2 border-black rounded-lg ${
                      activeTab === 'settings' ? 'bg-[#b9dcff]' : 'bg-white hover:bg-gray-100'
                    }`}
                  >
                    <FiSettings className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              <Link
                href="/dashboard/companion"
                onClick={() => voice.stopSpeaking()}
                title="Open full companion workspace"
                className="p-1.5 border-2 border-black rounded-lg bg-white hover:bg-gray-100 text-black"
              >
                <FiMaximize2 className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  voice.stopSpeaking();
                  setIsOpen(false);
                }}
                title="Minimize Kia"
                className="p-1.5 border-2 border-black rounded-lg bg-white hover:bg-gray-100"
              >
                <FiMinimize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* Compact Live2D Stage */}
          <div className="relative h-48 shrink-0 border-b-2 border-black bg-[#fdf8f2] overflow-hidden">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(252, 231, 243, 0.75) 0%, rgba(237, 233, 254, 0.55) 55%, transparent 80%)',
              }}
            />
            <Live2DViewer
              containerRef={live2d.setContainerRef}
              status={live2d.status}
              error={live2d.error}
              className="z-10"
              onStageClick={() => setShowEmotePicker((prev) => !prev)}
            />
            <button
              type="button"
              onClick={() => setShowEmotePicker((prev) => !prev)}
              className={`absolute bottom-2 right-2 z-20 inline-flex items-center gap-1 rounded-full border-2 border-black px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[2px_2px_0px_#000] transition ${
                showEmotePicker ? 'bg-[#f5d34e]' : 'bg-white/90 hover:bg-[#f5d34e]'
              }`}
            >
              <FiSmile className="w-3 h-3 text-pink-600" />
              Emotes
            </button>
          </div>

          {showEmotePicker && (
            <KiaEmotePicker
              compact
              activeEmotionLabel={currentEmotion}
              onSelectEmote={handleSelectEmote}
              onClose={() => setShowEmotePicker(false)}
            />
          )}

          {!user?.id ? (
            <div className="flex-1 flex flex-col items-center justify-center p-5 text-center gap-3 bg-[#fdfbf4]">
              <p className="text-xs font-bold text-black/75 leading-relaxed">
                Sign in to chat with Kia, sync your tasks, and save memories.
              </p>
              <Link
                href="/login"
                className="px-4 py-1.5 border-2 border-black rounded-xl bg-[#f5d34e] hover:bg-[#efc932] text-xs font-black uppercase tracking-wider text-black shadow-[3px_3px_0px_#000]"
              >
                Sign In
              </Link>
            </div>
          ) : activeTab === 'chat' ? (
            <CompanionChatPanel
              messages={companion.messages}
              conversations={companion.conversations}
              conversationId={companion.conversationId}
              hasMoreMessages={companion.hasMoreMessages}
              isLoadingOlder={companion.isLoadingOlder}
              isLoadingHistory={companion.isLoadingHistory}
              isThinking={companion.isThinking}
              isSpeaking={voice.isSpeaking}
              isListening={voiceInput.isListening}
              interimTranscript={voiceInput.interimTranscript}
              micSupported={voiceInput.supported}
              micError={voiceInput.micError}
              warning={companion.warning}
              error={companion.error}
              memoryNotice={companion.memoryNotice}
              pendingAction={companion.pendingAction}
              onSendMessage={(txt) => companion.sendMessage(txt)}
              onLoadOlder={companion.loadOlderMessages}
              onSelectConversation={companion.loadConversation}
              onNewConversation={companion.startNewConversation}
              onClearConversation={companion.clearCurrentConversation}
              onDeleteConversation={companion.deleteConversationById}
              onToggleMic={voiceInput.toggleListening}
              onStopSpeaking={voice.stopSpeaking}
              onConfirmAction={companion.confirmPendingAction}
              onCancelAction={companion.cancelPendingAction}
              aiMode={companion.aiMode}
              activeAiMeta={companion.activeAiMeta}
              onChangeAiMode={companion.setAiMode}
            />
          ) : (
            <CompanionSettingsDrawer
              voice={voice}
              voiceInput={voiceInput}
              proactiveEnabled={companion.proactiveEnabled}
              onToggleProactive={companion.toggleProactive}
              memories={companion.memories}
              kiaMemories={companion.kiaMemories}
              onRefreshMemories={companion.refreshMemories}
              onRefreshKiaMemories={companion.refreshKiaMemories}
              onAddMemory={companion.addMemory}
              onEditMemory={companion.editMemory}
              onDeleteMemory={companion.deleteUserMemory}
              onUpdateKiaMemory={companion.updateKiaMemoryStatus}
              onDeleteKiaMemory={companion.deleteKiaMemoryItem}
              aiMode={companion.aiMode}
              onChangeAiMode={companion.setAiMode}
              aiStatus={companion.aiStatus}
              activeAiMeta={companion.activeAiMeta}
              onRefreshAiStatus={companion.refreshAiStatus}
            />
          )}
        </section>
      )}

      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setProactiveBanner('');
            setIsOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#f5d34e] hover:bg-[#efc932] px-4 py-2.5 text-black shadow-[4px_4px_0px_#000] transition-transform hover:scale-105 active:scale-95"
          aria-label="Open Kia AI Companion"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-black" />
          <FiMessageCircle className="w-4 h-4" />
          <span className="text-xs font-black uppercase tracking-wider">Kia</span>
        </button>
      )}
    </div>
  );
}
