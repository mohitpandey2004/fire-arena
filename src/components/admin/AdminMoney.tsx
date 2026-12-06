"use client";
import React, { useState } from 'react';
import { Check, Copy, ExternalLink, ChevronDown, CheckCircle2 } from 'lucide-react';
import { Coin } from '@/components/Coin';

export function AdminMoney({
  kind, items, playerMap, copiedId, onCopy, onAction,
}: {
  kind: 'withdrawals' | 'deposits';
  items: any[];
  playerMap: { [id: string]: any };
  copiedId: string | null;
  onCopy: (text: string, id: string) => void;
  onAction: (item: any, action: string) => void;
}) {
  const isW = kind === 'withdrawals';
  const [showDone, setShowDone] = useState(false);
  const [doneCount, setDoneCount] = useState(10);
  const pending = items.filter((x) => x.status === 'pending');
  const done = items.filter((x) => x.status !== 'pending');
  const okStatus = isW ? 'paid' : 'approved';

  const Row = ({ x }: { x: any }) => {
    const p = playerMap[x.user_id];
    const isPending = x.status === 'pending';
    const main = isW ? (x.upi_id || p?.upi_id || 'N/A') : x.utr_number;
    return (
      <div className={`bg-[#151A23] border rounded-2xl p-4 space-y-3 ${isPending ? 'border-[#FFB800]/30' : 'border-white/5'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-black text-white uppercase truncate">{p?.in_game_name || 'Player'}</p>
            <p className="text-[11px] text-slate-400 font-mono">UID {p?.free_fire_uid || 'N/A'}</p>
          </div>
          <div className="text-right shrink-0">
            <p className={`text-2xl font-black leading-none ${isW ? 'text-[#FFB800]' : 'text-[#00E676]'}`}><Coin />{x.amount}</p>
            <span className={`inline-block mt-1 text-[10px] font-black uppercase px-2 py-0.5 rounded ${
              x.status === okStatus ? 'bg-emerald-500/10 text-emerald-400'
              : x.status === 'rejected' ? 'bg-red-500/10 text-red-400'
              : 'bg-amber-500/10 text-amber-400'
            }`}>{x.status}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-[#0B0E14] rounded-xl px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-[9px] uppercase font-bold text-slate-500">{isW ? 'Player UPI' : '12-digit UTR'}</p>
            <p className="text-xs font-mono font-bold text-white truncate">{main}</p>
          </div>
          {main !== 'N/A' && (
            <button onClick={() => onCopy(main, x.id)} className="px-3 py-1.5 bg-white/5 text-slate-200 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0">
              {copiedId === x.id ? <Check size={12} /> : <Copy size={12} />} {copiedId === x.id ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>

        {!isW && x.screenshot_url && (
          <a href={x.screenshot_url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#FF4D00] flex items-center gap-1"><ExternalLink size={12} /> Payment screenshot</a>
        )}
        <p className="text-[10px] text-slate-500">{new Date(x.created_at).toLocaleString()}</p>

        {isPending && (
          <div className="grid grid-cols-3 gap-2">
            <button onClick={() => onAction(x, okStatus)} className="col-span-2 py-3 bg-emerald-500 text-black font-black text-xs uppercase rounded-xl flex items-center justify-center gap-1.5">
              <Check size={15} /> {isW ? 'Mark Paid' : 'Approve'}
            </button>
            <button onClick={() => onAction(x, 'rejected')} className="py-3 bg-red-500/15 text-red-400 font-black text-xs uppercase rounded-xl">
              Reject
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-slate-400">
        {isW ? 'Player ka UPI copy karo, PhonePe/GPay se bhejo, phir "Mark Paid" dabao. Reject karne par coins wapas mil jaate hain.'
             : 'Bank statement me UTR check karo, phir "Approve" dabao. Coins player ke wallet me chale jayenge.'}
      </p>

      {pending.length === 0 && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-6 text-center">
          <CheckCircle2 className="mx-auto text-emerald-400 mb-2" />
          <p className="text-sm font-bold text-slate-300">Koi pending nahi 🎉</p>
        </div>
      )}
      {pending.map((x) => <Row key={x.id} x={x} />)}

      <button onClick={() => setShowDone(!showDone)} className="w-full bg-[#151A23] border border-white/5 rounded-2xl px-4 py-3 flex items-center justify-between">
        <span className="text-xs font-black text-slate-300 uppercase tracking-wider">History ({done.length})</span>
        <ChevronDown size={16} className={`text-slate-500 transition-transform ${showDone ? 'rotate-180' : ''}`} />
      </button>
      {showDone && (
        <>
          {done.slice(0, doneCount).map((x) => <Row key={x.id} x={x} />)}
          {done.length > doneCount && (
            <button onClick={() => setDoneCount((c) => c + 10)} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>
          )}
        </>
      )}
    </div>
  );
}
