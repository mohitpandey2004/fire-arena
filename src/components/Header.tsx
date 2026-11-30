"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { Flame, ShieldAlert, Wallet, Bell, LogIn, User } from 'lucide-react';

export function Header() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [totalBalance, setTotalBalance] = useState<number>(0);

  useEffect(() => {
    async function loadUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        if (prof) setProfile(prof);

        const { data: wall } = await supabase
          .from('wallets')
          .select('*')
          .eq('user_id', session.user.id)
          .single();
        if (wall) {
          const tot = (Number(wall.deposit_balance) || 0) + (Number(wall.winning_balance) || 0) + (Number(wall.bonus_balance) || 0);
          setTotalBalance(tot);
        }
      }
    }
    loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = profile?.role === 'admin' || profile?.role === 'moderator';

  return (
    <header className="sticky top-0 z-40 bg-[#0B0E14]/95 backdrop-blur-md border-b border-white/5 px-4 lg:px-8 py-3 flex items-center justify-between max-w-7xl mx-auto w-full">
      <Link href="/" className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] flex items-center justify-center shadow-lg shadow-[#FF4D00]/25">
          <Flame className="w-5 h-5 text-black fill-black" />
        </div>
        <div>
          <span className="font-black italic tracking-wider text-lg text-white">FIRE</span>
          <span className="font-black italic tracking-wider text-lg text-[#FF4D00] ml-1">ARENA</span>
        </div>
      </Link>

      {/* Desktop Navigation */}
      <nav className="hidden lg:flex items-center gap-6">
        <Link href="/" className="text-sm font-bold text-white hover:text-[#FF4D00] transition-colors">Tournaments</Link>
        <Link href="/challenges" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">PvP Challenges</Link>
        <Link href="/my-matches" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">My Matches</Link>
        <Link href="/challenges?tab=guilds" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">Guild Wars</Link>
        <Link href="/challenges?tab=vip" className="text-sm font-bold text-[#FFB800] hover:text-[#FF4D00] transition-colors">👑 VIP Pass</Link>
        {isAdmin && (
          <Link href="/admin" className="px-3 py-1 bg-red-500/20 border border-red-500/40 text-red-400 rounded-lg text-xs font-bold flex items-center gap-1.5">
            <ShieldAlert size={14} /> Admin Center
          </Link>
        )}
      </nav>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <Link href="/wallet" className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#151A23] border border-[#FFB800]/40 hover:border-[#FFB800] transition-colors shadow-inner">
              <Wallet size={15} className="text-[#FFB800]" />
              <span className="text-xs font-black text-[#FFB800]">₹{totalBalance.toFixed(0)}</span>
              <span className="text-[10px] font-black text-white bg-[#FF4D00] rounded-full w-4 h-4 flex items-center justify-center ml-0.5">+</span>
            </Link>
            <Link href="/profile" className="w-9 h-9 rounded-full bg-[#151A23] border border-white/5 flex items-center justify-center text-slate-300 hover:text-white">
              <User size={16} />
            </Link>
          </>
        ) : (
          <Link href="/auth" className="px-4 py-1.5 rounded-xl bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
            <LogIn size={14} /> Login
          </Link>
        )}
      </div>
    </header>
  );
}
