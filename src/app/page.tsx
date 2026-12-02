"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { Flame, Users, Clock, ChevronRight, MessageCircle } from 'lucide-react';

export default function HomePage() {
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [tickerText, setTickerText] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('https://chat.whatsapp.com/G4Y7s196JgI19Y2b9h15jX');
  const [countdowns, setCountdowns] = useState<{ [id: string]: { text: string; isUrgent: boolean } }>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    async function loadHome() {
      // 1. Tournaments
      const { data: tList } = await supabase
        .from('tournaments')
        .select('*')
        .order('match_time', { ascending: true });
      if (tList) setTournaments(tList);

      // 2. Settings (Ticker & WhatsApp)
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
          updated[t.id] = { text: 'Match Cancelled', isUrgent: false };
        } else if (t.status === 'live') {
          updated[t.id] = { text: '🔴 MATCH LIVE', isUrgent: true };
        } else if (diff <= 0) {
          updated[t.id] = { text: 'TIMES UP / STARTING', isUrgent: true };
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
    }, 1000);

    return () => clearInterval(interval);
  }, [tournaments]);

  const filteredTournaments = tournaments.filter((t) => {
    const ended = t.status === 'completed' || t.status === 'cancelled';
    if (filter === 'PAST') return ended;
    if (ended) return false;
    if (filter === 'ALL') return true;
    if (filter === 'VIP ONLY') return t.is_vip_only;
    return t.game_mode?.toUpperCase() === filter;
  });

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

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['ALL', 'SQUAD', 'DUO', 'SOLO', 'VIP ONLY', 'PAST'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shrink-0 ${
              filter === tab
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tournament Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading Tournaments...</div>
      ) : filteredTournaments.length === 0 ? (
        <div className="text-center py-12 text-slate-500 text-xs">{filter === 'PAST' ? 'No past matches yet.' : 'No tournaments available right now.'}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTournaments.map((t) => {
            const cd = countdowns[t.id];
            const isLive = t.status === 'live';
            const isEnded = t.status === 'completed' || t.status === 'cancelled';
            const isFull = (t.joined_slots || 0) >= t.max_slots;

            return (
              <div
                key={t.id}
                className="bg-[#151A23] border border-white/10 rounded-2xl p-5 hover:border-[#FF4D00]/40 transition-all space-y-4"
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
                      {t.status === 'cancelled' ? 'CANCELLED' : 'COMPLETED'}
                    </span>
                  ) : isFull ? (
                    <span className="px-4 py-2 bg-slate-800 text-slate-500 font-bold text-xs uppercase rounded-xl">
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
