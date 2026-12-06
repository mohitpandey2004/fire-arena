"use client";
import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

const PAGE = 25;
const LABEL: { [k: string]: string } = {
  withdrawal_paid: '💸 Withdrawal paid', withdrawal_rejected: '↩️ Withdrawal rejected',
  deposit_approved: '✅ Deposit approved', deposit_rejected: '❌ Deposit rejected',
  uid_banned: '🚫 UID banned', vip_granted: '👑 VIP diya', vip_removed: '👑 VIP hataya',
  coins_adjusted: '🪙 Coins badle', match_live: '🔴 Match live', match_completed: '🏁 Match completed',
  match_cancelled: '🚫 Match cancel', match_deleted: '🗑️ Match delete',
};

export function AdminLog() {
  const [rows, setRows] = useState<any[]>([]);
  const [names, setNames] = useState<{ [id: string]: string }>({});
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (offset: number) => {
    const { data } = await supabase.from('admin_audit_log').select('*').order('created_at', { ascending: false }).range(offset, offset + PAGE - 1);
    const list = data || [];
    const ids = Array.from(new Set(list.flatMap((r: any) => [r.admin_id, r.target_user]).filter(Boolean)));
    if (ids.length) {
      const { data: ps } = await supabase.from('profiles').select('id,in_game_name,email').in('id', ids as string[]);
      setNames((p) => { const n = { ...p }; (ps || []).forEach((x: any) => { n[x.id] = x.in_game_name || x.email || 'Player'; }); return n; });
    }
    setMore(list.length === PAGE);
    setRows((p) => (offset === 0 ? list : [...p, ...list]));
  }, []);

  useEffect(() => { (async () => { setLoading(true); await load(0); setLoading(false); })(); }, [load]);

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-slate-400">Admin ne kab kya kiya. Ye apne aap likha jaata hai, badla nahi ja sakta.</p>
      {loading && <p className="text-center text-xs text-slate-500 py-6">Loading...</p>}
      {!loading && rows.length === 0 && <p className="text-center text-xs text-slate-500 py-6">Abhi koi record nahi</p>}
      {rows.map((r) => (
        <div key={r.id} className="bg-[#151A23] border border-white/5 rounded-xl p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-black text-white">{LABEL[r.action] || r.action}</p>
            <p className="text-[10px] text-slate-500 shrink-0">{new Date(r.created_at).toLocaleString()}</p>
          </div>
          {r.target_user && <p className="text-[11px] text-slate-300">Player: {names[r.target_user] || '—'}</p>}
          {r.detail && <p className="text-[11px] text-slate-500 break-words">{r.detail}</p>}
          <p className="text-[10px] text-slate-600">By {names[r.admin_id] || 'Admin'}</p>
        </div>
      ))}
      {more && <button onClick={() => load(rows.length)} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>}
    </div>
  );
}
