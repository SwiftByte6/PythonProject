'use client';
import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

/**
 * Returns { currentStreak, longestStreak, weeklyActivity, totalCompletedToday, loading }
 * weeklyActivity is boolean[7] Mon–Sun for the current ISO week.
 */
export function useStreak() {
  const [data, setData] = useState({
    currentStreak: null,
    longestStreak: null,
    weeklyActivity: null,
    totalCompletedToday: 0,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;

    async function fetchStreak() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token) {
          if (!cancelled) setData((d) => ({ ...d, loading: false }));
          return;
        }

        const res = await fetch('/api/streak', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          if (!cancelled) setData((d) => ({ ...d, loading: false }));
          return;
        }

        const json = await res.json();
        if (!cancelled) {
          setData({
            currentStreak: json.currentStreak ?? 0,
            longestStreak: json.longestStreak ?? 0,
            weeklyActivity: json.weeklyActivity ?? Array(7).fill(false),
            totalCompletedToday: json.totalCompletedToday ?? 0,
            loading: false,
          });
        }
      } catch {
        if (!cancelled) setData((d) => ({ ...d, loading: false }));
      }
    }

    fetchStreak();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'INITIAL_SESSION') return;
      fetchStreak();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  return data;
}
