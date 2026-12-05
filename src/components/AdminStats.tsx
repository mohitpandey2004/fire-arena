"use client";
import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { Coin } from '@/components/Coin';

function Card({ label, value, sub, coin, color }: { label: string; value: number | string; sub?: string; coin?: boolean; color?: string }) {
  return (
    <div className="bg-[#0B0E14] border border-white/5 rounded-2xl p-3">
      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`text-xl font-black mt-1 whitespace-nowrap ${color || 'text-white'}`}>
        {coin && <Coin s={16} />}{typeof value === 'number' ? Math.round(value).toLocaleString('en-IN') : value}
      </div>
      {sub && <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

export function AdminStats() {
  const [s, setS] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    setErr('');
    const { data, error } = await supabase.rpc('admin_stats');
    if (error || data?.error) setErr(error?.message || data?.error);
    else setS(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  if (loading && !s) return <div className="text-center py-10 text-slate-400 text-sm">Loading stats...</div>;
  if (err) return <div className="text-center py-10 text-red-400 text-sm">{err}</div>;
  if (!s) return null;

  const max = Math.max(1, ...(s.signups || []).map((x: any) => Number(x.n)));
  const circulating = Number(s.coins_deposit) + Number(s.coins_winning) + Number(s.coins_bonus);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black text-white uppercase tracking-wider">Platform Stats</h2>
        <button onClick={load} className="px-3 py-1.5 rounded-xl bg-[#151A23] border border-white/10 text-xs font-black text-slate-300 flex items-center gap-1.5">
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div>
        <div className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-2">Players</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Card label="Total Players" value={Number(s.users_total)} />
          <Card label="New Today" value={Number(s.users_today)} color="text-[#00E676]" />
          <Card label="New (7 days)" value={Number(s.users_7d)} />
          <Card label="Active VIP" value={Number(s.vip_active)} color="text-[#FFB800]" />
        </div>
      </div>

      <div className="bg-[#0B0E14] border border-white/5 rounded-2xl p-3">
        <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">New signups, last 7 days</div>
        <div className="flex items-end gap-2 h-20">
          {(s.signups || []).map((x: any) => (
            <div key={x.d} className="flex-1 flex flex-col items-center justify-end h-full">
              <div className="text-[10px] text-slate-400 mb-1">{x.n}</div>
              <div className="w-full bg-[#FF4D00] rounded-t" style={{ height: `${Math.max(4, (Number(x.n) / max) * 100)}%`, opacity: Number(x.n) ? 1 : 0.25 }} />
              <div className="text-[9px] text-slate-500 mt-1">{String(x.d).slice(8, 10)}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-2">Matches</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <Card label="Upcoming" value={Number(s.matches_upcoming)} />
          <Card label="Live / Pending" value={Number(s.matches_live)} color="text-red-400" />
          <Card label="Completed" value={Number(s.matches_completed)} />
          <Card label="Joins Today" value={Number(s.joins_today)} color="text-[#00E676]" />
          <Card label="Joins (7 days)" value={Number(s.joins_7d)} />
        </div>
      </div>

      <div>
        <div className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-2">Money (Coins)</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Card label="Deposits Pending" value={Number(s.dep_pending_sum)} coin sub={`${s.dep_pending_cnt} request(s)`} color="text-[#FFB800]" />
          <Card label="Withdrawals Pending" value={Number(s.wd_pending_sum)} coin sub={`${s.wd_pending_cnt} request(s)`} color="text-red-400" />
          <Card label="Deposited (7 days)" value={Number(s.dep_in_7d)} coin />
          <Card label="Paid Out (7 days)" value={Number(s.wd_paid_7d)} coin />
          <Card label="Deposited (all time)" value={Number(s.dep_in_total)} coin />
          <Card label="Paid Out (all time)" value={Number(s.wd_paid_total)} coin />
          <Card label="Net (in - out)" value={Number(s.dep_in_total) - Number(s.wd_paid_total)} coin color="text-[#00E676]" sub="All time" />
          <Card label="Coins with players" value={circulating} coin sub="Deposit + Winning + Bonus" />
        </div>
      </div>
    </div>
  );
}

