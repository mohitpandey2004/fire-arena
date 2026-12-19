"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { getMe, clearMe } from '@/lib/userData';
import { NotificationBell } from '@/components/NotificationBell';
import { AppButton } from '@/components/AppButton';
import { ShieldAlert, Wallet, LogIn, User, Coins } from 'lucide-react';

export function Header() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [totalBalance, setTotalBalance] = useState<number>(0);

  useEffect(() => {
    let alive = true;
    async function loadUser(force = false) {
      const me = await getMe(force);
      if (!alive) return;
      if (!me) { setUser(null); setProfile(null); setTotalBalance(0); return; }
      setUser({ id: me.userId });
      if (me.profile) setProfile(me.profile);
      const w: any = me.wallet;
      if (w) setTotalBalance((Number(w.deposit_balance) || 0) + (Number(w.winning_balance) || 0) + (Number(w.bonus_balance) || 0));
    }
    loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' && !window.location.pathname.startsWith('/auth/reset')) {
        window.location.href = '/auth/reset';
        return;
      }
      if (event === 'SIGNED_OUT') { clearMe(); loadUser(true); }
      else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') loadUser(event === 'USER_UPDATED');
    });
    const onRefresh = () => loadUser(true);
    window.addEventListener('fa-theme-change', onRefresh);
    window.addEventListener('fa-wallet-change', onRefresh);
    return () => {
      alive = false;
      authListener.subscription.unsubscribe();
      window.removeEventListener('fa-theme-change', onRefresh);
      window.removeEventListener('fa-wallet-change', onRefresh);
    };
  }, []);

  const vipOn = !!profile?.is_vip && !!profile?.vip_expires_at && new Date(profile.vip_expires_at).getTime() > Date.now();
  const vipPro = vipOn && profile?.vip_tier === 'pro';
  const isAdmin = profile?.role === 'admin' || profile?.role === 'moderator';

  return (
    <header className="sticky top-0 z-40 bg-[#0B0E14] border-b border-white/5 px-3 lg:px-8 py-3 flex items-center justify-between max-w-7xl mx-auto w-full">
      <Link href="/" className="flex items-center gap-1.5 shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192x192.png" alt="Fire Arena" className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl object-cover shadow-lg shadow-[#FF4D00]/25" />
        <div>
          <span className="font-black italic tracking-wider text-sm sm:text-base lg:text-lg text-white">FIRE</span>
          <span className="font-black italic tracking-wider text-sm sm:text-base lg:text-lg text-[#FF4D00] ml-1">ARENA</span>
        </div>
      </Link>

      {/* Desktop Navigation */}
      <nav className="hidden lg:flex items-center gap-6">
        <Link href="/" className="text-sm font-bold text-white hover:text-[#FF4D00] transition-colors">Tournaments</Link>
        <Link href="/challenges" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">PvP Challenges</Link>
        <Link href="/voice" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">🎧 Voice</Link>
        <Link href="/my-matches" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">My Matches</Link>
        <Link href="/leaderboard" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">🏆 Leaderboard</Link>
        <Link href="/challenges?tab=guilds" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">Guild Wars</Link>
        <Link href="/challenges?tab=vip" className="text-sm font-bold text-[#FFB800] hover:text-[#FF4D00] transition-colors">👑 VIP Pass</Link>
      </nav>

      {/* Right Controls (Mobile & Desktop) */}
      <div className="flex items-center gap-1.5 sm:gap-3">
        <AppButton />
        <a
  href="https://arena-games-ten.vercel.app"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Games"
  className="px-2 sm:px-2.5 py-1.5 rounded-full bg-[#FF4D00]/15 border border-[#FF4D00]/60 text-[#FF4D00] text-xs font-black flex items-center gap-1 hover:bg-[#FF4D00]/25 transition-colors"
>
  🎮 <span className="hidden sm:inline">Games</span>
</a>
        {user ? (
          <>
            {/* Direct Admin Button (Visible on Mobile & Desktop for Admin) */}
            {isAdmin && (
              <Link 
                href="/admin" 
                className="px-2.5 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 rounded-full text-xs font-black flex items-center gap-1 shadow-sm transition-all"
              >
                <ShieldAlert size={14} className="text-red-400" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}

            <Link href="/wallet" className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#151A23] border border-[#FFB800]/40 hover:border-[#FFB800] transition-colors shadow-inner">
              <Wallet size={14} className="text-[#FFB800] hidden sm:block" />
              <span className="text-xs font-black text-[#FFB800] flex items-center gap-0.5"><Coins size={12} />{totalBalance.toFixed(0)}</span>
              <span className="text-[10px] font-black text-white bg-[#FF4D00] rounded-full w-4 h-4 hidden sm:flex items-center justify-center ml-0.5">+</span>
            </Link>

            <NotificationBell />

            <Link
              href="/profile"
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#151A23] border flex items-center justify-center hover:text-white ${vipOn ? (vipPro ? 'border-fuchsia-400 text-fuchsia-300 shadow-md shadow-fuchsia-500/40' : 'border-[#FFB800] text-[#FFB800] shadow-md shadow-[#FFB800]/40') : 'border-white/5 text-slate-300'}`}
            >
              <User size={15} />
              {vipOn && <span className="absolute -top-2 -right-1 text-[11px] leading-none">👑</span>}
            </Link>
          </>
        ) : (
          <Link href="/auth" className="px-3 sm:px-4 py-1.5 rounded-xl bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
            <LogIn size={14} /> Login
          </Link>
        )}
      </div>
    </header>
  );
}
