"use client";
import React, { useState } from 'react';
import { Edit2 } from 'lucide-react';
import { Coin } from '@/components/Coin';

export function AdminPlayers({
  players, walletMap, onEditCoins,
}: {
  players: any[];
  walletMap: { [id: string]: any };
  onEditCoins: (p: any) => void;
}) {
  const [count, setCount] = useState(20);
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
              <button onClick={() => onEditCoins(p)} className="px-3 py-2 bg-white/5 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0">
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
      {players.length > count && (
        <button onClick={() => setCount((c) => c + 20)} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>
      )}
    </div>
  );
}
