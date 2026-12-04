"use client";
import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { resolveTheme, applyTheme } from '@/components/ThemePicker';

// Applies the player's VIP theme to the whole website (and removes it when the pass expires).
export function ThemeApplier() {
  useEffect(() => {
    let alive = true;
    const run = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { applyTheme('normal', 0); return; }
        const { data } = await supabase
          .from('profiles')
          .select('is_vip, vip_tier, vip_expires_at, theme_pref')
          .eq('id', session.user.id)
          .maybeSingle();
        if (!alive) return;
        const r = resolveTheme(data);
        applyTheme(r.theme, r.until);
      } catch {}
    };
    run();
    const { data: sub } = supabase.auth.onAuthStateChange((e) => {
      if (e === 'SIGNED_OUT') applyTheme('normal', 0);
      else if (e === 'SIGNED_IN' || e === 'USER_UPDATED') run();
    });
    const onChange = () => run();
    window.addEventListener('fa-theme-change', onChange);
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
      window.removeEventListener('fa-theme-change', onChange);
    };
  }, []);
  return null;
}

