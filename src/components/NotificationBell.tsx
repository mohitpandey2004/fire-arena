"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

// Bell with unread count. One tiny count query; refreshes when the page is opened again.
export function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { if (alive) setCount(0); return; }
        const { count: c } = await supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', session.user.id)
          .eq('is_read', false);
        if (alive) setCount(c || 0);
      } catch {}
    };
    load();
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('fa-notif-change', load);
    const { data: sub } = supabase.auth.onAuthStateChange((e) => { if (e === 'SIGNED_IN' || e === 'SIGNED_OUT') load(); });
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('fa-notif-change', load);
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <Link
      href="/notifications"
      aria-label="Notifications"
      className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#151A23] border border-white/5 flex items-center justify-center text-slate-300 hover:text-white"
    >
      <Bell size={15} />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF2A4D] text-white text-[9px] font-black flex items-center justify-center">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  );
}

