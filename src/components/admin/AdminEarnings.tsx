"use client";
import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { Coin } from '@/components/Coin';

const fmt = (n: any) => Math.round(Number(n) || 0).toLocaleString('en-IN');

export function AdminEarnings() {
  const [days, setDays] = useState<any[]>([]);
  const [range, setRange] = useState(7);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = async (n: number) => {
    setLoading(true); setErr('');
    const { data, error } = await supabase.rpc('admin_daily_report', { p_days: n });
    if (error || data?.error) setErr(error?.message || data?.error);
    else setDays(data?.days || []);
    setLoading(false);
  };
  useEffect(() => { load(range); }, [range]);

  const sum = (k: string) => days.reduce((a, d) => a + Number(d[k] || 0), 0);
  const today = days[0];
  const Box = ({ label, v, color }: { label: string; v: any; color?: string }) => (
    <div className="bg-[#151A23] border border-white/5 rounded-2xl p-3">
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`text-xl font-black mt-1 whitespace-nowrap ${color || 'text-white'}`}><Coin s={16} />{fmt(v)}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex-1 grid grid-cols-3 gap-2">
          {[7, 14, 30].map((n) => (
            <button key={n} onClick={() => setRange(n)} className={`py-2.5 rounded-xl text-[11px] font-black uppercase border ${range === n ? 'bg-[#FF4D00] text-black border-[#FF4D00]' : 'bg-[#151A23] text-slate-400 border-white/5'}`}>{n} din</button>
          ))}
        </div>
        <button onClick={() => load(range)} className="p-2.5 bg-[#151A23] border border-white/10 rounded-xl text-slate-300"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button>
      </div>

      {err && <p className="text-center text-red-400 text-sm py-4">{err}</p>}
      {!err && today && (
        <>
          <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">Aaj</p>
          <div className="grid grid-cols-2 gap-2">
            <Box label="Profit" v={today.profit} color={Number(today.profit) >= 0 ? 'text-[#00E676]' : 'text-red-400'} />
            <Box label="Entry fees" v={today.entry_fees} />
            <Box label="Deposit aaya" v={today.deposits} color="text-[#00E676]" />
            <Box label="Withdraw gaya" v={today.withdrawals} color="text-red-400" />
          </div>

          <p className="text-[11px] font-black uppercase tracking-widest text-slate-500 pt-2">Pichhle {range} din</p>
          <div className="grid grid-cols-2 gap-2">
            <Box label="Profit" v={sum('profit')} color={sum('profit') >= 0 ? 'text-[#00E676]' : 'text-red-400'} />
            <Box label="Entry + VIP" v={sum('entry_fees') + sum('vip')} />
            <Box label="Prize diya" v={sum('prizes')} color="text-[#FFB800]" />
            <Box label="Net cash (dep - wd)" v={sum('deposits') - sum('withdrawals')} />
          </div>
          <p className="text-[10px] text-slate-500">Profit = entry fees + VIP - jeeti hui prize. Refund wali entry gini nahi jaati.</p>

          <p className="text-[11px] font-black uppercase tracking-widest text-slate-500 pt-2">Din ke hisaab se</p>
          {days.map((d) => (
            <div key={d.day} className="bg-[#151A23] border border-white/5 rounded-2xl p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black text-white">{new Date(d.day + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'short' })}</p>
                <p className={`text-sm font-black ${Number(d.profit) >= 0 ? 'text-[#00E676]' : 'text-red-400'}`}>{Number(d.profit) >= 0 ? '+' : ''}{fmt(d.profit)}</p>
              </div>
              <div className="grid grid-cols-3 gap-1 mt-2 text-[10px] text-slate-400">
                <span>Joins {d.joins}</span><span>Entry {fmt(d.entry_fees)}</span><span>Prize {fmt(d.prizes)}</span>
                <span>Dep {fmt(d.deposits)}</span><span>WD {fmt(d.withdrawals)}</span><span>VIP {fmt(d.vip)}</span>
              </div>
            </div>
          ))}
        </>
      )}
      {loading && !today && <p className="text-center text-xs text-slate-500 py-6">Loading...</p>}
    </div>
  );
}
