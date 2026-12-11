-- Hiyori AI Companion tables for persistent conversations, messages, rolling summaries, and memories.
-- Run this in your Supabase SQL Editor (safe to run on fresh or existing databases).

CREATE TABLE IF NOT EXISTS public.companion_conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Chat with Hiyori',
  summary TEXT NOT NULL DEFAULT '',
  summary_message_count INTEGER NOT NULL DEFAULT 0,
  last_extracted_message_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.companion_conversations
  ADD COLUMN IF NOT EXISTS summary TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS summary_message_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_extracted_message_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_companion_conversations_user_id
  ON public.companion_conversations(user_id, updated_at DESC);

ALTER TABLE public.companion_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own companion conversations" ON public.companion_conversations;
CREATE POLICY "Users can view own companion conversations"
  ON public.companion_conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own companion conversations" ON public.companion_conversations;
CREATE POLICY "Users can insert own companion conversations"
  ON public.companion_conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own companion conversations" ON public.companion_conversations;
CREATE POLICY "Users can update own companion conversations"
  ON public.companion_conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own companion conversations" ON public.companion_conversations;
CREATE POLICY "Users can delete own companion conversations"
  ON public.companion_conversations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.companion_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.companion_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  emotion TEXT NOT NULL DEFAULT 'neutral',
  gesture TEXT NOT NULL DEFAULT 'idle',
  voice_style TEXT NOT NULL DEFAULT 'calm',
  action_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_companion_messages_conv_created
  ON public.companion_messages(conversation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_companion_messages_user_id
  ON public.companion_messages(user_id);

ALTER TABLE public.companion_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own companion messages" ON public.companion_messages;
CREATE POLICY "Users can view own companion messages"
  ON public.companion_messages FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own companion messages" ON public.companion_messages;
CREATE POLICY "Users can insert own companion messages"
  ON public.companion_messages FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own companion messages" ON public.companion_messages;
CREATE POLICY "Users can delete own companion messages"
  ON public.companion_messages FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.companion_memories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_type TEXT NOT NULL DEFAULT 'profile'
    CHECK (memory_type IN ('profile', 'episodic')),
  category TEXT NOT NULL DEFAULT 'other'
    CHECK (category IN (
      'goal',
      'preference',
      'project',
      'personal_event',
      'commitment',
      'recurring_context',
      'other',
      'plan',
      'struggle',
      'general'
    )),
  content TEXT NOT NULL,
  importance INTEGER NOT NULL DEFAULT 3 CHECK (importance >= 1 AND importance <= 5),
  confidence REAL NOT NULL DEFAULT 0.85 CHECK (confidence >= 0 AND confidence <= 1),
  source_conversation_id UUID REFERENCES public.companion_conversations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.companion_memories
  ADD COLUMN IF NOT EXISTS memory_type TEXT NOT NULL DEFAULT 'profile',
  ADD COLUMN IF NOT EXISTS confidence REAL NOT NULL DEFAULT 0.85,
  ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE public.companion_memories
  DROP CONSTRAINT IF EXISTS companion_memories_category_check;

ALTER TABLE public.companion_memories
  ADD CONSTRAINT companion_memories_category_check CHECK (
    category IN (
      'goal',
      'preference',
      'project',
      'personal_event',
      'commitment',
      'recurring_context',
      'other',
      'plan',
      'struggle',
      'general'
    )
  );

CREATE INDEX IF NOT EXISTS idx_companion_memories_user_importance
  ON public.companion_memories(user_id, importance DESC, updated_at DESC);

ALTER TABLE public.companion_memories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own companion memories" ON public.companion_memories;
CREATE POLICY "Users can view own companion memories"
  ON public.companion_memories FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own companion memories" ON public.companion_memories;
CREATE POLICY "Users can insert own companion memories"
  ON public.companion_memories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own companion memories" ON public.companion_memories;
CREATE POLICY "Users can update own companion memories"
  ON public.companion_memories FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own companion memories" ON public.companion_memories;
CREATE POLICY "Users can delete own companion memories"
  ON public.companion_memories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
