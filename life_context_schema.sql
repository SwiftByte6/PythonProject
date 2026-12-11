-- Extend Todo / Productivity App with Personal Journal, Life Context, Personal Goals,
-- pgvector Semantic Retrieval, and Kia Approval Memory.
-- Run this in your Supabase SQL Editor (safe and idempotent).

CREATE EXTENSION IF NOT EXISTS vector;

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_life_context_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. Personal Journal Entries & Tags
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.journal_entries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  entry_type TEXT NOT NULL DEFAULT 'freewrite' CHECK (entry_type IN ('freewrite', 'reflection')),
  reflection_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  mood TEXT,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_accessible BOOLEAN NOT NULL DEFAULT TRUE,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_journal_entries_user_date
  ON public.journal_entries(user_id, entry_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_journal_entries_user_ai
  ON public.journal_entries(user_id, ai_accessible)
  WHERE ai_accessible = TRUE;

DROP TRIGGER IF EXISTS on_journal_entries_updated_at ON public.journal_entries;
CREATE TRIGGER on_journal_entries_updated_at
  BEFORE UPDATE ON public.journal_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_life_context_updated_at();

ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own journal entries" ON public.journal_entries;
CREATE POLICY "Users can view own journal entries"
  ON public.journal_entries FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own journal entries" ON public.journal_entries;
CREATE POLICY "Users can insert own journal entries"
  ON public.journal_entries FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own journal entries" ON public.journal_entries;
CREATE POLICY "Users can update own journal entries"
  ON public.journal_entries FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own journal entries" ON public.journal_entries;
CREATE POLICY "Users can delete own journal entries"
  ON public.journal_entries FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.journal_tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_journal_tags_user_name
  ON public.journal_tags(user_id, name);

ALTER TABLE public.journal_tags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own journal tags" ON public.journal_tags;
CREATE POLICY "Users can view own journal tags"
  ON public.journal_tags FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own journal tags" ON public.journal_tags;
CREATE POLICY "Users can insert own journal tags"
  ON public.journal_tags FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own journal tags" ON public.journal_tags;
CREATE POLICY "Users can update own journal tags"
  ON public.journal_tags FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own journal tags" ON public.journal_tags;
CREATE POLICY "Users can delete own journal tags"
  ON public.journal_tags FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.journal_entry_tags (
  entry_id UUID NOT NULL REFERENCES public.journal_entries(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.journal_tags(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (entry_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_journal_entry_tags_user
  ON public.journal_entry_tags(user_id, entry_id);

ALTER TABLE public.journal_entry_tags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own journal entry tags" ON public.journal_entry_tags;
CREATE POLICY "Users can view own journal entry tags"
  ON public.journal_entry_tags FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own journal entry tags" ON public.journal_entry_tags;
CREATE POLICY "Users can insert own journal entry tags"
  ON public.journal_entry_tags FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own journal entry tags" ON public.journal_entry_tags;
CREATE POLICY "Users can delete own journal entry tags"
  ON public.journal_entry_tags FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2. Personal Facts (Structured Life Context Sections)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.personal_facts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  section TEXT NOT NULL CHECK (
    section IN (
      'about_me',
      'education_career',
      'interests',
      'preferences',
      'ambitions',
      'important_people',
      'experiences',
      'important_decisions'
    )
  ),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  importance INTEGER NOT NULL DEFAULT 3 CHECK (importance >= 1 AND importance <= 5),
  ai_accessible BOOLEAN NOT NULL DEFAULT TRUE,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_personal_facts_user_section
  ON public.personal_facts(user_id, section, importance DESC, updated_at DESC);

DROP TRIGGER IF EXISTS on_personal_facts_updated_at ON public.personal_facts;
CREATE TRIGGER on_personal_facts_updated_at
  BEFORE UPDATE ON public.personal_facts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_life_context_updated_at();

ALTER TABLE public.personal_facts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own personal facts" ON public.personal_facts;
CREATE POLICY "Users can view own personal facts"
  ON public.personal_facts FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own personal facts" ON public.personal_facts;
CREATE POLICY "Users can insert own personal facts"
  ON public.personal_facts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own personal facts" ON public.personal_facts;
CREATE POLICY "Users can update own personal facts"
  ON public.personal_facts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own personal facts" ON public.personal_facts;
CREATE POLICY "Users can delete own personal facts"
  ON public.personal_facts FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3. Personal Goals (Integrated with existing goals & todos)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.personal_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  linked_goal_id UUID REFERENCES public.goals(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'achieve' CHECK (
    category IN ('achieve', 'skill', 'project', 'place', 'milestone', 'ambition')
  ),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  target_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'in_progress', 'completed', 'paused')),
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_personal_goals_user_status
  ON public.personal_goals(user_id, status, target_date ASC NULLS LAST);

DROP TRIGGER IF EXISTS on_personal_goals_updated_at ON public.personal_goals;
CREATE TRIGGER on_personal_goals_updated_at
  BEFORE UPDATE ON public.personal_goals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_life_context_updated_at();

ALTER TABLE public.personal_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own personal goals" ON public.personal_goals;
CREATE POLICY "Users can view own personal goals"
  ON public.personal_goals FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own personal goals" ON public.personal_goals;
CREATE POLICY "Users can insert own personal goals"
  ON public.personal_goals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own personal goals" ON public.personal_goals;
CREATE POLICY "Users can update own personal goals"
  ON public.personal_goals FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own personal goals" ON public.personal_goals;
CREATE POLICY "Users can delete own personal goals"
  ON public.personal_goals FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4. Kia Approval Memory & Sources
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.kia_memory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_type TEXT NOT NULL DEFAULT 'profile' CHECK (memory_type IN ('profile', 'episodic')),
  category TEXT NOT NULL DEFAULT 'other' CHECK (
    category IN (
      'goal',
      'preference',
      'project',
      'personal_event',
      'commitment',
      'recurring_context',
      'fact',
      'ambition',
      'other'
    )
  ),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  importance INTEGER NOT NULL DEFAULT 3 CHECK (importance >= 1 AND importance <= 5),
  confidence REAL NOT NULL DEFAULT 0.85 CHECK (confidence >= 0 AND confidence <= 1),
  embedding vector(768),
  approved_at TIMESTAMPTZ,
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kia_memory_user_status
  ON public.kia_memory(user_id, status, importance DESC, updated_at DESC);

DROP TRIGGER IF EXISTS on_kia_memory_updated_at ON public.kia_memory;
CREATE TRIGGER on_kia_memory_updated_at
  BEFORE UPDATE ON public.kia_memory
  FOR EACH ROW
  EXECUTE FUNCTION public.set_life_context_updated_at();

ALTER TABLE public.kia_memory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own kia memory" ON public.kia_memory;
CREATE POLICY "Users can view own kia memory"
  ON public.kia_memory FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own kia memory" ON public.kia_memory;
CREATE POLICY "Users can insert own kia memory"
  ON public.kia_memory FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own kia memory" ON public.kia_memory;
CREATE POLICY "Users can update own kia memory"
  ON public.kia_memory FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own kia memory" ON public.kia_memory;
CREATE POLICY "Users can delete own kia memory"
  ON public.kia_memory FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.kia_memory_sources (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  memory_id UUID NOT NULL REFERENCES public.kia_memory(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (
    source_type IN ('conversation', 'journal', 'personal_fact', 'goal', 'manual')
  ),
  source_id UUID,
  source_excerpt TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kia_memory_sources_memory
  ON public.kia_memory_sources(memory_id, user_id);

ALTER TABLE public.kia_memory_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own kia memory sources" ON public.kia_memory_sources;
CREATE POLICY "Users can view own kia memory sources"
  ON public.kia_memory_sources FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own kia memory sources" ON public.kia_memory_sources;
CREATE POLICY "Users can insert own kia memory sources"
  ON public.kia_memory_sources FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own kia memory sources" ON public.kia_memory_sources;
CREATE POLICY "Users can delete own kia memory sources"
  ON public.kia_memory_sources FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 5. pgvector Semantic Search Functions (SECURITY INVOKER preserves RLS)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.match_journal_entries(
  query_embedding vector(768),
  match_count INTEGER DEFAULT 5,
  min_similarity FLOAT DEFAULT 0.35
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content TEXT,
  entry_date DATE,
  entry_type TEXT,
  mood TEXT,
  similarity FLOAT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    je.id,
    je.title,
    je.content,
    je.entry_date,
    je.entry_type,
    je.mood,
    1 - (je.embedding <=> query_embedding) AS similarity
  FROM public.journal_entries je
  WHERE je.user_id = auth.uid()
    AND je.ai_accessible = TRUE
    AND je.embedding IS NOT NULL
    AND (1 - (je.embedding <=> query_embedding)) >= min_similarity
  ORDER BY je.embedding <=> query_embedding
  LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION public.match_personal_facts(
  query_embedding vector(768),
  match_count INTEGER DEFAULT 6,
  min_similarity FLOAT DEFAULT 0.35
)
RETURNS TABLE (
  id UUID,
  section TEXT,
  title TEXT,
  content TEXT,
  importance INTEGER,
  similarity FLOAT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    pf.id,
    pf.section,
    pf.title,
    pf.content,
    pf.importance,
    1 - (pf.embedding <=> query_embedding) AS similarity
  FROM public.personal_facts pf
  WHERE pf.user_id = auth.uid()
    AND pf.ai_accessible = TRUE
    AND pf.embedding IS NOT NULL
    AND (1 - (pf.embedding <=> query_embedding)) >= min_similarity
  ORDER BY pf.embedding <=> query_embedding
  LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION public.match_personal_goals(
  query_embedding vector(768),
  match_count INTEGER DEFAULT 5,
  min_similarity FLOAT DEFAULT 0.35
)
RETURNS TABLE (
  id UUID,
  linked_goal_id UUID,
  category TEXT,
  title TEXT,
  description TEXT,
  target_date DATE,
  status TEXT,
  similarity FLOAT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    pg.id,
    pg.linked_goal_id,
    pg.category,
    pg.title,
    pg.description,
    pg.target_date,
    pg.status,
    1 - (pg.embedding <=> query_embedding) AS similarity
  FROM public.personal_goals pg
  WHERE pg.user_id = auth.uid()
    AND pg.embedding IS NOT NULL
    AND (1 - (pg.embedding <=> query_embedding)) >= min_similarity
  ORDER BY pg.embedding <=> query_embedding
  LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION public.match_kia_memory(
  query_embedding vector(768),
  match_count INTEGER DEFAULT 6,
  min_similarity FLOAT DEFAULT 0.35
)
RETURNS TABLE (
  id UUID,
  memory_type TEXT,
  category TEXT,
  content TEXT,
  importance INTEGER,
  confidence REAL,
  similarity FLOAT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    km.id,
    km.memory_type,
    km.category,
    km.content,
    km.importance,
    km.confidence,
    1 - (km.embedding <=> query_embedding) AS similarity
  FROM public.kia_memory km
  WHERE km.user_id = auth.uid()
    AND km.status = 'approved'
    AND km.embedding IS NOT NULL
    AND (1 - (km.embedding <=> query_embedding)) >= min_similarity
  ORDER BY km.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- ---------------------------------------------------------------------------
-- 6. Supabase Storage Bucket for Journal Attachments
-- ---------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'journal-attachments',
  'journal-attachments',
  FALSE,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users can view own journal attachments" ON storage.objects;
CREATE POLICY "Users can view own journal attachments"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'journal-attachments'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can upload own journal attachments" ON storage.objects;
CREATE POLICY "Users can upload own journal attachments"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'journal-attachments'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update own journal attachments" ON storage.objects;
CREATE POLICY "Users can update own journal attachments"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'journal-attachments'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can delete own journal attachments" ON storage.objects;
CREATE POLICY "Users can delete own journal attachments"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'journal-attachments'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
