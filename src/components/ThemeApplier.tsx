"use client";
import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getMe } from '@/lib/userData';
import { resolveTheme, applyTheme } from '@/components/ThemePicker';

// Applies the player's VIP theme to the whole website (and removes it when the pass expires).
export function ThemeApplier() {
  useEffect(() => {
    let alive = true;
    const run = async (force = false) => {
      try {
        const me = await getMe(force);
        if (!alive) return;
        if (!me) { applyTheme('normal', 0); return; }
        const r = resolveTheme(me.profile);
        applyTheme(r.theme, r.until);
      } catch {}
    };
    run();
    const { data: sub } = supabase.auth.onAuthStateChange((e) => {
      if (e === 'SIGNED_OUT') applyTheme('normal', 0);
      else if (e === 'SIGNED_IN' || e === 'USER_UPDATED') run(false);
    });
    const onChange = () => run(true);
    window.addEventListener('fa-theme-change', onChange);
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
      window.removeEventListener('fa-theme-change', onChange);
    };
  }, []);
  return null;
}
