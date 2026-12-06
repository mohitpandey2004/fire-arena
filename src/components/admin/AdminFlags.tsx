"use client";
import React, { useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export function AdminFlags() {
  const [d, setD] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true); setErr('');
    const { data, error } = await supabase.rpc('admin_suspicious');
    if (error || data?.error) setErr(error?.message || data?.error); else setD(data);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const Section = ({ title, hint, rows, render }: { title: string; hint: string; rows: any[]; render: (r: any) => React.ReactNode }) => (
    <div className="space-y-2">
      <div>
        <p className="text-xs font-black text-white uppercase tracking-wider">{title} ({rows.length})</p>
        <p className="text-[10px] text-slate-500">{hint}</p>
      </div>
      {rows.length === 0 && <p className="text-[11px] text-emerald-400 bg-[#151A23] border border-white/5 rounded-xl px-3 py-2.5 flex items-center gap-1.5"><CheckCircle2 size={13} /> Sab theek hai</p>}
      {rows.map((r, i) => (
        <div key={i} className="bg-[#151A23] border border-amber-500/20 rounded-xl p-3 text-xs space-y-0.5">{render(r)}</div>
      ))}
    </div>
  );

  const total = d ? d.same_upi.length + d.referrers.length + d.withdraw_no_play.length + d.same_uid.length : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">{d ? (total ? `${total} cheez check karne layak` : 'Abhi sab clear hai') : ''}</p>
        <button onClick={load} className="p-2.5 bg-[#151A23] border border-white/10 rounded-xl text-slate-300"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button>
      </div>
      {err && <p className="text-center text-red-400 text-sm py-4">{err}</p>}
      {loading && !d && <p className="text-center text-xs text-slate-500 py-6">Checking...</p>}
      {d && (
        <>
          <Section title="Ek UPI, kai account" hint="Ek hi UPI par alag-alag accounts se withdrawal." rows={d.same_upi}
            render={(r) => (<><p className="font-mono font-bold text-white">{r.upi_id}</p><p className="text-slate-400">{r.accounts} accounts: {(r.players || []).join(', ')}</p></>)} />
          <Section title="Zyada referral" hint="Ek player ke 3+ referral. Zyada 'never played' matlab nakli account ho sakte hain." rows={d.referrers}
            render={(r) => (<><p className="font-bold text-white">{r.referrer} <span className="font-mono text-slate-500">({r.referral_code})</span></p><p className="text-slate-400">{r.referred} referral • {r.never_played} ne ek bhi match nahi khela</p></>)} />
          <Section title="Bina khele withdrawal" hint="Jinhone koi match nahi khela par withdrawal maanga." rows={d.withdraw_no_play}
            render={(r) => (<><p className="font-bold text-white">{r.player} <span className="font-mono text-slate-500">UID {r.free_fire_uid || '—'}</span></p><p className="text-slate-400">{r.withdrawals} withdrawal • {r.amount} coins</p></>)} />
          <Section title="Ek UID, kai account" hint="Ek hi Free Fire UID alag accounts par." rows={d.same_uid}
            render={(r) => (<><p className="font-mono font-bold text-white">{r.free_fire_uid}</p><p className="text-slate-400">{r.accounts} accounts: {(r.players || []).join(', ')}</p></>)} />
        </>
      )}
    </div>
  );
}
