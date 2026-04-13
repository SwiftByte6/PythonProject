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

CREATE TABLE IF NOT EXISTS public.todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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