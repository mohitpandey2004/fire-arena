"use client";
import React, { useState } from 'react';
import { Edit2, Crown, X } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { AdminPlayerHistory } from '@/components/admin/AdminPlayerHistory';
import { Coin } from '@/components/Coin';

export function AdminPlayers({
  players, walletMap, onEditCoins,
}: {
  players: any[];
  walletMap: { [id: string]: any };
  onEditCoins: (p: any) => void;
}) {
  const [count, setCount] = useState(20);
  const [vipFor, setVipFor] = useState<any>(null);
  const [histFor, setHistFor] = useState<any>(null);
  const [info, setInfo] = useState<any>(null);
  const [tier, setTier] = useState('gold');
  const [busy, setBusy] = useState(false);

  const openVip = async (p: any) => {
    setVipFor(p); setInfo(null);
    const { data, error } = await supabase.rpc('admin_vip_check', { p_user: p.id });
    if (error || !data?.success) { alert(error?.message || data?.error || 'Check failed'); setVipFor(null); return; }
    setInfo(data);
    const d = String(data.last_purchase_desc || '').toUpperCase();
    setTier(d.includes('PRO') ? 'pro' : 'gold');
  };

  const activate = async () => {
    if (!vipFor || !info) return;
    if (!info.purchase_still_valid && !confirm('Is player ka koi VIP payment record nahi mila (coins nahi kate). Phir bhi free me VIP dena hai?')) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('admin_grant_vip', { p_user: vipFor.id, p_tier: tier, p_days: 30 });
    setBusy(false);
    if (error || !data?.success) { alert(error?.message || data?.error || 'Failed'); return; }
    alert('VIP active ho gaya ✅');
    setVipFor(null);
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400 font-bold">{players.length} players</p>
      {players.slice(0, count).map((p) => {
        const w = walletMap[p.id];
        return (
          <div key={p.id} className="bg-[#151A23] border border-white/5 rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-white uppercase truncate">{p.in_game_name || 'Player'}</span>
                  {p.role === 'admin' && <span className="text-[9px] font-black uppercase text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">Admin</span>}
                </div>
                <p className="text-[11px] text-slate-400 font-mono">UID {p.free_fire_uid || 'Not set'}</p>
                <p className="text-[10px] text-slate-500 truncate">{p.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => setHistFor(p)} className="py-2.5 bg-white/5 text-slate-200 rounded-xl text-[11px] font-bold">History</button>
              <button onClick={() => openVip(p)} className="py-2.5 justify-center bg-[#FFB800]/10 text-[#FFB800] rounded-xl text-[11px] font-bold flex items-center gap-1">
                <Crown size={12} /> VIP
              </button>
              <button onClick={() => onEditCoins(p)} className="py-2.5 justify-center bg-white/5 text-white rounded-xl text-[11px] font-bold flex items-center gap-1">
                <Edit2 size={12} className="text-[#FF4D00]" /> Coins
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 bg-[#0B0E14] p-2.5 rounded-xl text-center">
              <div><span className="text-[9px] text-slate-500 uppercase block font-bold">Deposit</span><span className="font-mono font-bold text-white text-xs"><Coin />{w?.deposit_balance || 0}</span></div>
              <div><span className="text-[9px] text-slate-500 uppercase block font-bold">Winning</span><span className="font-mono font-bold text-[#FFB800] text-xs"><Coin />{w?.winning_balance || 0}</span></div>
              <div><span className="text-[9px] text-slate-500 uppercase block font-bold">Bonus</span><span className="font-mono font-bold text-[#00E676] text-xs"><Coin />{w?.bonus_balance || 0}</span></div>
            </div>
          </div>
        );
      })}
      {histFor && <AdminPlayerHistory player={histFor} onClose={() => setHistFor(null)} />}
      {vipFor && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-3">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white uppercase flex items-center gap-2"><Crown size={16} className="text-[#FFB800]" /> VIP check: {vipFor.in_game_name || 'Player'}</h3>
              <button onClick={() => setVipFor(null)} className="text-slate-400"><X size={18} /></button>
            </div>
            {!info ? <p className="text-xs text-slate-400">Checking...</p> : (
              <>
                <div className="bg-[#0B0E14] rounded-xl p-3 text-xs space-y-1">
                  <p className="text-slate-400">VIP abhi: <span className={`font-black ${info.vip_active ? 'text-emerald-400' : 'text-red-400'}`}>{info.vip_active ? `ACTIVE (${info.vip_tier}) till ${new Date(info.vip_expires_at).toLocaleDateString()}` : 'NOT ACTIVE'}</span></p>
                  <p className="text-slate-400">Last VIP payment: {info.last_purchase_at
                    ? <span className="font-black text-white">{info.last_purchase_amount} coins • {new Date(info.last_purchase_at).toLocaleString()}</span>
                    : <span className="font-black text-red-400">Koi record nahi</span>}</p>
                </div>
                {info.vip_active ? (
                  <p className="text-xs text-emerald-400">VIP pehle se active hai, kuch karne ki zarurat nahi.</p>
                ) : info.purchase_still_valid ? (
                  <p className="text-xs text-emerald-400">✅ Player ke coins VIP ke liye kate hain, par VIP active nahi hai. Player sach bol raha hai. Activate kar do.</p>
                ) : (
                  <p className="text-xs text-amber-400">⚠️ Pichle 30 din me VIP ka koi payment nahi mila. Player ke coins nahi kate. Isse VIP free me ho jayega.</p>
                )}
                {!info.vip_active && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {['gold', 'pro'].map((t) => (
                        <button key={t} onClick={() => setTier(t)} className={`py-2.5 rounded-xl text-xs font-black uppercase border ${tier === t ? 'bg-[#FFB800] text-black border-[#FFB800]' : 'bg-[#0B0E14] text-slate-400 border-white/10'}`}>{t}</button>
                      ))}
                    </div>
                    <button disabled={busy} onClick={activate} className="w-full py-3 bg-emerald-500 text-black font-black text-xs uppercase rounded-xl">
                      {busy ? 'Activating...' : 'Activate VIP'}
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {players.length > count && (
        <button onClick={() => setCount((c) => c + 20)} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>
      )}
    </div>
  );
}
