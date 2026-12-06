"use client";
import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, ShieldX, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const PAGE = 15;

export function AdminReports() {
  const [rows, setRows] = useState<any[]>([]);
  const [filter, setFilter] = useState<'pending' | 'done'>('pending');
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [names, setNames] = useState<{ [id: string]: string }>({});

  const fetchRows = useCallback(async (offset: number, f: 'pending' | 'done') => {
    let q = supabase
      .from('hacker_disputes')
      .select('*, tournaments(match_code, title)')
      .order('created_at', { ascending: false })
      .range(offset, offset + PAGE - 1);
    q = f === 'pending' ? q.eq('status', 'pending') : q.neq('status', 'pending');
    const { data, error } = await q;
    if (error) { alert(error.message); return [] as any[]; }
    const list = data || [];
    const ids = Array.from(new Set(list.map((r: any) => r.reporter_id).filter(Boolean)));
    if (ids.length) {
      const { data: ps } = await supabase.from('profiles').select('id,in_game_name').in('id', ids as string[]);
      setNames((prev) => {
        const n = { ...prev };
        (ps || []).forEach((p: any) => { n[p.id] = p.in_game_name || 'Player'; });
        return n;
      });
    }
    setMore(list.length === PAGE);
    return list;
  }, []);

  const reload = useCallback(async (f: 'pending' | 'done') => {
    setLoading(true);
    setRows(await fetchRows(0, f));
    setLoading(false);
  }, [fetchRows]);

  useEffect(() => { reload(filter); }, [filter, reload]);

  const loadMore = async () => {
    const next = await fetchRows(rows.length, filter);
    setRows((r) => [...r, ...next]);
  };

  const finish = async (r: any, status: 'resolved' | 'dismissed', note: string) => {
    const { error } = await supabase.from('hacker_disputes').update({ status, admin_notes: note || null }).eq('id', r.id);
    if (error) { alert(error.message); return false; }
    return true;
  };

  const ban = async (r: any) => {
    let uid = (r.accused_uid || '').trim();
    if (!uid) uid = (window.prompt(`"${r.accused_ign}" ka Free Fire UID likho (ban karne ke liye):`, '') || '').trim();
    if (!uid) return;
    if (!confirm(`UID ${uid} hamesha ke liye ban karna hai?`)) return;
    const { data: { session } } = await supabase.auth.getSession();
    const { error } = await supabase.from('uid_blacklist').insert({
      free_fire_uid: uid,
      reason: `Report ${r.tournaments?.match_code || ''}: ${r.cheat_type || 'cheating'}`,
      banned_by: session?.user.id,
    });
    if (error) { alert(error.message); return; }
    if (await finish(r, 'resolved', `Banned UID ${uid}`)) { alert('🚫 UID ban ho gaya.'); reload(filter); }
  };

  const ignore = async (r: any) => {
    const note = window.prompt('Note (optional):', '') ?? null;
    if (note === null) return;
    if (await finish(r, 'dismissed', note)) reload(filter);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {([['pending', 'Pending'], ['done', 'Done']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={`py-2.5 rounded-xl text-[11px] font-black uppercase border ${filter === k ? 'bg-[#FF4D00] text-black border-[#FF4D00]' : 'bg-[#151A23] text-slate-400 border-white/5'}`}>{l}</button>
        ))}
      </div>

      {loading && <p className="text-center text-xs text-slate-500 py-6">Loading...</p>}
      {!loading && rows.length === 0 && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-6 text-center">
          <CheckCircle2 className="mx-auto text-emerald-400 mb-2" />
          <p className="text-sm font-bold text-slate-300">{filter === 'pending' ? 'Koi pending report nahi 🎉' : 'Abhi koi purani report nahi'}</p>
        </div>
      )}

      {rows.map((r) => (
        <div key={r.id} className={`bg-[#151A23] border rounded-2xl p-4 space-y-3 ${r.status === 'pending' ? 'border-red-500/30' : 'border-white/5'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-black text-[#FF4D00]">{r.tournaments?.match_code || 'Match ID nahi'}</p>
              <p className="text-sm font-black text-white truncate">{r.tournaments?.title || ''}</p>
            </div>
            <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg shrink-0 ${r.status === 'pending' ? 'bg-amber-500/10 text-amber-400' : r.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-700 text-slate-300'}`}>{r.status}</span>
          </div>
          <div className="bg-[#0B0E14] rounded-xl p-3 text-xs space-y-1">
            <p className="text-slate-400">Accused: <span className="font-black text-white">{r.accused_ign}</span>{r.accused_uid ? <span className="font-mono text-[#FF4D00]"> • UID {r.accused_uid}</span> : null}</p>
            <p className="text-slate-400">Type: <span className="font-bold text-white">{r.cheat_type || '—'}</span></p>
            <p className="text-slate-400">Reported by: <span className="font-bold text-white">{names[r.reporter_id] || 'Player'}</span></p>
            {r.description && <p className="text-slate-300 pt-1">{r.description}</p>}
            {r.admin_notes && <p className="text-emerald-400 pt-1">Admin note: {r.admin_notes}</p>}
          </div>
          {r.proof_screenshot_url && (
            <a href={r.proof_screenshot_url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#FF4D00] flex items-center gap-1"><ExternalLink size={12} /> Proof dekho</a>
          )}
          <p className="text-[10px] text-slate-500">{new Date(r.created_at).toLocaleString()}</p>
          {r.status === 'pending' && (
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => ban(r)} className="col-span-2 py-3 bg-red-600 text-white font-black text-xs uppercase rounded-xl flex items-center justify-center gap-1.5"><ShieldX size={14} /> Ban UID</button>
              <button onClick={() => ignore(r)} className="py-3 bg-white/5 text-slate-300 font-black text-xs uppercase rounded-xl">Ignore</button>
            </div>
          )}
        </div>
      ))}

      {more && <button onClick={loadMore} className="w-full py-2.5 bg-white/5 text-slate-300 text-xs font-black uppercase rounded-xl">Load more</button>}
    </div>
  );
}
