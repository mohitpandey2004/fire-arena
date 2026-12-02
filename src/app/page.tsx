"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { Flame, Users, Clock, ChevronRight, MessageCircle, Trophy } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [tickerText, setTickerText] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('https://chat.whatsapp.com/G4Y7s196JgI19Y2b9h15jX');
  const [countdowns, setCountdowns] = useState<{ [id: string]: { text: string; isUrgent: boolean } }>({});
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState<'upcoming' | 'live' | 'completed' | 'cancelled'>('upcoming');
  const [myJoined, setMyJoined] = useState<Set<string>>(new Set());
  const [winners, setWinners] = useState<{ [tid: string]: any[] }>({});
  const [nowTick, setNowTick] = useState(Date.now());

  const loadTournaments = async () => {
    // Matches the admin did not start within 5 minutes of match time become "Not Held"
    await supabase.rpc('auto_cancel_overdue_tournaments');

    const { data: tList } = await supabase
      .from('tournaments')
      .select('*')
      .order('match_time', { ascending: true });
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data: mine } = await supabase
        .from('tournament_registrations')
        .select('tournament_id')
        .eq('user_id', session.user.id);
      setMyJoined(new Set((mine || []).map((r: any) => r.tournament_id)));
    } else {
      setMyJoined(new Set());
    }

    if (tList) {
      setTournaments(tList);

      // Winners of completed matches
      const doneIds = tList.filter((t: any) => t.status === 'completed').map((t: any) => t.id);
      if (doneIds.length > 0) {
        const { data: regs } = await supabase
          .from('tournament_registrations')
          .select('tournament_id, user_id, team_name, placement_rank, winning_cash_earned')
          .in('tournament_id', doneIds)
          .gt('winning_cash_earned', 0);
        if (regs && regs.length > 0) {
          const ids = Array.from(new Set(regs.map((r: any) => r.user_id)));
          const { data: profs } = await supabase.from('profiles').select('id, in_game_name, full_name').in('id', ids);
          const names: { [id: string]: string } = {};
          (profs || []).forEach((p: any) => { names[p.id] = p.in_game_name || p.full_name || 'Player'; });
          const grouped: { [tid: string]: any[] } = {};
          regs.forEach((r: any) => {
            (grouped[r.tournament_id] = grouped[r.tournament_id] || []).push({ ...r, name: names[r.user_id] || 'Player' });
          });
          Object.values(grouped).forEach((arr) => arr.sort((a, b) => (a.placement_rank || 99) - (b.placement_rank || 99)));
          setWinners(grouped);
        }
      }
    }
  };

  useEffect(() => {
    async function loadHome() {
      await loadTournaments();

      // Settings (Ticker & WhatsApp)
      try {
        const { data: sett } = await supabase
          .from('platform_settings')
          .select('ticker_text, whatsapp_group_url')
          .limit(1)
          .maybeSingle();
        if (sett) {
          if (sett.ticker_text) setTickerText(sett.ticker_text);
          if (sett.whatsapp_group_url) setWhatsappUrl(sett.whatsapp_group_url);
        }
      } catch (err) {
        // fallback to defaults
      }

      setLoading(false);
    }
    loadHome();

    // refresh every minute so stages change without reloading
    const refresh = setInterval(loadTournaments, 60000);
    return () => clearInterval(refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update countdowns every second
  useEffect(() => {
    if (tournaments.length === 0) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const updated: { [id: string]: { text: string; isUrgent: boolean } } = {};

      tournaments.forEach((t) => {
        const matchTime = new Date(t.match_time).getTime();
        const diff = matchTime - now;

        if (t.status === 'completed') {
          updated[t.id] = { text: 'Match Completed', isUrgent: false };
        } else if (t.status === 'cancelled') {
          updated[t.id] = { text: 'Match Not Held', isUrgent: false };
        } else if (t.status === 'live') {
          updated[t.id] = { text: '🔴 MATCH LIVE', isUrgent: true };
        } else if (diff <= 0) {
          updated[t.id] = { text: 'Waiting for admin to start', isUrgent: true };
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          const isUrgent = diff < 30 * 60 * 1000; // < 30 min

          updated[t.id] = {
            text: `${hours > 0 ? `${hours}h ` : ''}${minutes}m ${seconds}s Left`,
            isUrgent,
          };
        }
      });

      setCountdowns(updated);
      setNowTick(now);
    }, 1000);

    return () => clearInterval(interval);
  }, [tournaments]);

  const sections = [
    { key: 'upcoming', title: 'Upcoming', icon: '⏳', list: tournaments.filter((t) => t.status === 'upcoming'), empty: 'No upcoming matches right now.' },
    { key: 'live', title: 'Live', icon: '🔴', list: tournaments.filter((t) => t.status === 'live' || t.status === 'result_pending'), empty: 'No match is live right now.' },
    { key: 'completed', title: 'Completed', icon: '✅', list: tournaments.filter((t) => t.status === 'completed').reverse(), empty: 'No completed matches yet.' },
    { key: 'cancelled', title: 'Not Held', icon: '🚫', list: tournaments.filter((t) => t.status === 'cancelled').reverse(), empty: 'No cancelled matches.' },
  ];
  const activeSection = sections.find((x) => x.key === stage) || sections[0];

  return (
    <div className="space-y-6">
      {/* Dynamic Announcement Ticker */}
      <div className="bg-[#151A23] border border-white/5 rounded-2xl p-2.5 flex items-center gap-3 overflow-hidden shadow-lg">
        <span className="bg-[#FF4D00] text-black text-[10px] font-black uppercase px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1">
          <Flame size={12} /> LIVE NOTICE
        </span>
        <div className="overflow-hidden whitespace-nowrap w-full">
          <div className="inline-block animate-marquee text-xs font-bold text-slate-300">
            {tickerText || '🏆 Welcome to Fire Arena Esports! Play Daily Tournaments & Win Real Cash! Instant UPI Withdrawals.'}
          </div>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#1A1F2C] via-[#151A23] to-[#0B0E14] border border-white/10 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="max-w-md space-y-2 relative z-10">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#FFB800] px-2 py-0.5 rounded bg-[#FFB800]/10 border border-[#FFB800]/20 inline-block">
            👑 VIP PASS BENEFIT
          </span>
          <h1 className="text-2xl font-black text-white italic uppercase tracking-wider">
            GRAND BERMUDA SQUAD MEGA CUP
          </h1>
          <p className="text-xs text-slate-400">
            Prize Pool ₹10,000 • Free Entry for VIP Members • Automatic Room ID Distribution
          </p>
          <div className="pt-2">
            <Link
              href="/challenges"
              className="inline-flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25"
            >
              EXPLORE VIP PASS <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* Stage Tabs */}
      <div className="grid grid-cols-4 gap-2">
        {sections.map((sec) => (
          <button
            key={sec.key}
            onClick={() => setStage(sec.key as any)}
            className={`py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border ${
              stage === sec.key
                ? 'bg-[#FF4D00] text-black border-[#FF4D00] shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-400 border-white/5'
            }`}
          >
            <span className="block text-sm leading-none mb-0.5">{sec.icon}</span>
            {sec.title}
            <span className="block text-[10px] opacity-80">({sec.list.length})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading Tournaments...</div>
      ) : (
        [activeSection].map((sec) => (
          <div key={sec.key} className="space-y-3">
            {sec.list.length === 0 ? (
              <div className="text-center py-4 text-slate-600 text-xs bg-[#151A23]/50 border border-white/5 rounded-2xl">{sec.empty}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sec.list.map((t) => {
            const cd = countdowns[t.id];
            const isLive = t.status === 'live';
            const isEnded = t.status === 'completed' || t.status === 'cancelled';
            const isFull = (t.joined_slots || 0) >= t.max_slots;
            const joined = myJoined.has(t.id);
            const isClosed = t.status === 'upcoming' && new Date(t.match_time).getTime() <= nowTick;

            return (
              <div
                key={t.id}
                onClick={() => router.push(`/tournament/${t.id}`)}
                className="bg-[#151A23] border border-white/10 rounded-2xl p-5 hover:border-[#FF4D00]/40 transition-all space-y-4 cursor-pointer"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#FF4D00]">
                      {t.map_name} • {t.game_mode}
                    </span>
                    <h3 className="text-base font-black text-white mt-0.5">{t.title}</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase block font-bold">Prize Pool</span>
                    <span className="text-lg font-black text-[#FFB800]">₹{t.prize_pool}</span>
                  </div>
                </div>

                {/* Details Row */}
                <div className="grid grid-cols-3 gap-2 bg-[#0B0E14] p-2.5 rounded-xl border border-white/5 text-center">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block font-bold">Entry</span>
                    <span className="text-xs font-black text-white">
                      {Number(t.entry_fee) === 0 ? 'FREE' : `₹${t.entry_fee}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block font-bold">Per Kill</span>
                    <span className="text-xs font-black text-[#00E676]">₹{t.per_kill_reward}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block font-bold">Type</span>
                    <span className="text-xs font-black text-[#FF4D00]">
                      {t.is_vip_only ? 'VIP Only' : 'Open'}
                    </span>
                  </div>
                </div>

                {/* Slots Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                      <Users size={12} /> Slots Joined
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-300">
                      {t.joined_slots || 0}/{t.max_slots} {isEnded ? '' : isFull ? '(FULL)' : '(Filling Fast!)'}
                    </span>
                  </div>
                  <div className="w-full bg-[#0B0E14] h-2 rounded-full overflow-hidden border border-white/5">
                    <div
                      className="bg-gradient-to-r from-[#FF4D00] to-[#FFB800] h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, ((t.joined_slots || 0) / t.max_slots) * 100)}%` }}
                    />
                  </div>
                </div>


                {t.status === 'cancelled' && (
                  <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-3 text-xs text-red-300">
                    <span className="font-black uppercase text-[10px] block text-red-400 mb-0.5">Reason</span>
                    {t.cancel_reason || 'Admin did not hold this match.'}
                    <span className="block text-[10px] text-slate-500 mt-1">Entry fees were refunded to your wallet.</span>
                  </div>
                )}

                {t.status === 'completed' && (winners[t.id] || []).length > 0 && (
                  <div className="bg-[#0B0E14] border border-white/5 rounded-xl p-3 space-y-1">
                    <span className="text-[10px] font-black uppercase text-[#FFB800] flex items-center gap-1"><Trophy size={12} /> Winners</span>
                    {(winners[t.id] || []).slice(0, 5).map((w: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs text-slate-300">
                        <span>#{w.placement_rank || '-'} {w.name}</span>
                        <span className="font-black text-[#00E676]">₹{w.winning_cash_earned}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action / Countdown */}
                <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/5">
                  <div className="flex items-center gap-1.5">
                    <Clock size={14} className={cd?.isUrgent ? 'text-red-500 animate-pulse' : 'text-[#FFB800]'} />
                    <span className={`text-xs font-black ${cd?.isUrgent ? 'text-red-400 animate-pulse' : 'text-slate-300'}`}>
                      {cd?.text || 'Loading...'}
                    </span>
                  </div>

                  {isLive ? (
                    <Link
                      href={`/tournament/${t.id}`}
                      className="px-4 py-2 bg-gradient-to-r from-red-600 to-rose-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-600/30 animate-pulse"
                    >
                      LIVE NOW
                    </Link>
                  ) : isEnded ? (
                    <span className="px-4 py-2 bg-slate-800 text-slate-500 font-bold text-xs uppercase rounded-xl">
                      {t.status === 'cancelled' ? 'NOT HELD' : 'COMPLETED'}
                    </span>
                  ) : joined ? (
                    <span className="px-4 py-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-black text-xs uppercase rounded-xl">
                      ✅ JOINED
                    </span>
                  ) : isClosed ? (
                    <span className="px-4 py-2 bg-slate-800 text-slate-400 font-bold text-xs uppercase rounded-xl">
                      CLOSED
                    </span>
                  ) : isFull ? (
                    <span className="px-4 py-2 bg-slate-800 text-slate-400 font-bold text-xs uppercase rounded-xl">
                      FULL
                    </span>
                  ) : (
                    <Link
                      href={`/tournament/${t.id}`}
                      className="px-5 py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/20 flex items-center gap-1"
                    >
                      JOIN MATCH
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
              </div>
            )}
          </div>
        ))
      )}

      {/* Floating WhatsApp Support Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 w-12 h-12 rounded-full bg-[#25D366] text-black flex items-center justify-center shadow-xl shadow-[#25D366]/30 hover:scale-105 transition-all"
      >
        <MessageCircle size={24} />
      </a>
    </div>
  );
}
