"use client";
import React, { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const PAGE = 20;
const MONEY_IN = ['deposit', 'match_winning', 'pvp_winning', 'bonus_reward', 'refund'];

export function AdminPlayerHistory({ player, onClose }: { player: any; onClose: () => void }) {
  const [tab, setTab] = useState<'money' | 'matches' | 'info'>('money');
  const [tx, setTx] = useState<any[]>([]);
  const [regs, setRegs] = useState<any[]>([]);
  const [txMore, setTxMore] = useState(false);
  const [regMore, setRegMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadTx = useCallback(async (offset: number) => {
    const { data } = await supabase.from('transactions').select('*').eq('user_id', player.id)
      .order('created_at', { ascending: false }).range(offset, offset + PAGE - 1);
    const l = data || [];
    setTxMore(l.length === PAGE);
    setTx((p) => (offset === 0 ? l : [...p, ...l]));
  }, [player.id]);

  const loadRegs = useCallback(async (offset: number) => {
    const { data } = await supabase.from('tournament_registrations').select('*, tournaments(match_code, title, status)')
      .eq('user_id', player.id).order('created_at', { ascending: false }).range(offset, offset + PAGE - 1);
    const l = data || [];
    setRegMore(l.length === PAGE);
    setRegs((p) => (offset === 0 ? l : [...p, ...l]));
  }, [player.id]);

  useEffect(() => {
    (async () => { setLoading(true); await Promise.all([loadTx(0), loadRegs(0)]); setLoading(false); })();
  }, [loadTx, loadRegs]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center">
      <div className="bg-[#151A23] border border-white/10 rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[85vh] flex flex-col">
        <div className="p-4 flex items-center justify-between border-b border-white/5">
          <div className="min-w-0">
            <p className="text-sm font-black text-white uppercase truncate">{player.in_game_name || 'Player'}</p>
            <p className="text-[11px] text-slate-400 font-mono">UID {player.free_fire_uid || 'Not set'}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 p-1"><X size={20} /></button>
        </div>
        <div className="grid grid-cols-3 gap-2 p-3">
          {([['money', 'Money'], ['matches', 'Matches'], ['info', 'Info']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`py-2 rounded-xl text-[11px] font-black uppercase border ${tab === k ? 'bg-[#FF4D00] text-black border-[#FF4D00]' : 'bg-[#0B0E14] text-slate-400 border-white/5'}`}>{l}</button>
          ))}
        </div>
        <div className="overflow-y-auto px-3 pb-4 space-y-2">
          {loading && <p className="text-center text-xs text-slate-500 py-6">Loading...</p>}

          {!loading && tab === 'money' && (
            <>
              {tx.length === 0 && <p className="text-center text-xs text-slate-500 py-6">Koi transaction nahi</p>}
              {tx.map((t) => {
                const inn = MONEY_IN.includes(t.type);
                return (
                  <div key={t.id} className="bg-[#0B0E14] rounded-xl p-3 flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-black text-white uppercase">{String(t.type).replace('_', ' ')}</p>
                      <p className="text-[10px] text-slate-500 truncate">{t.description}</p>
                      <p className="text-[10px] text-slate-600">{new Date(t.created_at).toLocaleString()}</p>
                    </div>
                    <span className={`text-sm font-black shrink-0 ${inn ? 'text-emerald-400' : 'text-red-400'}`}>{inn ? '+' : '-'}{t.amount}</span>
                  </div>
                );
              })}
              {txMore && <button onClick={() => loadTx(tx.length)} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>}
            </>
          )}

          {!loading && tab === 'matches' && (
            <>
              {regs.length === 0 && <p className="text-center text-xs text-slate-500 py-6">Koi match nahi khela</p>}
              {regs.map((r) => (
                <div key={r.id} className="bg-[#0B0E14] rounded-xl p-3 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-black text-[#FF4D00]">{r.tournaments?.match_code || '—'}</p>
                    <p className="text-xs font-bold text-white truncate">{r.tournaments?.title || 'Match'}</p>
                    <p className="text-[10px] text-slate-500">{r.status}{r.status === 'played' ? ` • ${r.kills || 0} kills • rank ${r.placement_rank ?? '-'}` : ''}</p>
                  </div>
                  {Number(r.winning_cash_earned) > 0 && <span className="text-sm font-black text-emerald-400 shrink-0">+{r.winning_cash_earned}</span>}
                </div>
              ))}
              {regMore && <button onClick={() => loadRegs(regs.length)} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>}
            </>
          )}

          {!loading && tab === 'info' && (
            <div className="bg-[#0B0E14] rounded-xl p-3 text-xs space-y-1.5 text-slate-400">
              <p>Email: <span className="text-white">{player.email || '—'}</span></p>
              <p>UPI: <span className="text-white font-mono">{player.upi_id || '—'}</span></p>
              <p>Referral code: <span className="text-white font-mono">{player.referral_code || '—'}</span></p>
              <p>VIP: <span className="text-white">{player.is_vip ? `${player.vip_tier || ''} till ${player.vip_expires_at ? new Date(player.vip_expires_at).toLocaleDateString() : '—'}` : 'No'}</span></p>
              <p>Joined: <span className="text-white">{player.created_at ? new Date(player.created_at).toLocaleDateString() : '—'}</span></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
