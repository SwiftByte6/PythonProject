import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export async function authenticateCompanionRequest(request) {
  if (
    !supabaseUrl ||
    !supabaseAnonKey ||
    supabaseUrl.includes('placeholder-url') ||
    supabaseAnonKey.includes('placeholder-anon-key')
  ) {
    return { error: 'Supabase is not configured.', status: 500 };
  }

  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return { error: 'Unauthorized. Please log in first.', status: 401 };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    return { error: 'Unauthorized session.', status: 401 };
  }

  const authedSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  const { data: profile } = await authedSupabase
    .from('profiles')
    .select('full_name, gender')
    .eq('id', data.user.id)
    .maybeSingle();

  return {
    user: {
      id: data.user.id,
      email: data.user.email || '',
      name: profile?.full_name || data.user.user_metadata?.full_name || data.user.email || 'Friend',
      leetcodeUsername: data.user.user_metadata?.leetcode_username || null,
    },
    authedSupabase,
    error: null,
    status: 200,
  };
}
