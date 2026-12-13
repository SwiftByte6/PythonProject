import {
  fetchLeetCodeDailyChallenge,
  fetchLeetCodeProfile,
  resolveStoredLeetCodeUsername,
} from '@/lib/leetcode/leetcodeService';

export const LEETCODE_TOOL_DECLARATIONS = [
  {
    name: 'getLeetCodeStats',
    description:
      'Fetch live LeetCode profile stats (total solved, Easy/Medium/Hard counts, acceptance rate, ranking, streak, contest rating, and recent submissions) for the connected user or a given LeetCode username.',
    parameters: {
      type: 'object',
      properties: {
        username: {
          type: 'string',
          description: 'Optional LeetCode username. Leave empty to use the user’s connected profile account.',
        },
      },
    },
  },
  {
    name: 'getLeetCodeDailyChallenge',
    description: "Fetch today's LeetCode Daily Coding Challenge problem (title, difficulty, tags, link).",
    parameters: {
      type: 'object',
      properties: {},
    },
  },
];

export const LEETCODE_TOOL_NAMES = new Set([
  'getLeetCodeStats',
  'getLeetCodeDailyChallenge',
]);

export async function executeLeetCodeTool(
  toolName,
  rawArgs,
  { authedSupabase, user }
) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (toolName === 'getLeetCodeDailyChallenge') {
    try {
      const daily = await fetchLeetCodeDailyChallenge();
      if (!daily) {
        return { result: { ok: false, error: 'Could not load LeetCode daily challenge.' } };
      }
      return {
        result: { ok: true, daily },
        action: {
          type: 'leetcode_daily',
          summary: `Checked LeetCode Daily: #${daily.id} ${daily.title} (${daily.difficulty})`,
        },
      };
    } catch (err) {
      return {
        result: { ok: false, error: err?.message || 'Unable to reach LeetCode right now.' },
      };
    }
  }

  if (toolName === 'getLeetCodeStats') {
    try {
      const targetUsername =
        typeof args.username === 'string' && args.username.trim()
          ? args.username.trim()
          : await resolveStoredLeetCodeUsername(authedSupabase, user);

      if (!targetUsername) {
        return {
          result: {
            ok: false,
            error:
              'No LeetCode username is connected yet. Ask the user to connect their LeetCode username on the Profile page or share it here.',
          },
        };
      }

      const res = await fetchLeetCodeProfile(targetUsername);
      if (!res.found) {
        return { result: { ok: false, error: res.error } };
      }

      const s = res.stats;
      return {
        result: {
          ok: true,
          username: s.username,
          ranking: s.ranking,
          solved: s.solved,
          totals: s.totals,
          acceptanceRate: s.submissions.acceptanceRate,
          currentStreak: s.calendar.currentStreak,
          maxStreak: s.calendar.maxStreak,
          activeDays: s.calendar.activeDays,
          contest: s.contest,
          recentSubmissions: s.recentSubmissions.slice(0, 5),
        },
        action: {
          type: 'leetcode_stats',
          summary: `LeetCode @${s.username}: ${s.solved.total} solved (${s.solved.easy}E/${s.solved.medium}M/${s.solved.hard}H)`,
        },
      };
    } catch (err) {
      return {
        result: { ok: false, error: err?.message || 'Unable to fetch LeetCode stats right now.' },
      };
    }
  }

  return { result: { ok: false, error: `Unknown LeetCode tool: ${toolName}` } };
}
