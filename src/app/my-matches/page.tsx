"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Trophy, Copy, Check, ShieldAlert, Clock, AlertTriangle, X, Share2 } from 'lucide-react';
import { makeResultCard, shareBlob } from '@/lib/shareCard';
import { Coin } from '@/components/Coin';

export default function MyMatchesPage() {
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'active' | 'history' | null>(null);
  const [creds, setCreds] = useState<{ [tid: string]: { room_id: string; room_password: string } }>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [card, setCard] = useState<{ url: string; blob: Blob; won: number } | null>(null);
  const [cardBusy, setCardBusy] = useState(false);
  const openCard = async (t: any, reg: any) => {
    setCardBusy(true);
    try {
      const won = Number(reg.winning_cash_earned || 0);
      const blob = await makeResultCard({ title: t.title, matchCode: t.match_code, rank: reg.placement_rank, kills: reg.kills || 0, won });
      if (!blob) throw new Error('Card nahi ban paya');
      setCard({ url: URL.createObjectURL(blob), blob, won });
    } catch (e: any) {
      alert(e?.message || 'Card nahi ban paya');
    }
    setCardBusy(false);
  };
  const doShare = async () => {
    if (!card) return;
    try {
      const ok = await shareBlob(card.blob, `Fire Arena par maine ${card.won > 0 ? `${card.won} coins jeete!` : 'match khela!'} ${window.location.origin}`);
      if (!ok) alert('Share is phone par nahi chal raha. Photo ko dabake rakho aur "Save image" karo.');
    } catch {}
  };
  const [showDispute, setShowDispute] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [accusedIgn, setAccusedIgn] = useState('');
  const [cheatType, setCheatType] = useState('Aim-Lock / Auto-Aim');
  const [proofUrl, setProofUrl] = useState('');
  const [description, setDescription] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);

  const PAGE = 30;
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [uid, setUid] = useState<string | null>(null);

  const fetchPage = async (userId: string, offset: number) => {
    const { data } = await supabase
      .from('tournament_registrations')
      .select('*, tournaments(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + PAGE - 1);
    const rows = data || [];
    setHasMore(rows.length === PAGE);
    if (rows.length > 0) {
      setRegistrations((prev) => (offset === 0 ? rows : [...prev, ...rows]));
      // Room credentials: database only returns them for matches this player joined
      const ids = rows.map((r: any) => r.tournament_id);
      const { data: rc } = await supabase
        .from('tournament_room_credentials')
        .select('tournament_id, room_id, room_password')
        .in('tournament_id', ids);
      const m: { [tid: string]: any } = {};
      (rc || []).forEach((r: any) => { m[r.tournament_id] = r; });
      setCreds((prev) => ({ ...prev, ...m }));
    }
  };

  useEffect(() => {
    async function loadMatches() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUid(session.user.id);
        await fetchPage(session.user.id, 0);
      }
      setLoading(false);
    }
    loadMatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMore = async () => {
    if (!uid || loadingMore) return;
    setLoadingMore(true);
    await fetchPage(uid, registrations.length);
    setLoadingMore(false);
  };

  const copyCreds = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const submitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingDispute(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from('hacker_disputes').insert({
        match_id: selectedMatch?.id,
        reporter_id: session?.user.id,
        accused_ign: accusedIgn,
        cheat_type: cheatType,
        proof_screenshot_url: proofUrl,
        description: description,
      });
      if (error) throw error;
      alert('Dispute submitted successfully! Admin will review screenshot proof.');
      setShowDispute(false);
    } catch (err: any) {
      alert(err.message || 'Failed to submit report');
    } finally {
      setSubmittingDispute(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading your registered tournaments...</div>;

  const played = registrations.filter((r) => r.status === 'played');
  const sumWins = played.filter((r) => r.placement_rank === 1).length;
  const sumKills = played.reduce((a, r) => a + (Number(r.kills) || 0), 0);
  const sumCoins = played.reduce((a, r) => a + (Number(r.winning_cash_earned) || 0), 0);
  const isActive = (r: any) => ['upcoming', 'live', 'result_pending'].includes(r.tournaments?.status);
  const activeList = registrations.filter(isActive);
  const historyList = registrations.filter((r) => !isActive(r));
  const curTab = tab ?? (activeList.length > 0 || historyList.length === 0 ? 'active' : 'history');
  const shown = curTab === 'active' ? activeList : historyList;
  const outcome = (reg: any): { label: string; cls: string } | null => {
    const st = reg.tournaments?.status;
    if (st === 'cancelled' || reg.status === 'refunded') return { label: '🚫 NOT HELD • REFUNDED', cls: 'bg-red-900/40 text-red-300 border border-red-500/30' };
    if (reg.status === 'disqualified') return { label: '⛔ DISQUALIFIED', cls: 'bg-red-500/20 text-red-400 border border-red-500/40' };
    if (st === 'completed' && reg.status === 'played') {
      if (reg.placement_rank === 1) return { label: '🏆 WON', cls: 'bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/50' };
      if (Number(reg.winning_cash_earned) > 0) return { label: '💰 PRIZE WON', cls: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' };
      return { label: '✅ PLAYED', cls: 'bg-slate-500/20 text-slate-300 border border-white/10' };
    }
    return null;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
          <Trophy className="text-[#FFB800]" /> My Matches
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-[#151A23] border border-white/5 rounded-2xl p-1">
        {([['active', `Active (${activeList.length})`], ['history', `History (${historyList.length})`]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${curTab === k ? 'bg-[#FF4D00] text-black' : 'text-slate-400'}`}>{label}</button>
        ))}
      </div>

      {curTab === 'history' && played.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {[
            { l: 'Played', v: played.length },
            { l: 'Wins', v: sumWins },
            { l: 'Kills', v: sumKills },
            { l: 'Won', v: sumCoins, coin: true },
          ].map((x) => (
            <div key={x.l} className="bg-[#151A23] border border-white/5 rounded-2xl py-3 text-center">
              <div className="text-lg font-black text-white whitespace-nowrap">{x.coin && <Coin s={14} />}{x.v}</div>
              <div className="text-[10px] font-black uppercase text-slate-500">{x.l}</div>
            </div>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="bg-[#151A23] p-10 rounded-3xl border border-white/5 text-center text-slate-400">
          <p>{curTab === 'active' ? 'No upcoming or live matches. Join one from Home!' : 'No past matches yet. Your results will show here.'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {shown.map((reg) => {
            const t = reg.tournaments;
            const rc = creds[reg.tournament_id];
            const hasRoomCreds = !!(rc?.room_id && rc?.room_password && (t?.status === 'live' || t?.status === 'upcoming'));
            return (
              <div key={reg.id} className="bg-[#151A23] border border-white/10 rounded-3xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#FF4D00] px-2 py-0.5 rounded bg-[#FF4D00]/10 border border-[#FF4D00]/20">
                      {t?.map_name} • {t?.game_mode}
                    </span>
                    <h3 className="text-lg font-bold text-white mt-1">{t?.title}</h3>
                    {t?.match_code && <p className="text-[11px] font-black text-slate-400 mt-0.5">Match ID: <span className="text-[#FF4D00]">{t.match_code}</span></p>}
                  </div>
                  {(() => {
                    const oc = curTab === 'history' ? outcome(reg) : null;
                    if (oc) return <span className={`px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider ${oc.cls}`}>{oc.label}</span>;
                    return (
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    t?.status === 'live' ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse' : t?.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' : t?.status === 'cancelled' ? 'bg-red-900/40 text-red-300' : 'bg-blue-500/20 text-blue-400'
                  }`}>
                    {t?.status === 'live' || t?.status === 'result_pending' ? '🔴 LIVE NOW' : t?.status === 'completed' ? '✅ COMPLETED' : t?.status === 'cancelled' ? '🚫 NOT HELD' : 'UPCOMING'}
                  </span>
                    );
                  })()}
                </div>

                {/* Room ID & Password Reveal Box */}
                {hasRoomCreds ? (
                  <div className="bg-gradient-to-r from-[#1E2538] to-[#151A23] p-4 rounded-2xl border border-[#00E676]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] text-[#00E676] font-black uppercase tracking-wider block">
                        ✔ Custom Room Credentials Unlocked
                      </span>
                      <div className="flex items-center gap-4 mt-1 font-mono text-sm">
                        <span>Room ID: <strong className="text-white text-base">{rc.room_id}</strong></span>
                        <span>Password: <strong className="text-[#FFB800] text-base">{rc.room_password}</strong></span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyCreds(rc.room_id, `id_${t.id}`)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1"
                      >
                        {copiedId === `id_${t.id}` ? <Check size={13} className="text-[#00E676]" /> : <Copy size={13} />} Copy ID
                      </button>
                      <button
                        onClick={() => copyCreds(rc.room_password, `pass_${t.id}`)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1"
                      >
                        {copiedId === `pass_${t.id}` ? <Check size={13} className="text-[#00E676]" /> : <Copy size={13} />} Copy Pass
                      </button>
                    </div>
                  </div>
                ) : (t?.status === 'upcoming' || t?.status === 'live' || t?.status === 'result_pending') ? (
                  <div className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 text-xs text-slate-400 flex items-center gap-2">
                    <Clock size={14} className="text-[#FFB800]" /> Room ID aur Password tab dikhenge jab admin match ko Live karega.
                  </div>
                ) : null}

                {(t?.status === 'cancelled' || reg.status === 'refunded') && (
                  <div className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 text-xs text-slate-300 space-y-1">
                    {Number(t?.entry_fee) > 0 ? (
                      <div>Entry fee <strong className="text-[#00E676]"><Coin s={12} />{Number(t.entry_fee)}</strong> was refunded to your Deposit Coins.</div>
                    ) : (
                      <div>This match was not held. No entry fee was charged.</div>
                    )}
                    {t?.cancel_reason && <div className="text-slate-400">Reason: {t.cancel_reason}</div>}
                  </div>
                )}

                {t?.status === 'completed' && reg.status === 'played' && (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-[#0B0E14] rounded-xl py-2">
                      <div className="text-base font-black text-[#FFB800]">{reg.placement_rank ? `#${reg.placement_rank}` : '-'}</div>
                      <div className="text-[10px] font-black uppercase text-slate-500">Rank</div>
                    </div>
                    <div className="bg-[#0B0E14] rounded-xl py-2">
                      <div className="text-base font-black text-white">{reg.kills || 0}</div>
                      <div className="text-[10px] font-black uppercase text-slate-500">Kills</div>
                    </div>
                    <div className="bg-[#0B0E14] rounded-xl py-2">
                      <div className="text-base font-black text-[#00E676] whitespace-nowrap"><Coin s={14} />{Number(reg.winning_cash_earned || 0)}</div>
                      <div className="text-[10px] font-black uppercase text-slate-500">Won</div>
                    </div>
                  </div>
                )}

                {t?.status === 'completed' && reg.status === 'played' && (
                  <button
                    onClick={() => openCard(t, reg)}
                    disabled={cardBusy}
                    className="w-full py-2.5 bg-[#FF4D00]/10 border border-[#FF4D00]/30 text-[#FF4D00] rounded-xl text-xs font-black uppercase flex items-center justify-center gap-1.5"
                  >
                    <Share2 size={14} /> {cardBusy ? 'Ban raha hai...' : 'Share Result'}
                  </button>
                )}

                {/* Footer Controls */}
                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <span className="text-xs text-slate-400">Your Slot: <strong className="text-white">#{reg.slot_number}</strong></span>
                  <button
                    onClick={() => { setSelectedMatch(t); setShowDispute(true); }}
                    className="text-xs text-red-400 hover:text-red-300 font-bold flex items-center gap-1"
                  >
                    <ShieldAlert size={14} /> Report Hacker / Match Dispute
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="w-full py-3 rounded-2xl bg-[#151A23] border border-white/10 text-sm font-black text-slate-300 disabled:opacity-60"
        >
          {loadingMore ? 'Loading...' : 'Load more matches'}
        </button>
      )}

      {card && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => { URL.revokeObjectURL(card.url); setCard(null); }}>
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-4 w-full max-w-sm space-y-3" onClick={(e) => e.stopPropagation()}>
            <img src={card.url} alt="Result card" className="w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-2">
              <button onClick={doShare} className="py-3 bg-[#FF4D00] text-black font-black text-xs uppercase rounded-xl flex items-center justify-center gap-1.5"><Share2 size={14} /> Share</button>
              <a href={card.url} download="fire-arena-result.png" className="py-3 bg-white/10 text-white font-black text-xs uppercase rounded-xl text-center">Download</a>
            </div>
            <p className="text-[10px] text-slate-500 text-center">Share na chale to photo ko dabake rakho aur Save image karo.</p>
            <button onClick={() => { URL.revokeObjectURL(card.url); setCard(null); }} className="w-full py-2 text-slate-400 text-xs font-bold">Close</button>
          </div>
        </div>
      )}

      {/* Hacker Dispute Modal */}
      {showDispute && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <form onSubmit={submitDispute} className="bg-[#151A23] border border-red-500/30 rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-red-400 uppercase flex items-center gap-2">
                <AlertTriangle size={18} /> Match Dispute & Hacker Report
              </h3>
              <button type="button" onClick={() => setShowDispute(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>

            {selectedMatch?.match_code && (
              <p className="text-xs text-slate-400">Match ID: <span className="font-black text-[#FF4D00]">{selectedMatch.match_code}</span> ({selectedMatch.title})</p>
            )}
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Accused Player IGN</label>
              <input
                type="text"
                required
                value={accusedIgn}
                onChange={(e) => setAccusedIgn(e.target.value)}
                placeholder="e.g. Hacker_Boy_99"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Violation Type</label>
              <select
                value={cheatType}
                onChange={(e) => setCheatType(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option>Aim-Lock / Auto-Aim</option>
                <option>Wallhack / ESP</option>
                <option>Fly Hack / Speed Hack</option>
                <option>Emulator in Mobile Match</option>
                <option>Teaming Up in Solo</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Screenshot / Video Proof URL</label>
              <input
                type="url"
                required
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://postimages.org/your-screenshot.jpg"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Description & Timestamp</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe how the hack occurred and match minute..."
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submittingDispute}
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all"
            >
              {submittingDispute ? 'Submitting...' : 'SUBMIT EVIDENCE FOR ADMIN REVIEW'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
