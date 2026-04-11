'use client';
import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

const COLORS = ['#EF4444', '#F97316', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899'];

export function useUserIdentity() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        let isMounted = true;

        const loadCurrentUser = async () => {
            const { data: sessionData } = await supabase.auth.getSession();
            const accessToken = sessionData.session?.access_token;

            if (!accessToken) {
                if (isMounted) setUser(null);
                return;
            }

            const response = await fetch('/api/user', {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (!response.ok) {
                if (isMounted) setUser(null);
                return;
            }

            const payload = await response.json();
            const apiUser = payload?.user;

            if (!apiUser?.id) {
                if (isMounted) setUser(null);
                return;
            }

            const normalizedUser = {
                id: apiUser.id,
                name: apiUser.name || apiUser.email || 'User',
                email: apiUser.email,
                gender: apiUser.gender || null,
                color: COLORS[Math.abs(apiUser.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % COLORS.length],
                avatarUrl: apiUser.avatarUrl || null,
            };

            if (isMounted) {
                setUser(normalizedUser);
            }
        };

        loadCurrentUser();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange(() => {
            loadCurrentUser();
        });

        return () => {
            isMounted = false;
            subscription.unsubscribe();
        };
    }, []);

    return user;
}
