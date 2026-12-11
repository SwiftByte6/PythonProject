'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { CanvasBoard } from '@/components/CanvasBoard';

export default function DashboardCanvasPage() {
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const getUser = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (active) setUserId(session?.user?.id || null);
      } catch (error) {
        console.error('Error getting session:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    getUser();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center w-full h-96 bg-white border-2 border-black rounded-lg mt-4 shadow-[6px_6px_0px_#000]">
        <div className="text-black font-medium">Loading canvas...</div>
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex items-center justify-center w-full h-96 bg-white border-2 border-black rounded-lg mt-4 shadow-[6px_6px_0px_#000]">
        <div className="text-black font-medium">Please log in to use the canvas.</div>
      </div>
    );
  }

  return <CanvasBoard userId={userId} />;
}
