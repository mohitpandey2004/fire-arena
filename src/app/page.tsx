"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { Flame, Users, Clock, ChevronRight, MessageCircle } from 'lucide-react';

// Safe date/time parser for ISO timestamps and "HH:mm" formats
function parseMatchTimestamp(matchTimeStr: string): number {
  if (!matchTimeStr) return Date.now();
  const parsed = new Date(matchTimeStr).getTime();
  if (!isNaN(parsed) && parsed > 0) return parsed;

  if (matchTimeStr.includes(':')) {
    const [hours, minutes] = matchTimeStr.split(':');
    const today = new Date();
    today.setHours(parseInt(hours, 10) || 0, parseInt(minutes, 10) || 0, 0, 0);
    return today.getTime();
  }
  return Date.now();
}

// Live Tournament Countdown (Turns RED & Pulses under 30 minutes)
function TournamentCountdown({ matchTime }: { matchTime: string }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isUrgent: boolean;
    isLive: boolean;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0, isUrgent: false, isLive: false });

  useEffect(() => {
    const updateTimer = () => {
      const matchTimestamp = parseMatchTimestamp(matchTime);
      const diff = matchTimestamp - Date.now();

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isUrgent: true, isLive: true });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      // Under 30 minutes = Glowing RED Alert
      const isUrgent = diff <= 30 * 60 * 1000;

      setTimeLeft({ days, hours, minutes, seconds, isUrgent, isLive: false });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [matchTime]);

  if (timeLeft.isLive) {
    return (
      <span className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse shadow-md shadow-red-600/30">
        <span className="w-2 h-2 rounded-full bg-white animate-ping" /> LIVE NOW
      </span>
    );
  }

  if (timeLeft.isUrgent) {
    return (
      <span className="px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-500 text-red-400 text-[10px] font-black tracking-wider flex items-center gap-1.5 animate-pulse shadow-md shadow-red-500/20">
        <Clock size={12} className="text-red-400 animate-spin" />
        {timeLeft.minutes.toString().padStart(2, '0')}m {timeLeft.seconds.toString().padStart(2, '0')}s Left (Starts Soon!)
      </span>
    );
  }

  return (
    <span className="px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-white/10 text-[#FFB800] text-[10px] font-black tracking-wider flex items-center gap-1.5">
      <Clock size={12} className="text-[#FFB800]" />
      {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
      {timeLeft.hours.toString().padStart(2, '0')}h {timeLeft.minutes.toString().padStart(2, '0')}m {timeLeft.seconds.toString().padStart(2, '0')}s Left
    </span>
  );
}

export default function HomePage() {
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [recentWinners, setRecentWinners] = useState<any[]>([]);
  const [tickerText, setTickerText] = useState<string>('');
  
  // Real WhatsApp Group link by default
  const [whatsappUrl, setWhatsappUrl] = useState<string>(
    'https://chat.whatsapp.com/EjRnyCFsUYyJIgJtE7LWuv?s=cl&p=a&iam=2'
  );
  
  const [selectedMode, setSelectedMode] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHomeData() {
      setLoading(true);

      // Fetch dynamic platform settings (Marquee Ticker & WhatsApp Group Link)
      try {
        const { data: settings } = await supabase
          .from('platform_settings')
          .select('*')
          .limit(1)
          .maybeSingle();

        if (settings) {
          if (settings.ticker_text) setTickerText(settings.ticker_text);
          
          // Check all possible database column names for WhatsApp
          const groupLink =
            settings.whatsapp_group_url ||
            settings.whatsapp_support_url ||
            settings.whatsapp_url ||
            settings.whatsapp_link;

          if (groupLink) {
            setWhatsappUrl(groupLink);
          }
        }
      } catch (err) {
        console.error('Settings load error:', err);
      }

      // Fetch tournaments
      const { data: tourneys } = await supabase
        .from('tournaments')
        .select('*')
        .in('status', ['upcoming', 'live'])
        .order('match_time', { ascending: true });
      if (tourneys) setTournaments(tourneys);

      // Fetch recent winners from transactions
      const { data: winners } = await supabase
        .from('transactions')
        .select('*, profiles(in_game_name)')
        .eq('type', 'match_winning')
        .order('created_at', { ascending: false })
        .limit(5);
      if (winners) setRecentWinners(winners);

      setLoading(false);
    }
    loadHomeData();
  }, []);

  const filteredTournaments = tournaments.filter((t) => {
    if (selectedMode === 'All') return true;
    if (selectedMode === 'VIP Only') return t.is_vip_only;
    return t.game_mode?.toLowerCase().includes(selectedMode.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* 1. Dynamic Live Marquee Ticker Bar (Admin Editable + Winners Fallback) */}
      <div className="bg-[#151A23] border border-white/5 rounded-xl px-3 py-2 flex items-center gap-3 overflow-hidden shadow-lg">
        <span className="px-2.5 py-1 rounded bg-[#FF4D00]/20 text-[#FF4D00] text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0">
          <Flame size={12} className="animate-pulse" /> Live Notice
        </span>
        <div className="flex-1 overflow-hidden">
          {React.createElement(
            'marquee' as any,
            { scrollamount: '5', className: 'text-xs text-slate-300 font-medium' },
            tickerText ? (
              <span className="font-bold text-white tracking-wide mr-8">{tickerText}</span>
            ) : recentWinners.length > 0 ? (
              recentWinners.map((w, idx) => (
                <span key={w.id || idx} className="mr-6">
                  🏆 <span className="font-bold text-white">{w.profiles?.in_game_name || 'Player'}</span> won{' '}
                  <span className="font-bold text-[#FFB800]">₹{w.amount}</span> ({w.description})
                </span>
              ))
            ) : (
              <span>⚡ Welcome to Fire Arena! Daily Custom Tournaments, 1v1 PvP Battles, and Instant UPI Payouts Live Now!</span>
            )
          )}
        </div>
      </div>

      {/* 2. Top Promotional Banner Slider */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#1E1428] via-[#1A1A2E] to-[#121B28] border border-white/10 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB800]/20 text-[#FFB800] text-xs font-black uppercase tracking-wide">
            👑 VIP PASS BENEFIT
          </div>
          <h1 className="text-2xl md:text-4xl font-black italic tracking-wide text-white">
            GRAND BERMUDA SQUAD MEGA CUP
          </h1>
          <p className="text-sm text-slate-300">
            Prize Pool ₹10,000 • Free Entry for VIP Members • Automatic Room ID Distribution
          </p>
        </div>
        <Link
          href="/challenges?tab=vip"
          className="px-6 py-3.5 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black uppercase tracking-wider rounded-xl shadow-xl shadow-[#FF4D00]/30 transition-all flex items-center gap-2 shrink-0"
        >
          EXPLORE VIP PASS <ChevronRight size={18} />
        </Link>
      </div>

      {/* 3. Mode Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {['All', 'Squad', 'Duo', 'Solo', 'VIP Only'].map((mode) => (
          <button
            key={mode}
            onClick={() => setSelectedMode(mode)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
              selectedMode === mode
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-300 hover:text-white border border-white/5'
            }`}
          >
            {mode}
          </button>
        ))}
      </div>

      {/* 4. Tournament Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading Live Esports Tournaments...</div>
      ) : filteredTournaments.length === 0 ? (
        <div className="bg-[#151A23] p-8 rounded-2xl border border-white/5 text-center text-slate-400">
          <p>No active tournaments found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTournaments.map((t) => (
            <div
              key={t.id}
              className="bg-[#151A23] border border-white/5 hover:border-[#FF4D00]/50 transition-all rounded-2xl overflow-hidden flex flex-col group shadow-xl"
            >
              <div className="p-4 bg-gradient-to-br from-[#1C2333] to-[#121620] border-b border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#FF4D00] px-2 py-0.5 rounded bg-[#FF4D00]/10 border border-[#FF4D00]/20">
                    {t.map_name} • {t.game_mode}
                  </span>
                  <h3 className="font-bold text-white text-base mt-1.5">{t.title}</h3>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Prize Pool</span>
                  <span className="text-lg font-black text-[#FFB800]">₹{t.prize_pool}</span>
                </div>
              </div>

              <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
                <div className="grid grid-cols-3 gap-2 bg-[#0B0E14] p-2.5 rounded-xl border border-white/5 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Entry</span>
                    <span className="text-xs font-black text-white">{Number(t.entry_fee) === 0 ? 'FREE' : `₹${t.entry_fee}`}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Per Kill</span>
                    <span className="text-xs font-black text-[#00E676]">₹{t.per_kill_reward}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Type</span>
                    <span className="text-xs font-black text-white">{t.is_vip_only ? 'VIP Only' : 'Open'}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users size={13} /> Slots Joined
                    </span>
                    <span className="font-bold text-[#FF4D00]">
                      {t.joined_slots}/{t.max_slots} {t.joined_slots >= t.max_slots - 6 ? '(Filling Fast!)' : ''}
                    </span>
                  </div>
                  <div className="w-full bg-[#0B0E14] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-[#FF4D00] to-[#FFB800] h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (t.joined_slots / t.max_slots) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Match Time & Live Countdown Button Area */}
                <div className="pt-2 flex items-center justify-between gap-2 border-t border-white/5">
                  <TournamentCountdown matchTime={t.match_time} />
                  <Link
                    href={`/tournament/${t.id}`}
                    className="px-4 py-2 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/20 flex items-center gap-1 shrink-0 hover:scale-105 active:scale-95"
                  >
                    JOIN MATCH
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Dynamic WhatsApp Support / Group Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 w-12 h-12 rounded-full bg-[#25D366] text-black flex items-center justify-center shadow-xl shadow-[#25D366]/40 hover:scale-110 active:scale-95 transition-all"
        title="Join Official WhatsApp Group"
      >
        <MessageCircle size={26} className="fill-black text-[#25D366]" />
      </a>
    </div>
  );
}
