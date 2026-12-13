'use client';
import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

const COLORS = ['#EF4444', '#F97316', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899'];

let cachedUser = undefined; // undefined = not yet loaded; null = logged out; object = user
let inFlightUserPromise = null;
const subscribers = new Set();

function notifySubscribers(nextUser) {
  cachedUser = nextUser;
  subscribers.forEach((cb) => cb(nextUser));
}

async function fetchUserIdentityOnce(force = false) {
  if (!force && inFlightUserPromise) {
    return inFlightUserPromise;
  }

  inFlightUserPromise = (async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (!accessToken) {
        notifySubscribers(null);
        return null;
      }

      const response = await fetch('/api/user', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        notifySubscribers(null);
        return null;
      }

      const payload = await response.json();
      const apiUser = payload?.user;

      if (!apiUser?.id) {
        notifySubscribers(null);
        return null;
      }

      const normalizedUser = {
        id: apiUser.id,
        name: apiUser.name || apiUser.email || 'User',
        email: apiUser.email,
        gender: apiUser.gender || 'female',
        color: COLORS[Math.abs(apiUser.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % COLORS.length],
        avatarUrl: apiUser.avatarUrl || null,
        leetcodeUsername: apiUser.leetcodeUsername || null,
      };

      notifySubscribers(normalizedUser);
      return normalizedUser;
    } catch {
      notifySubscribers(null);
      return null;
    } finally {
      inFlightUserPromise = null;
    }
  })();

  return inFlightUserPromise;
}

export function useUserIdentity() {
  const [user, setUser] = useState(() => (cachedUser === undefined ? null : cachedUser));

  useEffect(() => {
    let isMounted = true;
    const listener = (nextUser) => {
      if (isMounted) setUser(nextUser);
    };
    subscribers.add(listener);

    if (cachedUser !== undefined) {
      setUser(cachedUser);
    } else {
      fetchUserIdentityOnce();
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'INITIAL_SESSION') return;
      if (event === 'SIGNED_OUT') {
        notifySubscribers(null);
        return;
      }
      fetchUserIdentityOnce(true);
    });

    return () => {
      isMounted = false;
      subscribers.delete(listener);
      subscription.unsubscribe();
    };
  }, []);

  return user;
}
