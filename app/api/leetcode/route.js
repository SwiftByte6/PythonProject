import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  clearLeetCodeAccountMemory,
  fetchLeetCodeDailyChallenge,
  fetchLeetCodeProfile,
  resolveStoredLeetCodeUsername,
  syncLeetCodeAccountMemory,
} from '@/lib/leetcode/leetcodeService';

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const requestedUsername = searchParams.get('username');
    const includeDaily = searchParams.get('daily') === '1';

    const username = requestedUsername
      ? requestedUsername.trim()
      : await resolveStoredLeetCodeUsername(auth.authedSupabase, auth.user);

    if (!username) {
      return NextResponse.json(
        { connected: false, username: null, stats: null, daily: null },
        { status: 200 }
      );
    }

    const [profileRes, dailyRes] = await Promise.allSettled([
      fetchLeetCodeProfile(username),
      includeDaily ? fetchLeetCodeDailyChallenge() : Promise.resolve(null),
    ]);

    if (profileRes.status === 'rejected') {
      return NextResponse.json(
        { error: profileRes.reason?.message || 'Unable to fetch LeetCode profile right now.' },
        { status: 502 }
      );
    }

    if (!profileRes.value.found) {
      return NextResponse.json(
        { connected: false, username, error: profileRes.value.error, stats: null },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        connected: true,
        username: profileRes.value.stats.username,
        stats: profileRes.value.stats,
        daily: dailyRes.status === 'fulfilled' ? dailyRes.value : null,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch LeetCode stats.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = z
      .object({
        username: z.string().trim().min(1, 'LeetCode username is required').max(120),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid LeetCode username.' },
        { status: 400 }
      );
    }

    const profileRes = await fetchLeetCodeProfile(parsed.data.username);
    if (!profileRes.found) {
      return NextResponse.json({ error: profileRes.error }, { status: 404 });
    }

    await syncLeetCodeAccountMemory(auth.authedSupabase, auth.user.id, profileRes.stats);

    return NextResponse.json(
      {
        connected: true,
        username: profileRes.stats.username,
        stats: profileRes.stats,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to connect LeetCode account.' },
      { status: 502 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await clearLeetCodeAccountMemory(auth.authedSupabase, auth.user.id);
    return NextResponse.json({ disconnected: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to disconnect LeetCode account.' },
      { status: 500 }
    );
  }
}
