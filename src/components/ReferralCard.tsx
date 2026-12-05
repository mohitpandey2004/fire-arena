"use client";
import React, { useEffect, useState } from 'react';
import { Copy, Check, Share2, Users } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

type Stats = { code: string | null; invited: number; rewarded: number; earned: number };

export function ReferralCard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase.rpc('my_referral_stats').then(({ data }) => {
      if (data) setStats(data as Stats);
    });
  }, []);

  if (!stats?.code) return null;

  const link = `${typeof window !== 'undefined' ? window.location.origin : ''}/auth?ref=${stats.code}`;
  const msg = `Join Fire Arena with my code ${stats.code} and get 10 free Coins on signup! ${link}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text: msg });
        return;
      }
    } catch {}
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="bg-[#151A23] border border-white/5 rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-400">
        <Users size={14} className="text-[#FF4D00]" /> Invite Friends, Earn 5 Coins
      </div>
      <p className="text-xs text-slate-400">
        When your friend joins with your code and plays their first paid match, you get 5 Bonus Coins (max 50 friends).
      </p>
      <div className="flex items-center justify-between bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2">
        <span className="font-mono text-base font-black text-[#FFB800] tracking-widest">{stats.code}</span>
        <button onClick={copy} className="text-slate-300 hover:text-white p-1" aria-label="Copy">
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-[#0B0E14] rounded-xl py-2"><div className="text-lg font-black text-white">{stats.invited}</div><div className="text-[10px] uppercase font-black text-slate-500">Joined</div></div>
        <div className="bg-[#0B0E14] rounded-xl py-2"><div className="text-lg font-black text-white">{stats.rewarded}</div><div className="text-[10px] uppercase font-black text-slate-500">Rewarded</div></div>
        <div className="bg-[#0B0E14] rounded-xl py-2"><div className="text-lg font-black text-[#FFB800]">{Number(stats.earned)}</div><div className="text-[10px] uppercase font-black text-slate-500">Coins</div></div>
      </div>
      <button onClick={share} className="w-full py-2.5 rounded-xl bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-sm flex items-center justify-center gap-2">
        <Share2 size={15} /> Share with Friends
      </button>
    </div>
  );
}

