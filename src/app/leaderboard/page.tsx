
"use client";
import React, { useEffect, useState } from 'react';
import { Trophy, Crosshair, Gamepad2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { getMe } from '@/lib/userData';

type Row = {
  user_id: string;
  name: string;
  avatar_url: string | null;
  vip_tier: string | null;
  wins: number;
  kills: number;
  matches: number;
};

const MEDALS = ['🥇', '🥈', '🥉'];

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<'week' | 'all'>('week');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState<string | null>(null);

  useEffect(() => {
    getMe().then((me) => setMyId(me?.userId || null)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    supabase
      .rpc('get_leaderboard', { p_period: period, p_limit: 50 })
      .then(({ data }) => {
        if (cancelled) return;
        setRows((data as Row[]) || []);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [period]);

  const myIndex = myId ? rows.findIndex((r) => r.user_id === myId) : -1;

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-6">
      <div className="text-center pt-2">
        <h1 className="text-2xl font-black italic text-white tracking-wide flex items-center justify-center gap-2">
          <Trophy className="text-[#FFB800]" size={24} /> LEADERBOARD
        </h1>
        <p className="text-xs text-slate-400 mt-1">Ranked by wins, then kills. Updated after every match result.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-[#151A23] border border-white/5 rounded-2xl p-1">
        {([['week', 'This Week'], ['all', 'All Time']] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setPeriod(k)}
            className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${period === k ? 'bg-[#FF4D00] text-black' : 'text-slate-400'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {myIndex >= 0 && (
        <div className="text-center text-xs font-bold text-[#FFB800] bg-[#FFB800]/10 border border-[#FFB800]/30 rounded-xl py-2">
          Your rank: #{myIndex + 1}
        </div>
      )}

      {loading ? (
        <div className="text-center py-10 text-slate-400 text-sm">Loading...</div>
      ) : rows.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-sm bg-[#151A23] border border-white/5 rounded-2xl">
          No results yet. Play a match to get on the board!
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((r, i) => {
            const me = r.user_id === myId;
            return (
              <div
                key={r.user_id}
                className={`flex items-center gap-3 p-3 rounded-2xl border ${me ? 'bg-[#FF4D00]/10 border-[#FF4D00]/50' : 'bg-[#151A23] border-white/5'}`}
              >
                <div className="w-8 text-center font-black text-slate-300 text-sm">
                  {i < 3 ? <span className="text-xl">{MEDALS[i]}</span> : `#${i + 1}`}
                </div>
                {r.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.avatar_url} alt="" className="w-10 h-10 rounded-full object-cover border border-white/10" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#0B0E14] border border-white/10 flex items-center justify-center text-slate-300 font-black">
                    {(r.name || '?').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className={`font-black text-sm truncate ${r.vip_tier === 'pro' ? 'text-fuchsia-300' : r.vip_tier ? 'text-[#FFB800]' : 'text-white'}`}>
                    {r.vip_tier ? '👑 ' : ''}{r.name}{me ? ' (You)' : ''}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-3 mt-0.5">
                    <span className="flex items-center gap-1"><Crosshair size={11} />{Number(r.kills)}</span>
                    <span className="flex items-center gap-1"><Gamepad2 size={11} />{Number(r.matches)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-[#FFB800] leading-none">{Number(r.wins)}</div>
                  <div className="text-[10px] font-black uppercase text-slate-500">Wins</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
