"use client";
import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

export type SiteTheme = 'normal' | 'gold' | 'pro';

// Works out which theme a player should currently see.
export function resolveTheme(profile: any): { theme: SiteTheme; until: number; allowed: SiteTheme[] } {
  const until = profile?.vip_expires_at ? new Date(profile.vip_expires_at).getTime() : 0;
  const active = !!profile?.is_vip && until > Date.now();
  if (!active) return { theme: 'normal', until: 0, allowed: ['normal'] };
  const tier: SiteTheme = profile?.vip_tier === 'pro' ? 'pro' : 'gold';
  const allowed: SiteTheme[] = tier === 'pro' ? ['normal', 'gold', 'pro'] : ['normal', 'gold'];
  const pref = profile?.theme_pref as SiteTheme | null;
  const theme = pref && allowed.includes(pref) ? pref : tier;
  return { theme, until, allowed };
}

export function applyTheme(theme: SiteTheme, until: number) {
  try {
    const root = document.documentElement;
    if (theme === 'normal') {
      root.removeAttribute('data-theme');
      localStorage.removeItem('fa_theme');
    } else {
      root.setAttribute('data-theme', theme);
      localStorage.setItem('fa_theme', JSON.stringify({ theme, until }));
    }
  } catch {}
}

const LABELS: Record<SiteTheme, { name: string; dot: string }> = {
  normal: { name: 'Normal', dot: 'linear-gradient(135deg,#FF4D00,#FF7700)' },
  gold: { name: 'VIP Gold', dot: 'linear-gradient(135deg,#FFE08A,#FFB800,#FF8A00)' },
  pro: { name: 'Pro Elite', dot: 'linear-gradient(135deg,#22D3EE,#D946EF,#7C3AED)' },
};

export function ThemePicker({ profile, onChanged }: { profile: any; onChanged?: () => void }) {
  const { theme, until, allowed } = resolveTheme(profile);
  const [busy, setBusy] = useState(false);
  if (allowed.length < 2) return null;

  const choose = async (t: SiteTheme) => {
    if (busy || t === theme) return;
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await supabase.from('profiles').update({ theme_pref: t }).eq('id', session.user.id);
      applyTheme(t, until);
      onChanged?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#151A23] p-4">
      <div className="text-[11px] font-black uppercase tracking-wider text-slate-300 mb-1">Website Theme</div>
      <div className="text-[10px] text-slate-500 mb-3">Choose how the whole app looks. Your VIP themes work until your pass expires.</div>
      <div className="grid grid-cols-3 gap-2">
        {allowed.map((t) => (
          <button
            key={t}
            onClick={() => choose(t)}
            disabled={busy}
            className={`rounded-xl p-2.5 border text-center transition-all active:scale-95 ${theme === t ? 'border-white/70 bg-white/10' : 'border-white/10 bg-white/5'}`}
          >
            <span className="block w-8 h-8 mx-auto rounded-full mb-1.5" style={{ background: LABELS[t].dot }} />
            <span className="block text-[10px] font-black uppercase text-white">{LABELS[t].name}</span>
            <span className="block text-[9px] text-slate-400">{theme === t ? 'Selected' : 'Tap to use'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

