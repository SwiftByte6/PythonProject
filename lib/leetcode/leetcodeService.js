import { LeetCode } from 'leetcode-query';
import { isMissingRelationError } from '@/lib/companion/supabaseErrors';
import { listKiaMemories, saveOrSuggestKiaMemory, deleteKiaMemory } from '@/lib/lifeContext/kiaMemoryService';

const LEETCODE_TIMEOUT_MS = 10000;
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{1,40}$/;

let leetcodeClient = null;
function getClient() {
  if (!leetcodeClient) {
    leetcodeClient = new LeetCode();
  }
  return leetcodeClient;
}

function withTimeout(promise, ms = LEETCODE_TIMEOUT_MS, label = 'LeetCode request') {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out.`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function parseSubmissionCalendar(rawCalendar) {
  if (!rawCalendar) {
    return {
      totalSubmissionsLastYear: 0,
      activeDays: 0,
      currentStreak: 0,
      maxStreak: 0,
    };
  }

  let map = {};
  try {
    map = typeof rawCalendar === 'string' ? JSON.parse(rawCalendar) : rawCalendar;
  } catch {
    return {
      totalSubmissionsLastYear: 0,
      activeDays: 0,
      currentStreak: 0,
      maxStreak: 0,
    };
  }

  const dayCounts = new Map();
  let totalSubmissionsLastYear = 0;

  for (const [tsStr, countRaw] of Object.entries(map || {})) {
    const tsSec = Number(tsStr);
    const count = Number(countRaw) || 0;
    if (!Number.isFinite(tsSec) || count <= 0) continue;
    const dayKey = Math.floor(tsSec / 86400);
    dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + count);
    totalSubmissionsLastYear += count;
  }

  const sortedDays = Array.from(dayCounts.keys()).sort((a, b) => a - b);
  let maxStreak = 0;
  let running = 0;
  let prev = null;

  for (const day of sortedDays) {
    if (prev !== null && day === prev + 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > maxStreak) maxStreak = running;
    prev = day;
  }

  const todayDay = Math.floor(Date.now() / 1000 / 86400);
  let currentStreak = 0;
  let cursor = dayCounts.has(todayDay) ? todayDay : dayCounts.has(todayDay - 1) ? todayDay - 1 : null;
  while (cursor !== null && dayCounts.has(cursor)) {
    currentStreak += 1;
    cursor -= 1;
  }

  return {
    totalSubmissionsLastYear,
    activeDays: sortedDays.length,
    currentStreak,
    maxStreak,
  };
}

function getDiffCount(list, difficulty) {
  const item = (list || []).find(
    (entry) => String(entry?.difficulty || '').toLowerCase() === difficulty.toLowerCase()
  );
  return {
    count: Number(item?.count) || 0,
    submissions: Number(item?.submissions) || 0,
  };
}

export function normalizeLeetCodeUsername(raw) {
  const clean = String(raw || '')
    .trim()
    .replace(/^https?:\/\/(?:www\.)?leetcode\.com\/(?:u\/)?/i, '')
    .replace(/\/+$/, '')
    .replace(/^@/, '');
  return clean;
}

export async function fetchLeetCodeProfile(rawUsername) {
  const username = normalizeLeetCodeUsername(rawUsername);
  if (!username || !USERNAME_REGEX.test(username)) {
    return {
      found: false,
      error: 'Please provide a valid LeetCode username (letters, numbers, _ or -).',
    };
  }

  const client = getClient();
  const [userRes, contestRes] = await Promise.allSettled([
    withTimeout(client.user(username), LEETCODE_TIMEOUT_MS, 'LeetCode profile lookup'),
    withTimeout(client.user_contest_info(username), LEETCODE_TIMEOUT_MS, 'LeetCode contest lookup'),
  ]);

  if (userRes.status === 'rejected') {
    throw userRes.reason;
  }

  const profileData = userRes.value;
  const matched = profileData?.matchedUser;
  if (!matched) {
    return {
      found: false,
      error: `LeetCode user "${username}" was not found.`,
    };
  }

  const acList = matched.submitStats?.acSubmissionNum || [];
  const totalSubList = matched.submitStats?.totalSubmissionNum || [];
  const allQuestions = profileData.allQuestionsCount || [];

  const solvedAll = getDiffCount(acList, 'All');
  const solvedEasy = getDiffCount(acList, 'Easy');
  const solvedMedium = getDiffCount(acList, 'Medium');
  const solvedHard = getDiffCount(acList, 'Hard');

  const totalSubAll = getDiffCount(totalSubList, 'All');
  const acceptanceRate =
    totalSubAll.submissions > 0
      ? Number(((solvedAll.submissions / totalSubAll.submissions) * 100).toFixed(1))
      : 0;

  const calendar = parseSubmissionCalendar(matched.submissionCalendar);
  const contestRanking =
    contestRes.status === 'fulfilled' ? contestRes.value?.userContestRanking || null : null;

  return {
    found: true,
    stats: {
      username: matched.username || username,
      profileUrl: `https://leetcode.com/u/${encodeURIComponent(matched.username || username)}/`,
      realName: matched.profile?.realName || null,
      avatar: matched.profile?.userAvatar || null,
      ranking: Number(matched.profile?.ranking) || null,
      reputation: Number(matched.profile?.reputation) || 0,
      starRating: Number(matched.profile?.starRating) || 0,
      countryName: matched.profile?.countryName || null,
      company: matched.profile?.company || null,
      school: matched.profile?.school || null,
      aboutMe: matched.profile?.aboutMe || null,
      skillTags: Array.isArray(matched.profile?.skillTags) ? matched.profile.skillTags : [],
      contributions: {
        points: Number(matched.contributions?.points) || 0,
        questionCount: Number(matched.contributions?.questionCount) || 0,
        testcaseCount: Number(matched.contributions?.testcaseCount) || 0,
      },
      solved: {
        total: solvedAll.count,
        easy: solvedEasy.count,
        medium: solvedMedium.count,
        hard: solvedHard.count,
      },
      totals: {
        total: getDiffCount(allQuestions, 'All').count,
        easy: getDiffCount(allQuestions, 'Easy').count,
        medium: getDiffCount(allQuestions, 'Medium').count,
        hard: getDiffCount(allQuestions, 'Hard').count,
      },
      submissions: {
        accepted: solvedAll.submissions,
        total: totalSubAll.submissions,
        acceptanceRate,
      },
      calendar,
      contest: contestRanking
        ? {
            attendedCount: Number(contestRanking.attendedContestsCount) || 0,
            rating: contestRanking.rating ? Math.round(Number(contestRanking.rating)) : null,
            globalRanking: Number(contestRanking.globalRanking) || null,
            totalParticipants: Number(contestRanking.totalParticipants) || null,
            topPercentage:
              contestRanking.topPercentage !== undefined && contestRanking.topPercentage !== null
                ? Number(contestRanking.topPercentage)
                : null,
            badge: contestRanking.badge?.name || null,
          }
        : null,
      badges: (matched.badges || []).slice(0, 6).map((b) => ({
        id: b.id,
        name: b.displayName,
        icon: b.icon?.startsWith('http') ? b.icon : b.icon ? `https://leetcode.com${b.icon}` : null,
      })),
      recentSubmissions: (profileData.recentSubmissionList || []).slice(0, 6).map((s) => ({
        title: s.title,
        titleSlug: s.titleSlug,
        status: s.statusDisplay,
        lang: s.lang,
        timestamp: Number(s.timestamp) || null,
      })),
      fetchedAt: new Date().toISOString(),
    },
  };
}

export async function fetchLeetCodeDailyChallenge() {
  const client = getClient();
  const daily = await withTimeout(client.daily(), LEETCODE_TIMEOUT_MS, 'LeetCode daily challenge');
  if (!daily?.question) return null;

  return {
    date: daily.date,
    link: daily.link ? `https://leetcode.com${daily.link}` : 'https://leetcode.com/problemset/',
    id: daily.question.frontendQuestionId,
    title: daily.question.title,
    titleSlug: daily.question.titleSlug,
    difficulty: daily.question.difficulty,
    acRate:
      typeof daily.question.acRate === 'number'
        ? Number(daily.question.acRate.toFixed(1))
        : null,
    topicTags: (daily.question.topicTags || []).map((t) => t.name).slice(0, 5),
  };
}

export async function resolveStoredLeetCodeUsername(authedSupabase, user) {
  if (user?.leetcodeUsername) {
    return normalizeLeetCodeUsername(user.leetcodeUsername);
  }

  try {
    const { memories, tableMissing } = await listKiaMemories(authedSupabase, user.id, {
      status: 'approved',
      search: 'LeetCode username:',
      limit: 5,
    });
    if (!tableMissing && memories.length > 0) {
      const match = memories[0].content.match(/LeetCode username:\s*([a-zA-Z0-9_-]+)/i);
      if (match?.[1]) return match[1];
    }
  } catch {
    // Ignore memory lookup failure
  }

  try {
    const { data, error } = await authedSupabase
      .from('personal_facts')
      .select('content')
      .eq('user_id', user.id)
      .eq('title', 'LeetCode Account')
      .limit(1);
    if (!error && data?.[0]?.content) {
      const match = data[0].content.match(/username:\s*([a-zA-Z0-9_-]+)/i);
      if (match?.[1]) return match[1];
    }
  } catch (err) {
    if (!isMissingRelationError(err)) {
      console.warn('Could not read fallback LeetCode fact:', err?.message || err);
    }
  }

  return null;
}

export async function syncLeetCodeAccountMemory(authedSupabase, userId, stats) {
  if (!stats?.username) return;

  try {
    const { memories, tableMissing } = await listKiaMemories(authedSupabase, userId, {
      search: 'LeetCode username:',
      limit: 10,
    });
    if (!tableMissing) {
      for (const mem of memories) {
        if (/^User's LeetCode username:/i.test(mem.content)) {
          await deleteKiaMemory(authedSupabase, userId, mem.id);
        }
      }

      const contestPart = stats.contest?.rating ? `, Contest rating: ${stats.contest.rating}` : '';
      const summaryContent = `User's LeetCode username: ${stats.username} (${stats.solved.total} solved — ${stats.solved.easy}E/${stats.solved.medium}M/${stats.solved.hard}H${contestPart})`;

      await saveOrSuggestKiaMemory(authedSupabase, userId, {
        memory_type: 'profile',
        category: 'fact',
        content: summaryContent,
        status: 'approved',
        importance: 5,
        confidence: 1.0,
        source: {
          source_type: 'manual',
          source_excerpt: summaryContent,
        },
      });
    }
  } catch (err) {
    console.warn('Could not sync LeetCode summary to kia_memory:', err?.message || err);
  }
}

export async function clearLeetCodeAccountMemory(authedSupabase, userId) {
  try {
    const { memories, tableMissing } = await listKiaMemories(authedSupabase, userId, {
      search: 'LeetCode username:',
      limit: 10,
    });
    if (!tableMissing) {
      for (const mem of memories) {
        if (/^User's LeetCode username:/i.test(mem.content)) {
          await deleteKiaMemory(authedSupabase, userId, mem.id);
        }
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}
