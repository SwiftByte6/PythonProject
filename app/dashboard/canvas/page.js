'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { CanvasBoard } from '@/components/CanvasBoard';

export default function DashboardCanvasPage() {
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setUserId(user?.id || null);
      } catch (error) {
        console.error('Error getting user:', error);
      } finally {
        setLoading(false);
      }
    };

    getUser();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center w-full h-96 bg-white border-2 border-black rounded-lg">
        <div className="text-black font-medium">Loading canvas...</div>
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex items-center justify-center w-full h-96 bg-white border-2 border-black rounded-lg">
        <div className="text-black font-medium">Please log in to use the canvas.</div>
      </div>
    );
  }

  return <CanvasBoard userId={userId} />;
}
