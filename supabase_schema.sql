-- run this in the Supabase SQL editor

CREATE TABLE IF NOT EXISTS public.teams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_by TEXT,
  last_opened_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  role TEXT DEFAULT 'editor',
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(team_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.collab_rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_joined_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_collab_rooms_code ON public.collab_rooms(code);

CREATE TABLE IF NOT EXISTS public.todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  user_id UUID,
  goal_id UUID,
  goal_part_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.goal_parts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.todos
  ADD COLUMN IF NOT EXISTS user_id UUID,
  ADD COLUMN IF NOT EXISTS goal_id UUID,
  ADD COLUMN IF NOT EXISTS goal_part_id UUID;

ALTER TABLE public.goals
  ADD COLUMN IF NOT EXISTS user_id UUID;

ALTER TABLE public.todos
  DROP CONSTRAINT IF EXISTS todos_user_id_fkey,
  ADD CONSTRAINT todos_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.goals
  DROP CONSTRAINT IF EXISTS goals_user_id_fkey,
  ADD CONSTRAINT goals_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.todos
  DROP CONSTRAINT IF EXISTS todos_goal_id_fkey,
  ADD CONSTRAINT todos_goal_id_fkey
  FOREIGN KEY (goal_id) REFERENCES public.goals(id) ON DELETE SET NULL;

ALTER TABLE public.todos
  DROP CONSTRAINT IF EXISTS todos_goal_part_id_fkey,
  ADD CONSTRAINT todos_goal_part_id_fkey
  FOREIGN KEY (goal_part_id) REFERENCES public.goal_parts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_todos_goal_id ON public.todos(goal_id);
CREATE INDEX IF NOT EXISTS idx_todos_goal_part_id ON public.todos(goal_part_id);
CREATE INDEX IF NOT EXISTS idx_todos_user_id ON public.todos(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.goals(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_parts_goal_id ON public.goal_parts(goal_id);

CREATE OR REPLACE FUNCTION public.set_todos_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_todos_set_updated_at ON public.todos;
CREATE TRIGGER on_todos_set_updated_at
  BEFORE UPDATE ON public.todos
  FOR EACH ROW
  EXECUTE FUNCTION public.set_todos_updated_at();

CREATE OR REPLACE FUNCTION public.set_goals_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_goals_set_updated_at ON public.goals;
CREATE TRIGGER on_goals_set_updated_at
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_goals_updated_at();

DROP TRIGGER IF EXISTS on_goal_parts_set_updated_at ON public.goal_parts;
CREATE TRIGGER on_goal_parts_set_updated_at
  BEFORE UPDATE ON public.goal_parts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_goals_updated_at();

-- Profile table backed by Supabase Auth user id.
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'User',
  gender TEXT NOT NULL DEFAULT 'prefer-not-to-say' CHECK (gender IN ('male', 'female', 'non-binary', 'prefer-not-to-say')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are viewable by owner" ON public.profiles;
CREATE POLICY "Profiles are viewable by owner"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Profiles are updatable by owner" ON public.profiles;
CREATE POLICY "Profiles are updatable by owner"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Profiles are insertable by owner" ON public.profiles;
CREATE POLICY "Profiles are insertable by owner"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Keep profiles synced automatically with auth metadata changes.
CREATE OR REPLACE FUNCTION public.sync_profile_from_auth()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  resolved_gender TEXT;
BEGIN
  resolved_gender := COALESCE(NULLIF(NEW.raw_user_meta_data->>'gender', ''), 'prefer-not-to-say');

  IF resolved_gender NOT IN ('male', 'female', 'non-binary', 'prefer-not-to-say') THEN
    resolved_gender := 'prefer-not-to-say';
  END IF;

  INSERT INTO public.profiles (
    id,
    full_name,
    gender,
    avatar_url,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data->>'full_name'), ''), 'User'),
    resolved_gender,
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.created_at, now()),
    now()
  )
  ON CONFLICT (id)
  DO UPDATE SET
    full_name = EXCLUDED.full_name,
    gender = EXCLUDED.gender,
    avatar_url = EXCLUDED.avatar_url,
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_sync_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_sync_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_from_auth();

DROP TRIGGER IF EXISTS on_auth_user_updated_sync_profile ON auth.users;
CREATE TRIGGER on_auth_user_updated_sync_profile
  AFTER UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_from_auth();

-- Backfill existing users into profiles table.
INSERT INTO public.profiles (
  id,
  full_name,
  gender,
  avatar_url,
  created_at,
  updated_at
)
SELECT
  u.id,
  COALESCE(NULLIF(BTRIM(u.raw_user_meta_data->>'full_name'), ''), 'User') AS full_name,
  CASE
    WHEN COALESCE(NULLIF(u.raw_user_meta_data->>'gender', ''), 'prefer-not-to-say') IN ('male', 'female', 'non-binary', 'prefer-not-to-say')
      THEN COALESCE(NULLIF(u.raw_user_meta_data->>'gender', ''), 'prefer-not-to-say')
    ELSE 'prefer-not-to-say'
  END AS gender,
  u.raw_user_meta_data->>'avatar_url' AS avatar_url,
  COALESCE(u.created_at, now()) AS created_at,
  now() AS updated_at
FROM auth.users u
ON CONFLICT (id)
DO UPDATE SET
  full_name = EXCLUDED.full_name,
  gender = EXCLUDED.gender,
  avatar_url = EXCLUDED.avatar_url,
  updated_at = now();

-- DROP existing legacy structural table allowing clean rebuild containing dynamic JSONB.
DROP TABLE IF EXISTS public.canvas_elements;

CREATE TABLE public.canvas_elements (
  id TEXT PRIMARY KEY,
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
  layer_id TEXT,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Realtime for specifically postgres updates
BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;
ALTER PUBLICATION supabase_realtime ADD TABLE canvas_elements;

-- Behavioral Analysis Tables
CREATE TABLE IF NOT EXISTS public.user_behavior_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  tasks_assigned INTEGER DEFAULT 0,
  tasks_completed INTEGER DEFAULT 0,
  completion_rate FLOAT DEFAULT 0,
  avg_completion_time_hrs FLOAT DEFAULT 0,
  procrastination_score FLOAT DEFAULT 0,
  consistency_score FLOAT DEFAULT 0,
  overdue_count INTEGER DEFAULT 0,
  focus_window_start INTEGER, -- hour of day
  focus_window_end INTEGER,   -- hour of day
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

CREATE TABLE IF NOT EXISTS public.user_behavior_predictions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  productivity_score INTEGER DEFAULT 0,
  burnout_risk TEXT DEFAULT 'low' CHECK (burnout_risk IN ('low', 'medium', 'high')),
  recommended_daily_tasks INTEGER DEFAULT 5,
  best_focus_time TEXT,
  prediction_data JSONB, -- stores extra metadata like task completion probabilities
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger to automatically set completed_at when completed becomes true
CREATE OR REPLACE FUNCTION public.set_todos_completed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.completed = TRUE AND (OLD.completed IS NULL OR OLD.completed = FALSE) THEN
    NEW.completed_at = now();
  ELSIF NEW.completed = FALSE THEN
    NEW.completed_at = NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_todos_set_completed_at ON public.todos;
CREATE TRIGGER on_todos_set_completed_at
  BEFORE UPDATE ON public.todos
  FOR EACH ROW
  EXECUTE FUNCTION public.set_todos_completed_at();