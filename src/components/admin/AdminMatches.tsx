"use client";
import React, { useEffect, useState } from 'react';
import { Search, X, Plus, Clock, Radio, Award, Check, Edit2, Trash2, Ban, ChevronDown, Archive, Copy } from 'lucide-react';

const OPEN = ['upcoming', 'live', 'result_pending'];

export function AdminMatches({
  tournaments, roomCredsSaved, roomCreds, setRoomCreds, initialQuery,
  onCreate, onEdit, onRemove, onCancel, onDeclare, onSaveRoom, onGoLive,
}: {
  tournaments: any[];
  roomCredsSaved: { [id: string]: any };
  roomCreds: { [id: string]: { roomId: string; roomPass: string; streamUrl: string } };
  setRoomCreds: React.Dispatch<React.SetStateAction<{ [id: string]: { roomId: string; roomPass: string; streamUrl: string } }>>;
  initialQuery?: string;
  onCreate: () => void;
  onEdit: (t: any) => void;
  onRemove: (t: any) => void;
  onCancel: (t: any) => void;
  onDeclare: (t: any) => void;
  onSaveRoom: (id: string) => void;
  onGoLive: (id: string) => void;
}) {
  const [q, setQ] = useState(initialQuery || '');
  const [showArchive, setShowArchive] = useState(false);
  const [archiveCount, setArchiveCount] = useState(10);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => { if (initialQuery !== undefined) setQ(initialQuery); }, [initialQuery]);

  const query = q.trim().toLowerCase();
  const hit = (t: any) =>
    !query ||
    String(t.match_code || '').toLowerCase().includes(query) ||
    String(t.title || '').toLowerCase().includes(query);

  const live = tournaments.filter((t) => (t.status === 'live' || t.status === 'result_pending') && hit(t));
  const upcoming = tournaments
    .filter((t) => t.status === 'upcoming' && hit(t))
    .sort((a, b) => +new Date(a.match_time) - +new Date(b.match_time));
  const archive = tournaments.filter((t) => !OPEN.includes(t.status) && hit(t));
  const archiveOpen = showArchive || (!!query && archive.length > 0);

  const renderCard = (t: any) => {
    const isOpen = OPEN.includes(t.status);
    const isLive = t.status === 'live' || t.status === 'result_pending';
    const expanded = openId === t.id;
    return (
      <div className="bg-[#151A23] border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => { try { navigator.clipboard.writeText(t.match_code || ''); } catch {} }}
              className="inline-flex items-center gap-1 text-[10px] font-black text-[#FF4D00] bg-[#FF4D00]/10 px-2 py-0.5 rounded"
            >
              {t.match_code || '—'} <Copy size={9} />
            </button>
            <h3 className="text-base font-black text-white mt-1 leading-tight">{t.title}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{t.map_name} • {t.game_mode}</p>
            <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
              <Clock size={11} className="text-[#FFB800]" />
              {new Date(t.match_time).toLocaleString()} • {t.joined_slots || 0}/{t.max_slots} joined
            </p>
          </div>
          <span className={`shrink-0 text-[10px] font-black uppercase px-2 py-1 rounded-lg ${
            isLive ? 'bg-red-500/20 text-red-400 animate-pulse'
            : t.status === 'completed' ? 'bg-slate-700 text-slate-300'
            : t.status === 'cancelled' ? 'bg-red-900/40 text-red-300'
            : 'bg-emerald-500/20 text-emerald-400'
          }`}>
            {t.status === 'cancelled' ? 'not held' : t.status === 'result_pending' ? 'live' : t.status}
          </span>
        </div>

        {t.status === 'cancelled' && t.cancel_reason && (
          <p className="text-[11px] text-red-300 bg-red-500/5 border border-red-500/20 rounded-xl p-2.5">Reason: {t.cancel_reason}</p>
        )}

        {/* Main action: always ONE big button */}
        {isLive && (
          <button onClick={() => onDeclare(t)} className="w-full py-3 bg-gradient-to-r from-[#FFB800] to-amber-500 text-black font-black text-sm uppercase rounded-xl flex items-center justify-center gap-2 shadow-lg">
            <Award size={16} /> Declare Result & Pay
          </button>
        )}
        {t.status === 'upcoming' && (
          <button onClick={() => setOpenId(expanded ? null : t.id)} className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-black text-sm uppercase rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-red-600/20">
            <Radio size={16} /> {expanded ? 'Close' : 'Room + Go Live'}
          </button>
        )}

        {t.status === 'upcoming' && expanded && (
          <div className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 space-y-2">
            <p className="text-[11px] text-amber-400">Room ID + Password daalo, Save dabao, phir Go Live. (Time + 5 min tak live nahi kiya to match apne aap Not Held ho jayega.)</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text" placeholder="Room ID"
                value={roomCreds[t.id]?.roomId ?? roomCredsSaved[t.id]?.room_id ?? ''}
                onChange={(e) => setRoomCreds((p) => ({ ...p, [t.id]: { ...(p[t.id] || {}), roomId: e.target.value } as any }))}
                className="bg-[#151A23] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
              />
              <input
                type="text" placeholder="Password"
                value={roomCreds[t.id]?.roomPass ?? roomCredsSaved[t.id]?.room_password ?? ''}
                onChange={(e) => setRoomCreds((p) => ({ ...p, [t.id]: { ...(p[t.id] || {}), roomPass: e.target.value } as any }))}
                className="bg-[#151A23] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => onSaveRoom(t.id)} className="py-2.5 bg-emerald-600 text-white font-black text-xs uppercase rounded-xl flex items-center justify-center gap-1.5"><Check size={14} /> Save</button>
              <button onClick={() => onGoLive(t.id)} className="py-2.5 bg-red-600 text-white font-black text-xs uppercase rounded-xl flex items-center justify-center gap-1.5"><Radio size={14} /> Go Live</button>
            </div>
            {roomCredsSaved[t.id] && <p className="text-[10px] text-emerald-400">✔ Saved: {roomCredsSaved[t.id].room_id} / {roomCredsSaved[t.id].room_password}</p>}
          </div>
        )}
        {t.status === 'live' && roomCredsSaved[t.id] && (
          <p className="text-[10px] text-slate-500">Room: {roomCredsSaved[t.id].room_id} / {roomCredsSaved[t.id].room_password}</p>
        )}

        {/* Small actions */}
        <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-white/5">
          <button onClick={() => onEdit(t)} className="px-3 py-1.5 bg-white/5 text-slate-300 rounded-lg text-[11px] font-bold flex items-center gap-1"><Edit2 size={12} /> Edit</button>
          {isOpen && (
            <button onClick={() => onCancel(t)} className="px-3 py-1.5 bg-amber-500/10 text-amber-400 rounded-lg text-[11px] font-bold flex items-center gap-1"><Ban size={12} /> Cancel</button>
          )}
          <button onClick={() => onRemove(t)} className="px-3 py-1.5 bg-red-500/10 text-red-400 rounded-lg text-[11px] font-bold flex items-center gap-1 ml-auto"><Trash2 size={12} /> Delete</button>
        </div>
      </div>
    );
  };

  const empty = live.length === 0 && upcoming.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex-1 bg-[#151A23] border border-white/10 rounded-2xl px-3 py-2.5 flex items-center gap-2">
          <Search size={16} className="text-[#FF4D00] shrink-0" />
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Match ID (FA-1001) ya naam"
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          {q && <button onClick={() => setQ('')} className="text-slate-400"><X size={15} /></button>}
        </div>
        <button onClick={onCreate} className="px-4 py-3 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] text-black font-black text-xs uppercase rounded-2xl flex items-center gap-1 shrink-0"><Plus size={15} /> New</button>
      </div>

      {live.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-black text-red-400 uppercase tracking-wider">🔴 Live ({live.length})</h3>
          {live.map((t) => <React.Fragment key={t.id}>{renderCard(t)}</React.Fragment>)}
        </section>
      )}

      <section className="space-y-3">
        <h3 className="text-xs font-black text-white uppercase tracking-wider">⏳ Upcoming ({upcoming.length})</h3>
        {upcoming.map((t) => <React.Fragment key={t.id}>{renderCard(t)}</React.Fragment>)}
        {empty && (
          <div className="text-center py-6 text-slate-500 text-xs bg-[#151A23]/50 border border-white/5 rounded-2xl">
            {query ? 'Is search se koi active match nahi mila' : 'Koi active match nahi. "New" dabake banao.'}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <button onClick={() => setShowArchive(!showArchive)} className="w-full bg-[#151A23] border border-white/5 rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2"><Archive size={14} /> Archive ({archive.length})</span>
          <ChevronDown size={16} className={`text-slate-500 transition-transform ${archiveOpen ? 'rotate-180' : ''}`} />
        </button>
        {archiveOpen && (
          <>
            {archive.length === 0 && <p className="text-center text-[11px] text-slate-600 py-3">Archive khali hai</p>}
            {archive.slice(0, archiveCount).map((t) => <React.Fragment key={t.id}>{renderCard(t)}</React.Fragment>)}
            {archive.length > archiveCount && (
              <button onClick={() => setArchiveCount((c) => c + 10)} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
