import { isMissingRelationError } from '@/lib/companion/supabaseErrors';

/**
 * Builds a unified chronological Life Timeline from:
 * - Journal entries
 * - Personal facts (experiences & important decisions)
 * - Personal goals (especially completed milestones)
 * - Completed core goals / high-impact completed tasks
 */
export async function getLifeTimeline(
  authedSupabase,
  userId,
  { year = '', category = '' } = {}
) {
  const items = [];

  const [journalRes, factsRes, pGoalsRes, coreGoalsRes] = await Promise.allSettled([
    authedSupabase
      .from('journal_entries')
      .select('id, title, content, entry_date, entry_type, mood, ai_accessible, created_at')
      .eq('user_id', userId)
      .order('entry_date', { ascending: false })
      .limit(120),
    authedSupabase
      .from('personal_facts')
      .select('id, section, title, content, importance, created_at, updated_at')
      .eq('user_id', userId)
      .in('section', ['experiences', 'important_decisions', 'ambitions'])
      .order('created_at', { ascending: false })
      .limit(80),
    authedSupabase
      .from('personal_goals')
      .select('id, category, title, description, target_date, status, created_at, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(80),
    authedSupabase
      .from('goals')
      .select('id, title, description, deadline, status, created_at, updated_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('updated_at', { ascending: false })
      .limit(50),
  ]);

  let schemaMissing = false;

  if (journalRes.status === 'fulfilled') {
    const { data, error } = journalRes.value;
    if (error && isMissingRelationError(error)) {
      schemaMissing = true;
    } else {
      for (const j of data || []) {
        const dateStr = j.entry_date || j.created_at?.slice(0, 10);
        items.push({
          id: `journal-${j.id}`,
          sourceId: j.id,
          category: 'journal',
          badge: j.mood || (j.entry_type === 'reflection' ? 'Reflection' : 'Journal'),
          title: j.title,
          summary: String(j.content || '').slice(0, 220),
          date: dateStr,
          year: String(dateStr || '').slice(0, 4),
          ai_accessible: j.ai_accessible,
        });
      }
    }
  }

  if (factsRes.status === 'fulfilled') {
    const { data, error } = factsRes.value;
    if (!error) {
      for (const f of data || []) {
        const dateStr = (f.created_at || f.updated_at || '').slice(0, 10);
        const cat = f.section === 'experiences' ? 'experience' : 'decision';
        items.push({
          id: `fact-${f.id}`,
          sourceId: f.id,
          category: cat,
          badge: f.section.replace('_', ' '),
          title: f.title,
          summary: String(f.content || '').slice(0, 220),
          date: dateStr,
          year: String(dateStr || '').slice(0, 4),
        });
      }
    }
  }

  if (pGoalsRes.status === 'fulfilled') {
    const { data, error } = pGoalsRes.value;
    if (!error) {
      for (const g of data || []) {
        const dateStr = (
          (g.status === 'completed' ? g.updated_at : g.target_date || g.created_at) || ''
        ).slice(0, 10);
        items.push({
          id: `pgoal-${g.id}`,
          sourceId: g.id,
          category: g.status === 'completed' ? 'achievement' : 'goal',
          badge: `${g.category} • ${g.status}`,
          title: g.title,
          summary: String(g.description || '').slice(0, 220),
          date: dateStr,
          year: String(dateStr || '').slice(0, 4),
        });
      }
    }
  }

  if (coreGoalsRes.status === 'fulfilled') {
    const { data, error } = coreGoalsRes.value;
    if (!error) {
      for (const cg of data || []) {
        const dateStr = (cg.updated_at || cg.created_at || '').slice(0, 10);
        items.push({
          id: `goal-${cg.id}`,
          sourceId: cg.id,
          category: 'achievement',
          badge: 'Completed Goal',
          title: cg.title,
          summary: String(cg.description || 'Completed productivity goal').slice(0, 220),
          date: dateStr,
          year: String(dateStr || '').slice(0, 4),
        });
      }
    }
  }

  const years = Array.from(new Set(items.map((i) => i.year).filter((y) => /^\d{4}$/.test(y)))).sort(
    (a, b) => Number(b) - Number(a)
  );

  const filtered = items
    .filter((item) => {
      if (year && item.year !== String(year)) return false;
      if (category && item.category !== category) return false;
      return true;
    })
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  return { items: filtered, years, schemaMissing };
}
