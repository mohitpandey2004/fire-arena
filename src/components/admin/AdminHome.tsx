"use client";
import React from 'react';
import { ArrowUpCircle, ArrowDownCircle, Trophy, Users, Award, Radio, ChevronRight, CheckCircle2 } from 'lucide-react';

export function AdminHome({
  withdrawals, deposits, tournaments, playersCount, playerMap,
  onOpenMoney, onOpenMatches, onOpenPlayers, onDeclare, onCreate,
}: {
  withdrawals: any[];
  deposits: any[];
  tournaments: any[];
  playersCount: number;
  playerMap: { [id: string]: any };
  onOpenMoney: (tab: 'withdrawals' | 'deposits') => void;
  onOpenMatches: (q?: string) => void;
  onOpenPlayers: () => void;
  onDeclare: (t: any) => void;
  onCreate: () => void;
}) {
  const pw = withdrawals.filter((w) => w.status === 'pending');
  const pd = deposits.filter((d) => d.status === 'pending');
  const due = tournaments.filter((t) => t.status === 'live' || t.status === 'result_pending');
  const upcoming = tournaments.filter((t) => t.status === 'upcoming');
  const nm = (id: string) => playerMap[id]?.in_game_name || 'Player';
  const nothing = pw.length === 0 && pd.length === 0 && due.length === 0;

  const Card = ({ label, value, color, onClick, hot }: any) => (
    <button type="button" onClick={onClick} className={`bg-[#151A23] border rounded-2xl p-4 text-left active:scale-95 transition-transform ${hot ? 'border-[#FF4D00]/50' : 'border-white/5'}`}>
      <span className="text-[10px] text-slate-400 uppercase font-bold block">{label}</span>
      <span className={`text-3xl font-black mt-1 block ${color}`}>{value}</span>
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <Card label="Withdrawals" value={pw.length} color="text-[#FFB800]" hot={pw.length > 0} onClick={() => onOpenMoney('withdrawals')} />
        <Card label="Deposits" value={pd.length} color="text-[#00E676]" hot={pd.length > 0} onClick={() => onOpenMoney('deposits')} />
        <Card label="Matches" value={upcoming.length + due.length} color="text-white" hot={due.length > 0} onClick={() => onOpenMatches()} />
        <Card label="Players" value={playersCount} color="text-[#FF4D00]" onClick={onOpenPlayers} />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black text-white uppercase tracking-wider">Aaj ka kaam</h2>
        <button onClick={onCreate} className="px-3 py-1.5 bg-[#FF4D00] text-black text-[11px] font-black uppercase rounded-xl">+ New Match</button>
      </div>

      {nothing && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-6 text-center">
          <CheckCircle2 className="mx-auto text-emerald-400 mb-2" />
          <p className="text-sm text-slate-300 font-bold">Sab clear hai 🎉</p>
          <p className="text-[11px] text-slate-500">Koi pending kaam nahi.</p>
        </div>
      )}

      {due.map((t) => (
        <div key={t.id} className="bg-[#151A23] border border-[#FFB800]/30 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFB800]/10 flex items-center justify-center shrink-0"><Radio size={18} className="text-[#FFB800]" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black text-slate-500">{t.match_code}</p>
            <p className="text-sm font-black text-white truncate">{t.title}</p>
            <p className="text-[11px] text-slate-400">Live • result dena baaki</p>
          </div>
          <button onClick={() => onDeclare(t)} className="px-3 py-2 bg-gradient-to-r from-[#FFB800] to-amber-500 text-black font-black text-[11px] uppercase rounded-xl flex items-center gap-1 shrink-0"><Award size={13} /> Result</button>
        </div>
      ))}

      {pw.slice(0, 5).map((w) => (
        <button key={w.id} onClick={() => onOpenMoney('withdrawals')} className="w-full bg-[#151A23] border border-white/5 rounded-2xl p-4 flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-xl bg-[#FFB800]/10 flex items-center justify-center shrink-0"><ArrowUpCircle size={18} className="text-[#FFB800]" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-white truncate">{nm(w.user_id)}</p>
            <p className="text-[11px] text-slate-400">Withdraw request • {w.amount} coins</p>
          </div>
          <ChevronRight size={16} className="text-slate-500" />
        </button>
      ))}

      {pd.slice(0, 5).map((d) => (
        <button key={d.id} onClick={() => onOpenMoney('deposits')} className="w-full bg-[#151A23] border border-white/5 rounded-2xl p-4 flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0"><ArrowDownCircle size={18} className="text-emerald-400" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-white truncate">{nm(d.user_id)}</p>
            <p className="text-[11px] text-slate-400">Deposit verify karo • {d.amount} coins</p>
          </div>
          <ChevronRight size={16} className="text-slate-500" />
        </button>
      ))}

      {upcoming.length > 0 && (
        <>
          <h2 className="text-sm font-black text-white uppercase tracking-wider pt-2">Aane wale matches</h2>
          {upcoming.slice(0, 4).map((t) => (
            <button key={t.id} onClick={() => onOpenMatches(t.match_code)} className="w-full bg-[#151A23] border border-white/5 rounded-2xl p-4 flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0"><Trophy size={18} className="text-[#FF4D00]" /></div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black text-slate-500">{t.match_code}</p>
                <p className="text-sm font-black text-white truncate">{t.title}</p>
                <p className="text-[11px] text-slate-400">{new Date(t.match_time).toLocaleString()} • {t.joined_slots || 0}/{t.max_slots}</p>
              </div>
              <ChevronRight size={16} className="text-slate-500" />
            </button>
          ))}
        </>
      )}
    </div>
  );
}
