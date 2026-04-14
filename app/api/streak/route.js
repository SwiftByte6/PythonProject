import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/**
 * Calculates:
 *  - currentStreak: consecutive days (ending today or yesterday) with at least 1 completed todo
 *  - longestStreak: all-time best streak
 *  - weeklyActivity: boolean[7] for Mon–Sun of the current ISO week
 *  - totalCompletedToday: count of today's completed todos
 */
function computeStreak(completedAtDates) {
  if (!completedAtDates.length) {
    return { currentStreak: 0, longestStreak: 0, weeklyActivity: Array(7).fill(false), totalCompletedToday: 0 };
  }

  // Normalise each timestamp to a local date string "YYYY-MM-DD"
  const toLocalDate = (isoString) => {
    const d = new Date(isoString);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const uniqueDays = [...new Set(completedAtDates.map(toLocalDate))].sort();

  // Current streak (consecutive days ending on today or yesterday)
  const today = toLocalDate(new Date().toISOString());
  const yesterday = toLocalDate(new Date(Date.now() - 86400000).toISOString());

  let currentStreak = 0;
  let longestStreak = 0;
  let streak = 0;

  for (let i = 0; i < uniqueDays.length; i++) {
    if (i === 0) {
      streak = 1;
    } else {
      const prev = new Date(uniqueDays[i - 1]);
      const curr = new Date(uniqueDays[i]);
      const diff = (curr - prev) / 86400000;
      streak = diff === 1 ? streak + 1 : 1;
    }
    longestStreak = Math.max(longestStreak, streak);
  }

  // Walk back from today
  const lastDay = uniqueDays[uniqueDays.length - 1];
  if (lastDay === today || lastDay === yesterday) {
    let checkDate = new Date(lastDay);
    currentStreak = 0;
    for (let i = uniqueDays.length - 1; i >= 0; i--) {
      const expected = toLocalDate(checkDate.toISOString());
      if (uniqueDays[i] === expected) {
        currentStreak++;
        checkDate = new Date(checkDate.getTime() - 86400000);
      } else {
        break;
      }
    }
  }

  // Weekly activity: Mon(0)…Sun(6) of the current ISO week
  const now = new Date();
  const dowNow = now.getDay(); // 0=Sun…6=Sat
  const mondayOffset = (dowNow + 6) % 7; // days since Monday
  const monday = new Date(now);
  monday.setDate(now.getDate() - mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const weeklyActivity = Array(7).fill(false);
  const uniqueDaysSet = new Set(uniqueDays);
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getTime() + i * 86400000);
    const label = toLocalDate(d.toISOString());
    weeklyActivity[i] = uniqueDaysSet.has(label);
  }

  // Today's completions
  const totalCompletedToday = completedAtDates.filter((d) => toLocalDate(d) === today).length;

  return { currentStreak, longestStreak, weeklyActivity, totalCompletedToday };
}

export async function GET(request) {
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!token) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  // Validate token and get user
  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const userId = data.user.id;

  // Query completed todos for this user (last 365 days for longest streak)
  const authedSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const since = new Date(Date.now() - 365 * 86400000).toISOString();

  const { data: todos, error: todosError } = await authedSupabase
    .from("todos")
    .select("completed_at, created_at")
    .eq("user_id", userId)
    .eq("completed", true)
    .gte("created_at", since);

  if (todosError) {
    return NextResponse.json({ error: todosError.message }, { status: 500 });
  }

  // Use completed_at where available, fall back to created_at
  const dates = (todos || [])
    .map((t) => t.completed_at || t.created_at)
    .filter(Boolean);

  const streakData = computeStreak(dates);

  return NextResponse.json({ ...streakData, userId }, { status: 200 });
}
