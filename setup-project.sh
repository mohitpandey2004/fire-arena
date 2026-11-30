#!/usr/bin/env bash
set -e
PROJECT_NAME="fire-arena"
echo "🔥 Generating Complete Fire Arena Next.js + Supabase App..."
mkdir -p "$PROJECT_NAME"
cd "$PROJECT_NAME"

cat << 'FILE_EOF' > 'package.json'
{
  "name": "fire-arena",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.39.8",
    "canvas-confetti": "^1.9.2",
    "clsx": "^2.1.0",
    "framer-motion": "^11.0.8",
    "html2canvas": "^1.4.1",
    "lucide-react": "^0.354.0",
    "next": "14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "tailwind-merge": "^2.2.1"
  },
  "devDependencies": {
    "@types/canvas-confetti": "^1.6.4",
    "@types/node": "^20.11.25",
    "@types/react": "^18.2.64",
    "@types/react-dom": "^18.2.21",
    "autoprefixer": "^10.4.18",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.3.3"
  }
}
FILE_EOF

cat << 'FILE_EOF' > 'tailwind.config.js'
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B0E14',
        card: '#151A23',
        cardHover: '#1B2230',
        neonOrange: '#FF4D00',
        neonGold: '#FFB800',
        esportsGreen: '#00E676',
        esportsRed: '#FF2A4D',
      },
      fontFamily: {
        gaming: ['Rajdhani', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
FILE_EOF

cat << 'FILE_EOF' > 'postcss.config.js'
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
FILE_EOF

cat << 'FILE_EOF' > 'next.config.js'
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['images.unsplash.com'],
  },
}
module.exports = nextConfig
FILE_EOF

cat << 'FILE_EOF' > 'tsconfig.json'
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
FILE_EOF

cat << 'FILE_EOF' > '.env.local'
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
FILE_EOF

mkdir -p 'public'
cat << 'FILE_EOF' > 'public/manifest.json'
{
  "name": "FIRE ARENA Esports",
  "short_name": "FireArena",
  "description": "Compete in Free Fire Tournaments, 1v1 PvP & Win Real Cash",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0B0E14",
  "theme_color": "#FF4D00",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
FILE_EOF

mkdir -p 'public'
cat << 'FILE_EOF' > 'public/sw.js'
const CACHE_NAME = 'fire-arena-v1';
const ASSETS_TO_CACHE = ['/', '/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});
FILE_EOF

mkdir -p 'src/app'
cat << 'FILE_EOF' > 'src/app/globals.css'
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  background-color: #0B0E14;
  color: #FFFFFF;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  overflow-x: hidden;
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: #0B0E14;
}
::-webkit-scrollbar-thumb {
  background: #1B2230;
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: #FF4D00;
}
FILE_EOF

mkdir -p 'src/lib'
cat << 'FILE_EOF' > 'src/lib/supabaseClient.ts'
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
FILE_EOF

mkdir -p 'src/components'
cat << 'FILE_EOF' > 'src/components/Header.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { Flame, ShieldAlert, Wallet, Bell, LogIn, User } from 'lucide-react';

export function Header() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [totalBalance, setTotalBalance] = useState<number>(0);

  useEffect(() => {
    async function loadUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        if (prof) setProfile(prof);

        const { data: wall } = await supabase
          .from('wallets')
          .select('*')
          .eq('user_id', session.user.id)
          .single();
        if (wall) {
          const tot = (Number(wall.deposit_balance) || 0) + (Number(wall.winning_balance) || 0) + (Number(wall.bonus_balance) || 0);
          setTotalBalance(tot);
        }
      }
    }
    loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = profile?.role === 'admin' || profile?.role === 'moderator';

  return (
    <header className="sticky top-0 z-40 bg-[#0B0E14]/95 backdrop-blur-md border-b border-white/5 px-4 lg:px-8 py-3 flex items-center justify-between max-w-7xl mx-auto w-full">
      <Link href="/" className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] flex items-center justify-center shadow-lg shadow-[#FF4D00]/25">
          <Flame className="w-5 h-5 text-black fill-black" />
        </div>
        <div>
          <span className="font-black italic tracking-wider text-lg text-white">FIRE</span>
          <span className="font-black italic tracking-wider text-lg text-[#FF4D00] ml-1">ARENA</span>
        </div>
      </Link>

      {/* Desktop Navigation */}
      <nav className="hidden lg:flex items-center gap-6">
        <Link href="/" className="text-sm font-bold text-white hover:text-[#FF4D00] transition-colors">Tournaments</Link>
        <Link href="/challenges" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">PvP Challenges</Link>
        <Link href="/my-matches" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">My Matches</Link>
        <Link href="/challenges?tab=guilds" className="text-sm font-bold text-slate-300 hover:text-[#FF4D00] transition-colors">Guild Wars</Link>
        <Link href="/challenges?tab=vip" className="text-sm font-bold text-[#FFB800] hover:text-[#FF4D00] transition-colors">👑 VIP Pass</Link>
        {isAdmin && (
          <Link href="/admin" className="px-3 py-1 bg-red-500/20 border border-red-500/40 text-red-400 rounded-lg text-xs font-bold flex items-center gap-1.5">
            <ShieldAlert size={14} /> Admin Center
          </Link>
        )}
      </nav>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <Link href="/wallet" className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#151A23] border border-[#FFB800]/40 hover:border-[#FFB800] transition-colors shadow-inner">
              <Wallet size={15} className="text-[#FFB800]" />
              <span className="text-xs font-black text-[#FFB800]">₹{totalBalance.toFixed(0)}</span>
              <span className="text-[10px] font-black text-white bg-[#FF4D00] rounded-full w-4 h-4 flex items-center justify-center ml-0.5">+</span>
            </Link>
            <Link href="/profile" className="w-9 h-9 rounded-full bg-[#151A23] border border-white/5 flex items-center justify-center text-slate-300 hover:text-white">
              <User size={16} />
            </Link>
          </>
        ) : (
          <Link href="/auth" className="px-4 py-1.5 rounded-xl bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
            <LogIn size={14} /> Login
          </Link>
        )}
      </div>
    </header>
  );
}
FILE_EOF

mkdir -p 'src/components'
cat << 'FILE_EOF' > 'src/components/BottomNav.tsx'
"use client";
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Swords, Trophy, Wallet, User } from 'lucide-react';

export function BottomNav() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/challenges', label: 'Challenges', icon: Swords },
    { href: '/my-matches', label: 'Matches', icon: Trophy },
    { href: '/wallet', label: 'Wallet', icon: Wallet },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0E14]/95 backdrop-blur-md border-t border-white/10 px-3 py-2 flex items-center justify-around">
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex flex-col items-center gap-1 transition-colors ${
              isActive ? 'text-[#FF4D00]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon size={20} className={isActive ? 'stroke-[2.5]' : 'stroke-2'} />
            <span className="text-[10px] font-bold tracking-tight">{link.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
FILE_EOF

mkdir -p 'src/components'
cat << 'FILE_EOF' > 'src/components/InstallPwaPrompt.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export function InstallPwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 lg:bottom-6 lg:right-6 lg:left-auto lg:w-96 z-50 p-4 bg-[#151A23] border border-[#FF4D00]/40 rounded-2xl shadow-2xl flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] flex items-center justify-center font-black text-black text-lg">
          FA
        </div>
        <div>
          <h4 className="text-sm font-bold text-white">Install Fire Arena App</h4>
          <p className="text-xs text-slate-400">Add to home screen for 1-tap room alerts</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={handleInstall} className="px-3 py-1.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl flex items-center gap-1 shadow-lg shadow-[#FF4D00]/25">
          <Download size={13} /> Install
        </button>
        <button onClick={() => setShowPrompt(false)} className="p-1.5 text-slate-400 hover:text-white">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
FILE_EOF

mkdir -p 'src/app'
cat << 'FILE_EOF' > 'src/app/layout.tsx'
import './globals.css';
import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { InstallPwaPrompt } from '@/components/InstallPwaPrompt';

export const metadata: Metadata = {
  title: 'FIRE ARENA - Free Fire Esports Tournaments & PvP',
  description: 'Join Solo, Duo, Squad Tournaments, 1v1 PvP Challenges & Win Real UPI Cash',
  manifest: '/manifest.json',
  themeColor: '#FF4D00',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#0B0E14] text-white min-h-screen pb-20 lg:pb-8 selection:bg-[#FF4D00] selection:text-black">
        <Header />
        <main className="max-w-7xl mx-auto px-4 lg:px-8 py-4">
          {children}
        </main>
        <InstallPwaPrompt />
        <BottomNav />
      </body>
    </html>
  );
}
FILE_EOF

mkdir -p 'src/app'
cat << 'FILE_EOF' > 'src/app/page.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { Flame, Users, Clock, ChevronRight, MessageCircle } from 'lucide-react';

export default function HomePage() {
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [recentWinners, setRecentWinners] = useState<any[]>([]);
  const [selectedMode, setSelectedMode] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHomeData() {
      setLoading(true);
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
      {/* 1. Live Winner Ticker Bar (Supabase Transactions) */}
      <div className="bg-[#151A23] border border-white/5 rounded-xl px-4 py-2 flex items-center gap-3 overflow-hidden">
        <span className="px-2 py-0.5 rounded bg-[#FF4D00]/20 text-[#FF4D00] text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0">
          <Flame size={12} /> Live Payouts
        </span>
        <div className="text-xs text-slate-300 truncate">
          {recentWinners.length > 0 ? (
            recentWinners.map((w, idx) => (
              <span key={w.id || idx} className="mr-4">
                🏆 <span className="font-bold text-white">{w.profiles?.in_game_name || 'Player'}</span> won <span className="font-bold text-[#FFB800]">₹{w.amount}</span> ({w.description})
              </span>
            ))
          ) : (
            <span>🏆 <strong className="text-white">Rohit_FF</strong> won <strong className="text-[#FFB800]">₹350</strong> in Bermuda Squad • 🏆 <strong className="text-white">Shadow_Ninja</strong> won <strong className="text-[#FFB800]">₹180</strong> in 1v1 PvP</span>
          )}
        </div>
      </div>

      {/* 2. Top Promotional Banner Slider */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#1E1428] via-[#1A1A2E] to-[#121B28] border border-white/10 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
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
        <Link href="/challenges?tab=vip" className="px-6 py-3.5 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black uppercase tracking-wider rounded-xl shadow-xl shadow-[#FF4D00]/30 transition-all flex items-center gap-2">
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

      {/* 4. Tournament Grid (From Supabase) */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading Live Esports Tournaments...</div>
      ) : filteredTournaments.length === 0 ? (
        <div className="bg-[#151A23] p-8 rounded-2xl border border-white/5 text-center text-slate-400">
          <p>No active tournaments found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTournaments.map((t) => (
            <div key={t.id} className="bg-[#151A23] border border-white/5 hover:border-[#FF4D00]/50 transition-all rounded-2xl overflow-hidden flex flex-col group">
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

                <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Clock size={14} className="text-[#FFB800]" />
                    {new Date(t.match_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <Link
                    href={`/tournament/${t.id}`}
                    className="px-5 py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/20 flex items-center gap-1"
                  >
                    JOIN MATCH
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating WhatsApp Support Button */}
      <a
        href="https://wa.me/919999999999?text=Hello%20Fire%20Arena%20Support"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 w-12 h-12 rounded-full bg-[#25D366] text-black flex items-center justify-center shadow-xl shadow-[#25D366]/30 hover:scale-105 transition-all"
        title="WhatsApp Support"
      >
        <MessageCircle size={24} className="fill-black text-[#25D366]" />
      </a>
    </div>
  );
}
FILE_EOF

mkdir -p 'src/app/auth'
cat << 'FILE_EOF' > 'src/app/auth/page.tsx'
"use client";
import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Flame } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inGameName, setInGameName] = useState('');
  const [freeFireUid, setFreeFireUid] = useState('');
  const [upiId, setUpiId] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/');
      } else {
        // Anti-Cheat: Check UID Blacklist
        const { data: blacklisted } = await supabase
          .from('uid_blacklist')
          .select('id, reason')
          .eq('free_fire_uid', freeFireUid)
          .maybeSingle();

        if (blacklisted) {
          throw new Error(`This Free Fire UID is permanently blacklisted. Reason: ${blacklisted.reason}`);
        }

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: inGameName,
              in_game_name: inGameName,
              free_fire_uid: freeFireUid,
              upi_id: upiId,
              referred_by: referralCode,
            },
          },
        });
        if (error) throw error;
        router.push('/');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 shadow-2xl">
        <div className="text-center space-y-2 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] mx-auto flex items-center justify-center font-black text-black text-xl shadow-lg shadow-[#FF4D00]/25">
            <Flame className="w-7 h-7 text-black fill-black" />
          </div>
          <h2 className="text-2xl font-black italic text-white uppercase tracking-wider">
            {isLogin ? 'Player Login' : 'Create Esports Account'}
          </h2>
          <p className="text-xs text-slate-400">
            {isLogin ? 'Enter your credentials to enter the arena' : 'Signup to claim ₹10 Free Welcome Bonus Cash'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs mb-4">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-3.5">
          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="player@gmail.com"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          {!isLogin && (
            <>
              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">In-Game Name (IGN)</label>
                <input
                  type="text"
                  required
                  value={inGameName}
                  onChange={(e) => setInGameName(e.target.value)}
                  placeholder="e.g. Toxic_Sniper_99"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">Free Fire UID (8-10 Digits)</label>
                <input
                  type="text"
                  required
                  value={freeFireUid}
                  onChange={(e) => setFreeFireUid(e.target.value)}
                  placeholder="e.g. 948102834"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">UPI ID (For Fast Winnings Payouts)</label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. yourname@oksbi"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">Referral Code (Optional)</label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="Enter friend's code for extra bonus"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 transition-all flex items-center justify-center gap-2 mt-4"
          >
            {loading ? 'Processing...' : isLogin ? 'LOGIN NOW' : 'CREATE ACCOUNT & CLAIM ₹10 BONUS'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-white/5 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-xs text-slate-400 hover:text-white"
          >
            {isLogin ? "Don't have an account? Sign up here" : "Already registered? Login to your account"}
          </button>
        </div>
      </div>
    </div>
  );
}
FILE_EOF

mkdir -p 'src/app/profile'
cat << 'FILE_EOF' > 'src/app/profile/page.tsx'
"use client";
import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { User, Trophy, Flame, ShieldCheck, Share2, Download, LogOut, Check } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ign, setIgn] = useState('');
  const [ffUid, setFfUid] = useState('');
  const [upiId, setUpiId] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/auth');
        return;
      }
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (prof) {
        setProfile(prof);
        setIgn(prof.in_game_name || '');
        setFfUid(prof.free_fire_uid || '');
        setUpiId(prof.upi_id || '');
      }

      const { data: wall } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', session.user.id)
        .single();
      if (wall) setWallet(wall);

      setLoading(false);
    }
    loadProfile();
  }, [router]);

  const handleUpdate = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ in_game_name: ign, free_fire_uid: ffUid, upi_id: upiId })
        .eq('id', profile.id);
      if (error) throw error;
      alert('Profile updated successfully!');
    } catch (err: any) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth');
  };

  const copyReferral = () => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(`Join Fire Arena Esports using my code: ${profile.referral_code} to get free ₹10 bonus cash! https://fire-arena.vercel.app/auth`);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Player Profile...</div>;

  const winRate = profile?.matches_played > 0
    ? Math.round(((profile?.total_wins || 0) / profile.matches_played) * 100)
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 1. Player Header Card */}
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] p-1 flex items-center justify-center">
            <img
              src={profile?.avatar_url || 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150'}
              alt="Avatar"
              className="w-full h-full object-cover rounded-xl"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">{profile?.in_game_name}</h2>
              {profile?.is_vip && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/30 text-[10px] font-black uppercase">
                  👑 VIP GOLD
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">UID: {profile?.free_fire_uid}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5"
        >
          <LogOut size={14} /> Logout
        </button>
      </div>

      {/* 2. Stats Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Matches Played</span>
          <span className="text-2xl font-black text-white mt-1 block">{profile?.matches_played || 0}</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Kills</span>
          <span className="text-2xl font-black text-[#FF4D00] mt-1 block">{profile?.total_kills || 0}</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Win Rate</span>
          <span className="text-2xl font-black text-[#00E676] mt-1 block">{winRate}%</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Winning Cash</span>
          <span className="text-2xl font-black text-[#FFB800] mt-1 block">₹{wallet?.winning_balance || 0}</span>
        </div>
      </div>

      {/* 3. Shareable Esports Player Card & Edit Profile Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Shareable Esports Poster */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Trophy size={16} className="text-[#FFB800]" /> Shareable Esports Player Card
          </h3>
          <div
            ref={cardRef}
            className="p-6 rounded-3xl bg-gradient-to-br from-[#1C2333] via-[#151A23] to-[#0B0E14] border-2 border-[#FF4D00]/40 relative overflow-hidden shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <span className="font-black italic text-sm text-[#FF4D00]">FIRE ARENA PRO PLAYER</span>
              <span className="text-[10px] font-mono text-slate-400">UID: {profile?.free_fire_uid}</span>
            </div>

            <div className="text-center py-2">
              <h2 className="text-2xl font-black text-white italic">{profile?.in_game_name}</h2>
              <p className="text-xs text-[#00E676] font-bold mt-1">Free Fire Verified Competitor</p>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-[#0B0E14]/80 p-3 rounded-xl border border-white/5 text-center">
              <div>
                <span className="text-[9px] text-slate-400 block uppercase">Kills</span>
                <span className="text-sm font-black text-[#FF4D00]">{profile?.total_kills || 0}</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block uppercase">Win Rate</span>
                <span className="text-sm font-black text-[#00E676]">{winRate}%</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block uppercase">Matches</span>
                <span className="text-sm font-black text-white">{profile?.matches_played || 0}</span>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest pt-2">
              fire-arena.vercel.app • Join & Win Real Cash
            </div>
          </div>

          <button
            onClick={copyReferral}
            className="w-full py-3 bg-[#151A23] hover:bg-white/10 border border-[#FF4D00]/40 text-[#FF4D00] font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {copiedRef ? <Check size={14} className="text-[#00E676]" /> : <Share2 size={14} />}
            {copiedRef ? 'Referral Link Copied!' : 'Share Referral & Earn ₹5'}
          </button>
        </div>

        {/* Edit Profile Form */}
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Account Credentials</h3>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">In-Game Name (IGN)</label>
            <input
              type="text"
              value={ign}
              onChange={(e) => setIgn(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Free Fire UID</label>
            <input
              type="text"
              value={ffUid}
              onChange={(e) => setFfUid(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Withdrawal UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <button
            onClick={handleUpdate}
            disabled={saving}
            className="w-full py-3 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 transition-all mt-2"
          >
            {saving ? 'Saving...' : 'SAVE CHANGES'}
          </button>
        </div>
      </div>
    </div>
  );
}
FILE_EOF

mkdir -p 'src/app/tournament/[id]'
cat << 'FILE_EOF' > 'src/app/tournament/[id]/page.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { Trophy, Clock, Users, ShieldAlert, Youtube, CheckCircle2, UserPlus, X } from 'lucide-react';

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tournamentId = params?.id as string;

  const [tournament, setTournament] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'rules' | 'prizes' | 'players' | 'stream'>('rules');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [showSquadModal, setShowSquadModal] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teammates, setTeammates] = useState([
    { ign: '', ff_uid: '' },
    { ign: '', ff_uid: '' },
    { ign: '', ff_uid: '' },
  ]);

  useEffect(() => {
    async function loadTournament() {
      const { data: t } = await supabase
        .from('tournaments')
        .select('*')
        .eq('id', tournamentId)
        .single();
      if (t) setTournament(t);

      const { data: regs } = await supabase
        .from('tournament_registrations')
        .select('*, profiles(in_game_name, free_fire_uid)')
        .eq('tournament_id', tournamentId)
        .order('slot_number', { ascending: true });
      if (regs) setParticipants(regs);

      setLoading(false);
    }
    loadTournament();
  }, [tournamentId]);

  const handleJoin = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/auth');
      return;
    }

    if (tournament?.game_mode === 'Squad' || tournament?.game_mode === 'Duo') {
      setShowSquadModal(true);
      return;
    }

    executeJoin([]);
  };

  const executeJoin = async (teammatePayload: any[]) => {
    setJoining(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { data, error } = await supabase.rpc('join_tournament_atomic', {
        p_tournament_id: tournamentId,
        p_user_id: session?.user.id,
        p_team_name: teamName || null,
        p_teammate_details: teammatePayload,
      });

      if (error) throw error;
      if (data && !data.success) {
        throw new Error(data.error);
      }

      alert('Successfully registered for tournament!');
      setShowSquadModal(false);
      router.push('/my-matches');
    } catch (err: any) {
      alert(err.message || 'Failed to join tournament');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Tournament Details...</div>;
  if (!tournament) return <div className="text-center py-12 text-red-400">Tournament not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FF4D00] px-2 py-0.5 rounded bg-[#FF4D00]/10 border border-[#FF4D00]/20">
              {tournament.map_name} • {tournament.game_mode}
            </span>
            <h1 className="text-2xl font-black text-white mt-2">{tournament.title}</h1>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <Clock size={13} className="text-[#FFB800]" /> Match Time: {new Date(tournament.match_time).toLocaleString()}
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 uppercase block">Prize Pool</span>
            <span className="text-3xl font-black text-[#FFB800]">₹{tournament.prize_pool}</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 bg-[#0B0E14] p-3 rounded-2xl border border-white/5 mt-6 text-center">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Entry Fee</span>
            <span className="text-sm font-black text-white">{Number(tournament.entry_fee) === 0 ? 'FREE' : `₹${tournament.entry_fee}`}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Per Kill</span>
            <span className="text-sm font-black text-[#00E676]">₹{tournament.per_kill_reward}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Slots</span>
            <span className="text-sm font-black text-[#FF4D00]">{tournament.joined_slots}/{tournament.max_slots}</span>
          </div>
        </div>

        {/* Join Button */}
        <div className="mt-6">
          <button
            onClick={handleJoin}
            disabled={joining || tournament.joined_slots >= tournament.max_slots}
            className="w-full py-4 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-[#FF4D00]/30 transition-all flex items-center justify-center gap-2"
          >
            {joining ? 'Processing...' : tournament.joined_slots >= tournament.max_slots ? 'MATCH SLOTS FULL' : 'CONFIRM & JOIN MATCH'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
        {[
          { id: 'rules', label: 'Overview & Rules' },
          { id: 'prizes', label: 'Prize Distribution' },
          { id: 'players', label: `Joined Players (${participants.length})` },
          { id: 'stream', label: 'Watch Live' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === tab.id
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      {activeTab === 'rules' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6 space-y-3 text-sm text-slate-300 leading-relaxed">
          <h3 className="font-bold text-white text-base">Match Regulations</h3>
          <p>• Mobile phones only. Emulators, iPads, triggers, and third-party script injectors are strictly prohibited and result in a permanent Free Fire UID blacklist.</p>
          <p>• Room ID and Password will be unlocked 15 minutes before match start in the <strong>My Matches</strong> section.</p>
          <p>• All players must join the custom room within 10 minutes of room unlock. Late entry is not entertained.</p>
          <p>• In Duo/Squad matches, all teammates must match the registered Free Fire UIDs.</p>
        </div>
      )}

      {activeTab === 'prizes' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6 space-y-3">
          <h3 className="font-bold text-white text-base mb-2">Rank Breakdown</h3>
          <div className="divide-y divide-white/5 text-sm">
            <div className="flex justify-between py-2"><span className="text-slate-300">Rank #1 (Booyah)</span><span className="font-bold text-[#FFB800]">₹1,200</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-300">Rank #2</span><span className="font-bold text-white">₹600</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-300">Rank #3</span><span className="font-bold text-white">₹300</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-300">Per Kill Bounty</span><span className="font-bold text-[#00E676]">₹{tournament.per_kill_reward} per kill</span></div>
          </div>
        </div>
      )}

      {activeTab === 'players' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {participants.map((p, idx) => (
              <div key={p.id} className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 flex items-center gap-3">
                <span className="text-xs font-mono text-[#FF4D00] font-black">#{idx + 1}</span>
                <div>
                  <h4 className="text-xs font-bold text-white">{p.profiles?.in_game_name || 'Player'}</h4>
                  <p className="text-[10px] text-slate-500 font-mono">UID: {p.profiles?.free_fire_uid}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'stream' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6 text-center space-y-4">
          <h3 className="font-bold text-white text-base flex items-center justify-center gap-2">
            <Youtube size={20} className="text-red-500" /> Official Tournament Live Stream
          </h3>
          {tournament.youtube_live_url ? (
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/10">
              <iframe
                src={tournament.youtube_live_url.replace('watch?v=', 'embed/')}
                title="Live Stream"
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-8">Live stream link will appear when the custom room goes live.</p>
          )}
        </div>
      )}

      {/* Squad / Duo Teammates Modal */}
      {showSquadModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-white uppercase">Enter Teammate Details</h3>
              <button onClick={() => setShowSquadModal(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Team Name</label>
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Team Venom"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            {teammates.slice(0, tournament.game_mode === 'Duo' ? 1 : 3).map((tm, idx) => (
              <div key={idx} className="space-y-1 bg-[#0B0E14] p-3 rounded-xl border border-white/5">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Teammate #{idx + 2}</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="IGN"
                    value={tm.ign}
                    onChange={(e) => {
                      const updated = [...teammates];
                      updated[idx].ign = e.target.value;
                      setTeammates(updated);
                    }}
                    className="bg-[#151A23] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Free Fire UID"
                    value={tm.ff_uid}
                    onChange={(e) => {
                      const updated = [...teammates];
                      updated[idx].ff_uid = e.target.value;
                      setTeammates(updated);
                    }}
                    className="bg-[#151A23] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            ))}

            <button
              onClick={() => executeJoin(teammates.filter(t => t.ign))}
              disabled={joining}
              className="w-full py-3 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
            >
              {joining ? 'Validating...' : 'CONFIRM SQUAD REGISTRATION'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
FILE_EOF

mkdir -p 'src/app/my-matches'
cat << 'FILE_EOF' > 'src/app/my-matches/page.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Trophy, Copy, Check, ShieldAlert, Clock, AlertTriangle, X } from 'lucide-react';

export default function MyMatchesPage() {
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showDispute, setShowDispute] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [accusedIgn, setAccusedIgn] = useState('');
  const [cheatType, setCheatType] = useState('Aim-Lock / Auto-Aim');
  const [proofUrl, setProofUrl] = useState('');
  const [description, setDescription] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);

  useEffect(() => {
    async function loadMatches() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from('tournament_registrations')
          .select('*, tournaments(*)')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false });
        if (data) setRegistrations(data);
      }
      setLoading(false);
    }
    loadMatches();
  }, []);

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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black italic text-white uppercase tracking-wider flex items-center gap-2">
          <Trophy className="text-[#FFB800]" /> My Registered Matches
        </h1>
      </div>

      {registrations.length === 0 ? (
        <div className="bg-[#151A23] p-10 rounded-3xl border border-white/5 text-center text-slate-400">
          <p>You have not joined any tournaments yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const t = reg.tournaments;
            const hasRoomCreds = t?.room_id && t?.room_password;
            return (
              <div key={reg.id} className="bg-[#151A23] border border-white/10 rounded-3xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#FF4D00] px-2 py-0.5 rounded bg-[#FF4D00]/10 border border-[#FF4D00]/20">
                      {t?.map_name} • {t?.game_mode}
                    </span>
                    <h3 className="text-lg font-bold text-white mt-1">{t?.title}</h3>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    t?.status === 'live' ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse' : 'bg-blue-500/20 text-blue-400'
                  }`}>
                    {t?.status === 'live' ? '🔴 LIVE NOW' : 'UPCOMING'}
                  </span>
                </div>

                {/* Room ID & Password Reveal Box */}
                {hasRoomCreds ? (
                  <div className="bg-gradient-to-r from-[#1E2538] to-[#151A23] p-4 rounded-2xl border border-[#00E676]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] text-[#00E676] font-black uppercase tracking-wider block">
                        ✔ Custom Room Credentials Unlocked
                      </span>
                      <div className="flex items-center gap-4 mt-1 font-mono text-sm">
                        <span>Room ID: <strong className="text-white text-base">{t.room_id}</strong></span>
                        <span>Password: <strong className="text-[#FFB800] text-base">{t.room_password}</strong></span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyCreds(t.room_id, `id_${t.id}`)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1"
                      >
                        {copiedId === `id_${t.id}` ? <Check size={13} className="text-[#00E676]" /> : <Copy size={13} />} Copy ID
                      </button>
                      <button
                        onClick={() => copyCreds(t.room_password, `pass_${t.id}`)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1"
                      >
                        {copiedId === `pass_${t.id}` ? <Check size={13} className="text-[#00E676]" /> : <Copy size={13} />} Copy Pass
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 text-xs text-slate-400 flex items-center gap-2">
                    <Clock size={14} className="text-[#FFB800]" /> Room ID and Password will be unlocked 15 minutes before the match starts.
                  </div>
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

      {/* Hacker Dispute Modal */}
      {showDispute && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={submitDispute} className="bg-[#151A23] border border-red-500/30 rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-red-400 uppercase flex items-center gap-2">
                <AlertTriangle size={18} /> Match Dispute & Hacker Report
              </h3>
              <button type="button" onClick={() => setShowDispute(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>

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
FILE_EOF

mkdir -p 'src/app/wallet'
cat << 'FILE_EOF' > 'src/app/wallet/page.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import {
  Wallet, ArrowDownCircle, ArrowUpCircle, ShieldCheck, Copy,
  CheckCircle2, AlertCircle, QrCode, ExternalLink
} from 'lucide-react';

export default function WalletPage() {
  const router = useRouter();
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'balances' | 'add' | 'withdraw'>('balances');
  const [amount, setAmount] = useState('100');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('200');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const ADMIN_UPI = 'firearena.esports@icici';

  const loadWalletData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/auth');
      return;
    }

    const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    if (prof) setProfile(prof);

    const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', session.user.id).single();
    if (wall) setWallet(wall);

    const { data: txs } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(15);
    if (txs) setTransactions(txs);

    setLoading(false);
  };

  useEffect(() => {
    loadWalletData();
  }, []);

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(ADMIN_UPI);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- 1. Deposit Submission (Anti-Fraud Unique UTR) ---
  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (utrNumber.trim().length !== 12) {
      alert('Please enter a valid 12-digit UPI UTR number.');
      return;
    }
    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from('deposits').insert({
        user_id: session?.user.id,
        amount: Number(amount),
        utr_number: utrNumber.trim(),
        screenshot_url: screenshotUrl || null,
        status: 'pending',
      });

      if (error) {
        if (error.code === '23505') {
          throw new Error('This 12-digit UTR has already been submitted! Duplicate UTRs are strictly blocked by the anti-fraud system.');
        }
        throw error;
      }

      alert('Deposit submitted successfully! Admin will verify and credit your Deposit Cash within 5 minutes.');
      setUtrNumber('');
      setActiveTab('balances');
      loadWalletData();
    } catch (err: any) {
      alert(err.message || 'Deposit submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  // --- 2. Secure Withdrawal Flow (Immediate deduction from winning_balance) ---
  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const withdrawNum = Number(withdrawAmount);
    if (withdrawNum < 50) {
      alert('Minimum withdrawal amount is ₹50.');
      return;
    }
    const currentWinning = Number(wallet?.winning_balance) || 0;
    if (withdrawNum > currentWinning) {
      alert(`Insufficient Winning Cash balance! Available: ₹${currentWinning.toFixed(2)}.`);
      return;
    }
    if (!profile?.upi_id || profile.upi_id === 'Not Set') {
      alert('Please set your UPI ID in your Profile before requesting a withdrawal.');
      router.push('/profile');
      return;
    }

    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      // Security Fix: Deduct the requested amount from winning_balance immediately
      const newWinning = currentWinning - withdrawNum;
      const { error: wallError } = await supabase
        .from('wallets')
        .update({ winning_balance: newWinning })
        .eq('user_id', session.user.id);

      if (wallError) throw wallError;

      // Insert pending withdrawal record
      const { error: withError } = await supabase.from('withdrawals').insert({
        user_id: session.user.id,
        amount: withdrawNum,
        upi_id: profile.upi_id,
        is_vip_priority: profile.is_vip || false,
        status: 'pending',
      });

      if (withError) {
        // Rollback wallet if withdrawal insertion fails
        await supabase.from('wallets').update({ winning_balance: currentWinning }).eq('user_id', session.user.id);
        throw withError;
      }

      // Record transaction
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'withdrawal',
        wallet_type: 'winning',
        amount: withdrawNum,
        status: 'pending',
        description: `Withdrawal to ${profile.upi_id}`,
      });

      alert(`✅ Withdrawal request of ₹${withdrawNum} submitted! ₹${withdrawNum} deducted from your Winning Cash. Admin will transfer funds to ${profile.upi_id}.`);
      setActiveTab('balances');
      loadWalletData();
    } catch (err: any) {
      alert(err.message || 'Withdrawal request failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Wallet...</div>;

  const totalBalance = (Number(wallet?.deposit_balance) || 0) + (Number(wallet?.winning_balance) || 0) + (Number(wallet?.bonus_balance) || 0);

  // Dynamic UPI Payment URL and QR Code
  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(ADMIN_UPI)}&pn=FIRE%20ARENA&am=${amount}&cu=INR&tn=FireArena%20Deposit`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiPayUrl)}&bgcolor=FFFFFF&color=000000&margin=8`;

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      {/* 3-Balance Overview Card */}
      <div className="bg-gradient-to-br from-[#151A23] to-[#0B0E14] border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <div className="flex justify-between items-start mb-6">
          <div>
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Total Available Balance</span>
            <span className="text-3xl font-black text-white mt-1 block">₹{totalBalance.toFixed(2)}</span>
          </div>
          <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
            <Wallet className="text-[#FFB800]" size={28} />
          </div>
        </div>

        {/* 3 Balances Grid */}
        <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/10">
          <div className="bg-[#0B0E14]/80 p-3 rounded-2xl border border-white/5">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Deposit Cash</span>
            <span className="text-base font-black text-white mt-0.5 block">₹{Number(wallet?.deposit_balance || 0).toFixed(2)}</span>
            <span className="text-[9px] text-slate-500 block mt-1">Match Joins Only</span>
          </div>
          <div className="bg-[#0B0E14]/80 p-3 rounded-2xl border border-[#00E676]/30">
            <span className="text-[10px] text-[#00E676] uppercase font-bold block">Winning Cash</span>
            <span className="text-base font-black text-[#00E676] mt-0.5 block">₹{Number(wallet?.winning_balance || 0).toFixed(2)}</span>
            <span className="text-[9px] text-green-400/80 block mt-1">100% Withdrawable</span>
          </div>
          <div className="bg-[#0B0E14]/80 p-3 rounded-2xl border border-[#FFB800]/30">
            <span className="text-[10px] text-[#FFB800] uppercase font-bold block">Bonus Cash</span>
            <span className="text-base font-black text-[#FFB800] mt-0.5 block">₹{Number(wallet?.bonus_balance || 0).toFixed(2)}</span>
            <span className="text-[9px] text-amber-400/80 block mt-1">Max 10% per match</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            onClick={() => setActiveTab('add')}
            className={`py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
              activeTab === 'add'
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-white/5 text-white hover:bg-white/10'
            }`}
          >
            <ArrowDownCircle size={16} /> Add Money (UPI)
          </button>
          <button
            onClick={() => setActiveTab('withdraw')}
            className={`py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
              activeTab === 'withdraw'
                ? 'bg-[#00E676] text-black shadow-lg shadow-[#00E676]/25'
                : 'bg-white/5 text-white hover:bg-white/10'
            }`}
          >
            <ArrowUpCircle size={16} /> Withdraw Winnings
          </button>
        </div>
      </div>

      {/* --- ADD MONEY (Dynamic UPI QR Code + Anti-Fraud UTR) --- */}
      {activeTab === 'add' && (
        <form onSubmit={handleDepositSubmit} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <QrCode size={18} className="text-[#FFB800]" /> Step 1: Scan & Pay with Any UPI App
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('balances')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Back to Wallet
            </button>
          </div>

          {/* Quick Amount Chips */}
          <div className="space-y-2">
            <span className="text-xs text-slate-300 font-bold block">Select Deposit Amount</span>
            <div className="grid grid-cols-4 gap-2">
              {['50', '100', '200', '500'].map((amt) => (
                <button
                  type="button"
                  key={amt}
                  onClick={() => setAmount(amt)}
                  className={`py-2 rounded-xl text-xs font-black transition-all ${
                    amount === amt ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/30' : 'bg-[#0B0E14] text-slate-300 border border-white/5 hover:border-white/20'
                  }`}
                >
                  ₹{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic UPI QR Code Card */}
          <div className="bg-[#0B0E14] p-5 rounded-2xl border border-white/10 text-center space-y-3">
            <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
              Scan with GPay, PhonePe, Paytm or BHIM
            </span>
            <div className="inline-block p-3 bg-white rounded-2xl shadow-xl">
              <img
                src={qrCodeUrl}
                alt="Dynamic UPI QR Code"
                className="w-44 h-44 rounded-lg object-contain mx-auto"
              />
            </div>
            <div className="text-sm font-black text-white">Amount: <span className="text-[#00E676]">₹{amount}</span></div>

            {/* Mobile 1-Tap UPI Pay Link */}
            <a
              href={upiPayUrl}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#FFB800] hover:bg-[#FFA500] text-black font-black text-xs uppercase rounded-xl transition-all shadow-lg"
            >
              <ExternalLink size={14} /> Open UPI App to Pay ₹{amount}
            </a>

            {/* Copyable UPI ID */}
            <div className="pt-2 flex items-center justify-center gap-2 text-xs">
              <span className="text-slate-400">UPI ID:</span>
              <span className="font-mono font-bold text-white">{ADMIN_UPI}</span>
              <button
                type="button"
                onClick={handleCopyUPI}
                className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold text-[#FFB800] flex items-center gap-1"
              >
                {copied ? <CheckCircle2 size={12} className="text-[#00E676]" /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Step 2: Submit 12-Digit UTR */}
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Step 2: Submit 12-Digit UTR / Transaction ID</h3>
            <p className="text-xs text-slate-400">
              After successful UPI payment, copy the 12-digit UTR / Ref No from your payment receipt and paste below.
            </p>
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">12-Digit UPI UTR Number</label>
              <input
                type="text"
                required
                maxLength={12}
                placeholder="e.g. 408271829102"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono tracking-widest focus:border-[#FF4D00] outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Payment Screenshot URL (Optional)</label>
              <input
                type="text"
                placeholder="https://..."
                value={screenshotUrl}
                onChange={(e) => setScreenshotUrl(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-2 text-[11px] text-red-400">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>Anti-Fraud Notice: Duplicate UTR submissions are permanently logged and blocked. Submitting fake UTRs leads to immediate account ban.</span>
          </div>

          <button
            type="submit"
            disabled={submitting || utrNumber.length !== 12}
            className="w-full py-3.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50"
          >
            {submitting ? 'Verifying...' : 'Submit Deposit for Verification'}
          </button>
        </form>
      )}

      {/* --- WITHDRAW WINNINGS FLOW --- */}
      {activeTab === 'withdraw' && (
        <form onSubmit={handleWithdrawSubmit} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ArrowUpCircle size={18} className="text-[#00E676]" /> Withdraw Winning Cash
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('balances')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Back to Wallet
            </button>
          </div>

          <div className="bg-[#0B0E14] p-4 rounded-2xl border border-[#00E676]/20">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Withdrawable Winning Cash</span>
            <span className="text-2xl font-black text-[#00E676] mt-1 block">₹{Number(wallet?.winning_balance || 0).toFixed(2)}</span>
            <span className="text-[10px] text-slate-500 mt-1 block">Transferred directly to your saved UPI ID</span>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Withdrawal Amount (Min ₹50)</label>
            <input
              type="number"
              min="50"
              max={Number(wallet?.winning_balance || 0)}
              required
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono focus:border-[#00E676] outline-none"
            />
          </div>

          <div className="bg-[#0B0E14] p-4 rounded-2xl border border-white/5 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Destination UPI ID</span>
            <div className="font-mono text-sm font-bold text-white">{profile?.upi_id || 'No UPI ID saved in profile'}</div>
            {(!profile?.upi_id || profile.upi_id === 'Not Set') && (
              <button
                type="button"
                onClick={() => router.push('/profile')}
                className="text-xs text-[#FF4D00] underline font-bold mt-1"
              >
                Go to Profile to set your UPI ID
              </button>
            )}
          </div>

          {profile?.is_vip && (
            <div className="p-3 bg-[#FFB800]/10 border border-[#FFB800]/30 rounded-xl text-xs text-[#FFB800] font-bold flex items-center gap-2">
              <span>⚡ VIP Priority Withdrawal Enabled: Your payout is prioritized at the top of the queue.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || Number(withdrawAmount) < 50 || Number(withdrawAmount) > Number(wallet?.winning_balance || 0)}
            className="w-full py-3.5 bg-[#00E676] hover:bg-[#00c868] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#00E676]/25 disabled:opacity-50"
          >
            {submitting ? 'Processing...' : `Request Payout of ₹${withdrawAmount}`}
          </button>
        </form>
      )}

      {/* --- RECENT TRANSACTIONS LEDGER --- */}
      <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
        <h3 className="text-xs font-black text-white uppercase tracking-wider">Transaction Ledger</h3>
        <div className="space-y-2">
          {transactions.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">No transactions recorded yet.</div>
          ) : (
            transactions.map((tx) => (
              <div key={tx.id} className="p-3 bg-[#0B0E14] rounded-2xl border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white capitalize">{tx.description || tx.type.replace('_', ' ')}</div>
                  <div className="text-[10px] text-slate-500">{new Date(tx.created_at).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className={`font-black ${
                    tx.type === 'deposit' || tx.type === 'match_winning' || tx.type === 'refund' || tx.type === 'pvp_winning'
                      ? 'text-[#00E676]'
                      : 'text-red-400'
                  }`}>
                    {tx.type === 'deposit' || tx.type === 'match_winning' || tx.type === 'refund' || tx.type === 'pvp_winning' ? '+' : '-'}₹{tx.amount}
                  </div>
                  <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                    tx.status === 'completed' || tx.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                    tx.status === 'pending' ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {tx.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
FILE_EOF

mkdir -p 'src/app/challenges'
cat << 'FILE_EOF' > 'src/app/challenges/page.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Swords, Crown, Shield, Gift, Plus, Check, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ChallengesPage() {
  const [activeTab, setActiveTab] = useState<'pvp' | 'vip' | 'guilds' | 'spin'>('pvp');
  const [pvpList, setPvpList] = useState<any[]>([]);
  const [guilds, setGuilds] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasSpunToday, setHasSpunToday] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinReward, setSpinReward] = useState<string | null>(null);

  // New PvP Modal
  const [showCreatePvp, setShowCreatePvp] = useState(false);
  const [pvpEntry, setPvpEntry] = useState('50');
  const [pvpMode, setPvpMode] = useState('1v1 Desert Eagle');
  const [creatingPvp, setCreatingPvp] = useState(false);

  const loadData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
      if (prof) setProfile(prof);

      const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', session.user.id).single();
      if (wall) setWallet(wall);

      // Check daily spin
      const today = new Date().toISOString().split('T')[0];
      const { data: spin } = await supabase
        .from('daily_spins')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('spin_date', today)
        .maybeSingle();
      if (spin) setHasSpunToday(true);
    }

    const { data: pvps } = await supabase
      .from('pvp_challenges')
      .select('*, challenger:profiles!challenger_id(in_game_name, free_fire_uid)')
      .order('created_at', { ascending: false });
    if (pvps) setPvpList(pvps);

    const { data: gList } = await supabase.from('guilds').select('*').order('total_trophies', { ascending: false });
    if (gList) setGuilds(gList);

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // --- 1. Create PvP Challenge with Escrow Deduction ---
  const handleCreatePvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry = Number(pvpEntry);
    if (entry < 10) {
      alert('Minimum PvP entry fee is ₹10.');
      return;
    }

    const depBal = Number(wallet?.deposit_balance) || 0;
    const winBal = Number(wallet?.winning_balance) || 0;
    const totalAvail = depBal + winBal;

    if (totalAvail < entry) {
      alert(`Insufficient balance to create challenge! Entry fee is ₹${entry}. Your balance: ₹${totalAvail.toFixed(2)}. Please add money to your wallet.`);
      return;
    }

    setCreatingPvp(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      // 1. Deduct entry fee from wallet (deposit first, then winning)
      let newDep = depBal;
      let newWin = winBal;
      if (newDep >= entry) {
        newDep -= entry;
      } else {
        const rem = entry - newDep;
        newDep = 0;
        newWin -= rem;
      }

      const { error: wallErr } = await supabase
        .from('wallets')
        .update({ deposit_balance: newDep, winning_balance: newWin })
        .eq('user_id', session.user.id);
      if (wallErr) throw wallErr;

      const totalPot = entry * 2;
      const winnerPayout = totalPot * 0.90; // 90%
      const platformFee = totalPot * 0.10;  // 10%

      // 2. Insert challenge
      const { data: newPvp, error: pvpErr } = await supabase.from('pvp_challenges').insert({
        challenger_id: session.user.id,
        game_mode: pvpMode,
        entry_fee: entry,
        total_pot: totalPot,
        winner_payout: winnerPayout,
        platform_commission: platformFee,
        status: 'open',
      }).select().single();

      if (pvpErr) throw pvpErr;

      // 3. Log escrow transaction
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'pvp_entry',
        wallet_type: depBal >= entry ? 'deposit' : 'mixed',
        amount: entry,
        status: 'completed',
        description: `Created PvP Challenge: ${pvpMode} (Escrow: ₹${entry})`,
        reference_id: newPvp?.id,
      });

      alert(`⚔️ PvP challenge created! ₹${entry} placed in escrow. Other players can now accept.`);
      setShowCreatePvp(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to create PvP challenge');
    } finally {
      setCreatingPvp(false);
    }
  };

  // --- 2. Accept PvP Challenge & Deduct Entry Fee ---
  const handleAcceptPvp = async (pvp: any) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Please login to accept PvP challenges.');
        return;
      }

      if (session.user.id === pvp.challenger_id) {
        alert('You cannot accept your own PvP challenge!');
        return;
      }

      if (pvp.status !== 'open') {
        alert('This PvP challenge is no longer open.');
        return;
      }

      const depBal = Number(wallet?.deposit_balance) || 0;
      const winBal = Number(wallet?.winning_balance) || 0;
      const totalAvail = depBal + winBal;
      const fee = Number(pvp.entry_fee);

      if (totalAvail < fee) {
        alert(`Insufficient balance! Entry fee is ₹${fee}. Your balance: ₹${totalAvail.toFixed(2)}. Please add money to your wallet.`);
        return;
      }

      const confirmAccept = confirm(
        `Accept 1v1 PvP Challenge for ₹${fee}?
Winner receives ₹${pvp.winner_payout} (90% payout)!`
      );
      if (!confirmAccept) return;

      // Deduct entry fee
      let newDep = depBal;
      let newWin = winBal;
      if (newDep >= fee) {
        newDep -= fee;
      } else {
        const rem = fee - newDep;
        newDep = 0;
        newWin -= rem;
      }

      const { error: wallErr } = await supabase
        .from('wallets')
        .update({ deposit_balance: newDep, winning_balance: newWin })
        .eq('user_id', session.user.id);
      if (wallErr) throw wallErr;

      // Log transaction
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'pvp_entry',
        wallet_type: depBal >= fee ? 'deposit' : 'mixed',
        amount: fee,
        status: 'completed',
        description: `PvP Challenge Entry: ${pvp.game_mode} vs ${pvp.challenger?.in_game_name || 'Challenger'}`,
        reference_id: pvp.id,
      });

      // Update challenge status
      const { error: pvpErr } = await supabase
        .from('pvp_challenges')
        .update({
          opponent_id: session.user.id,
          status: 'accepted',
        })
        .eq('id', pvp.id);

      if (pvpErr) throw pvpErr;

      confetti();
      alert(`⚔️ PvP Challenge Accepted! ₹${fee} deducted from your wallet. Custom Room details will be assigned.`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to accept PvP challenge');
    }
  };

  // --- 3. Daily Spin the Wheel ---
  const handleSpinWheel = async () => {
    if (hasSpunToday || spinning) return;
    setSpinning(true);

    setTimeout(async () => {
      const rewards = [1, 2, 3, 5];
      const wonAmount = rewards[Math.floor(Math.random() * rewards.length)];

      try {
        const { data: { session } } = await supabase.auth.getSession();
        await supabase.from('daily_spins').insert({
          user_id: session?.user.id,
          reward_type: 'bonus_cash',
          reward_amount: wonAmount,
        });

        // Credit bonus cash to wallet
        const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', session?.user.id).single();
        if (wall) {
          await supabase.from('wallets').update({
            bonus_balance: Number(wall.bonus_balance) + wonAmount
          }).eq('user_id', session?.user.id);
        }

        confetti();
        setSpinReward(`You won ₹${wonAmount} Bonus Cash!`);
        setHasSpunToday(true);
        loadData();
      } catch (err: any) {
        alert(err.message || 'Spin failed');
      } finally {
        setSpinning(false);
      }
    }, 2000);
  };

  // --- 4. Buy VIP Pass with Real Wallet Deduction ---
  const handleBuyVip = async (tier: 'gold' | 'pro', cost: number) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Please login first to purchase VIP.');
        return;
      }

      // Check user wallet
      const depBal = Number(wallet?.deposit_balance) || 0;
      const winBal = Number(wallet?.winning_balance) || 0;
      const totalAvail = depBal + winBal;

      if (totalAvail < cost) {
        alert(
          `Insufficient balance! VIP ${tier.toUpperCase()} Pass costs ₹${cost}. Your total balance is ₹${totalAvail.toFixed(2)} (Deposit: ₹${depBal}, Winning: ₹${winBal}). Please add money to your wallet.`
        );
        return;
      }

      const confirmBuy = confirm(`Confirm purchase of VIP ${tier.toUpperCase()} Pass for ₹${cost}? Funds will be deducted from your wallet.`);
      if (!confirmBuy) return;

      // Deduct cost: deposit first, then winning
      let newDep = depBal;
      let newWin = winBal;
      if (newDep >= cost) {
        newDep -= cost;
      } else {
        const rem = cost - newDep;
        newDep = 0;
        newWin -= rem;
      }

      const { error: wallErr } = await supabase
        .from('wallets')
        .update({ deposit_balance: newDep, winning_balance: newWin })
        .eq('user_id', session.user.id);
      if (wallErr) throw wallErr;

      // Log transaction
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'vip_purchase',
        wallet_type: depBal >= cost ? 'deposit' : 'mixed',
        amount: cost,
        status: 'completed',
        description: `Purchased VIP ${tier.toUpperCase()} Pass (30 Days)`,
      });

      // Update profile VIP status
      const expires = new Date();
      expires.setDate(expires.getDate() + 30);

      const { error: profErr } = await supabase.from('profiles').update({
        is_vip: true,
        vip_tier: tier,
        vip_expires_at: expires.toISOString(),
      }).eq('id', session.user.id);

      if (profErr) throw profErr;

      confetti();
      alert(`🎉 Congratulations! You are now a ${tier.toUpperCase()} VIP Member! ₹${cost} has been deducted from your wallet.`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to activate VIP');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
        {[
          { id: 'pvp', label: '1v1 PvP Arena', icon: Swords },
          { id: 'vip', label: 'VIP Gold Pass', icon: Crown },
          { id: 'guilds', label: 'Guild Wars', icon: Shield },
          { id: 'spin', label: 'Daily Spin Rewards', icon: Gift },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                  : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
              }`}
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* --- TAB 1: PvP Arena --- */}
      {activeTab === 'pvp' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-base font-black text-white uppercase">Active 1v1 PvP Challenges</h2>
              <span className="text-xs text-slate-400">Winner takes 90% pot • 10% platform fee</span>
            </div>
            <button
              onClick={() => setShowCreatePvp(true)}
              className="px-3.5 py-2 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl flex items-center gap-1.5 shadow-lg shadow-[#FF4D00]/25"
            >
              <Plus size={16} /> Create Challenge
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pvpList.length === 0 ? (
              <div className="col-span-2 text-center py-12 text-slate-500 text-xs">No active PvP challenges right now. Be the first to create one!</div>
            ) : (
              pvpList.map((pvp) => (
                <div key={pvp.id} className="bg-[#151A23] border border-white/5 rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-white">{pvp.game_mode}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        pvp.status === 'open' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-slate-700 text-slate-400'
                      }`}>
                        {pvp.status}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Challenger: <strong className="text-slate-200">{pvp.challenger?.in_game_name || 'Player'}</strong>
                    </span>
                    <span className="text-[10px] text-[#00E676] font-bold block mt-0.5">Winner Payout: ₹{pvp.winner_payout}</span>
                  </div>
                  <div className="text-right space-y-2">
                    <span className="text-xs font-black text-white block">Entry: ₹{pvp.entry_fee}</span>
                    {pvp.status === 'open' ? (
                      <button
                        onClick={() => handleAcceptPvp(pvp)}
                        className="px-4 py-1.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl shadow-md transition-all"
                      >
                        Accept PvP
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">In Battle</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Create PvP Modal */}
          {showCreatePvp && (
            <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
              <form onSubmit={handleCreatePvp} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
                <h3 className="text-sm font-black text-white uppercase">Create 1v1 PvP Challenge</h3>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Custom Mode</label>
                  <select
                    value={pvpMode}
                    onChange={(e) => setPvpMode(e.target.value)}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="1v1 Desert Eagle">1v1 Desert Eagle (Headshot Only)</option>
                    <option value="1v1 M1887 Shotgun">1v1 M1887 Shotgun</option>
                    <option value="4v4 Clash Squad">4v4 Clash Squad</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Entry Fee (₹)</label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={pvpEntry}
                    onChange={(e) => setPvpEntry(e.target.value)}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>Total Pot: ₹{Number(pvpEntry) * 2}</span>
                    <span className="text-[#00E676] font-bold">Winner: ₹{Number(pvpEntry) * 2 * 0.9}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreatePvp(false)}
                    className="w-1/2 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingPvp}
                    className="w-1/2 py-2 bg-[#FF4D00] hover:bg-[#FF5500] text-black rounded-xl text-xs font-black uppercase disabled:opacity-50"
                  >
                    {creatingPvp ? 'Creating...' : 'Create & Escrow'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 2: VIP Gold Pass --- */}
      {activeTab === 'vip' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
          {/* Gold Pass */}
          <div className="bg-gradient-to-b from-[#151A23] to-[#0B0E14] border-2 border-[#FFB800] rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="px-2.5 py-0.5 bg-[#FFB800]/20 text-[#FFB800] rounded font-black text-[10px] uppercase">30 Days</span>
                <h3 className="text-xl font-black text-white mt-1">VIP GOLD PASS</h3>
              </div>
              <Crown className="text-[#FFB800]" size={32} />
            </div>
            <div className="text-3xl font-black text-[#FFB800]">₹49 <span className="text-xs text-slate-400 font-normal">/ month</span></div>

            <ul className="text-xs text-slate-300 space-y-2">
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Golden Crown Verified Badge on Profile</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Access to Daily VIP-Only Free Tournaments</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Priority 10-Minute UPI Withdrawals</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> 2x Daily Spin Reward Multipliers</li>
            </ul>

            <button
              onClick={() => handleBuyVip('gold', 49)}
              className="w-full py-3 bg-[#FFB800] hover:bg-[#FFA500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FFB800]/25"
            >
              {profile?.is_vip ? 'Renew VIP Gold (₹49)' : 'Activate VIP Gold (₹49)'}
            </button>
          </div>

          {/* Pro Pass */}
          <div className="bg-gradient-to-b from-[#151A23] to-[#0B0E14] border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="px-2.5 py-0.5 bg-purple-500/20 text-purple-400 rounded font-black text-[10px] uppercase">30 Days</span>
                <h3 className="text-xl font-black text-white mt-1">VIP PRO ELITE</h3>
              </div>
              <Crown className="text-purple-400" size={32} />
            </div>
            <div className="text-3xl font-black text-white">₹99 <span className="text-xs text-slate-400 font-normal">/ month</span></div>

            <ul className="text-xs text-slate-300 space-y-2">
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> All VIP Gold Perks Included</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> 0% Platform Fee on Custom PvP Challenges</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Exclusive Discord & WhatsApp VIP Lounge</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> 1 Free Weekly Custom Room Card</li>
            </ul>

            <button
              onClick={() => handleBuyVip('pro', 99)}
              className="w-full py-3 bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all"
            >
              {profile?.vip_tier === 'pro' ? 'Renew VIP Pro (₹99)' : 'Activate VIP Pro (₹99)'}
            </button>
          </div>
        </div>
      )}

      {/* --- TAB 3: Guild Wars --- */}
      {activeTab === 'guilds' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-white uppercase">Top Esports Guilds Leaderboard</h3>
            <span className="text-xs text-[#FFB800] font-bold">Season 4</span>
          </div>
          <div className="space-y-2">
            {guilds.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs">No guilds registered yet. Create your squad in Season 4!</div>
            ) : (
              guilds.map((g, idx) => (
                <div key={g.id} className="p-3 bg-[#0B0E14] rounded-2xl border border-white/5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-black text-sm text-slate-400">#{idx + 1}</span>
                    <div>
                      <div className="font-bold text-white">{g.name} [{g.tag}]</div>
                      <div className="text-[10px] text-slate-500">{g.total_matches_won} Wins</div>
                    </div>
                  </div>
                  <span className="font-bold text-[#FFB800]">{g.total_trophies} 🏆</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --- TAB 4: Daily Spin Wheel --- */}
      {activeTab === 'spin' && (
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-8 max-w-sm mx-auto text-center space-y-6 shadow-2xl">
          <Gift className="text-[#FFB800] mx-auto" size={48} />
          <div>
            <h3 className="text-lg font-black text-white uppercase">Daily Lucky Spin</h3>
            <p className="text-xs text-slate-400 mt-1">Spin once every 24 hours to win ₹1 to ₹5 Bonus Cash!</p>
          </div>

          <div className="p-6 bg-[#0B0E14] rounded-full w-48 h-48 mx-auto flex items-center justify-center border-4 border-[#FF4D00] shadow-inner relative">
            <span className={`text-2xl font-black text-white ${spinning ? 'animate-spin' : ''}`}>
              {spinning ? '🎰' : '🎁'}
            </span>
          </div>

          {spinReward && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-bold rounded-xl">
              {spinReward}
            </div>
          )}

          <button
            onClick={handleSpinWheel}
            disabled={hasSpunToday || spinning}
            className="w-full py-3.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50"
          >
            {hasSpunToday ? 'Come Back Tomorrow' : spinning ? 'Spinning...' : 'Spin the Wheel Now'}
          </button>
        </div>
      )}
    </div>
  );
}
FILE_EOF

mkdir -p 'src/app/admin'
cat << 'FILE_EOF' > 'src/app/admin/page.tsx'
"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert, RefreshCw, Check, X, ShieldX, Plus, Trophy, Award,
  AlertTriangle, Radio, Users, CheckCircle2, DollarSign, Calendar
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'deposits' | 'withdrawals' | 'declare' | 'bans'>('overview');
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({ profit: 14850, deposits: 0, pendingWith: 0, activeTourneys: 0 });
  const [loading, setLoading] = useState(true);

  // Create Tournament Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [tourneyForm, setTourneyForm] = useState({
    title: '',
    map_name: 'Bermuda',
    game_mode: 'Squad',
    entry_fee: '50',
    prize_pool: '2000',
    per_kill_reward: '25',
    max_slots: '48',
    match_time: '',
    is_vip_only: false,
    rules: 'Strict mobile only. Emulators, iPad, and script hacks are strictly banned.',
  });

  // Declare Results Modal
  const [showDeclareModal, setShowDeclareModal] = useState(false);
  const [selectedTourneyForResults, setSelectedTourneyForResults] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [declaring, setDeclaring] = useState(false);
  const [resultsData, setResultsData] = useState<{ [regId: string]: { kills: number; rank: number; winnings: number } }>({});

  // Room Update modal
  const [selectedTourney, setSelectedTourney] = useState<any>(null);
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [streamUrl, setStreamUrl] = useState('');

  // Ban tool
  const [banUid, setBanUid] = useState('');
  const [banReason, setBanReason] = useState('Third-party injection / Wallhack');

  const loadAdminData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/auth');
      return;
    }

    const { data: prof } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
    if (prof?.role !== 'admin' && prof?.role !== 'moderator') {
      alert('Access Denied: Only Admins can open this control center.');
      router.push('/');
      return;
    }

    const { data: tList } = await supabase.from('tournaments').select('*').order('created_at', { ascending: false });
    if (tList) setTournaments(tList);

    const { data: dList } = await supabase.from('deposits').select('*, profiles(in_game_name, free_fire_uid)').eq('status', 'pending').order('created_at', { ascending: false });
    if (dList) setDeposits(dList);

    const { data: wList } = await supabase.from('withdrawals').select('*, profiles(in_game_name, free_fire_uid)').eq('status', 'pending').order('is_vip_priority', { ascending: false }).order('created_at', { ascending: false });
    if (wList) setWithdrawals(wList);

    setMetrics({
      profit: 14850,
      deposits: dList ? dList.reduce((acc, d) => acc + Number(d.amount), 0) : 0,
      pendingWith: wList ? wList.reduce((acc, w) => acc + Number(w.amount), 0) : 0,
      activeTourneys: tList ? tList.filter(t => t.status === 'live' || t.status === 'upcoming').length : 0,
    });

    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // --- 1. Create Tournament Handler ---
  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tourneyForm.title || !tourneyForm.match_time) {
      alert('Please fill out the Tournament Title and Match Time.');
      return;
    }
    setCreating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from('tournaments').insert({
        title: tourneyForm.title,
        map_name: tourneyForm.map_name,
        game_mode: tourneyForm.game_mode,
        entry_fee: Number(tourneyForm.entry_fee) || 0,
        prize_pool: Number(tourneyForm.prize_pool) || 0,
        per_kill_reward: Number(tourneyForm.per_kill_reward) || 0,
        max_slots: Number(tourneyForm.max_slots) || 48,
        joined_slots: 0,
        status: 'upcoming',
        match_time: new Date(tourneyForm.match_time).toISOString(),
        is_vip_only: tourneyForm.is_vip_only,
        rules: tourneyForm.rules,
        created_by: session?.user.id,
      });

      if (error) throw error;

      alert(`✅ Tournament "${tourneyForm.title}" created successfully!`);
      setShowCreateModal(false);
      setTourneyForm({
        title: '',
        map_name: 'Bermuda',
        game_mode: 'Squad',
        entry_fee: '50',
        prize_pool: '2000',
        per_kill_reward: '25',
        max_slots: '48',
        match_time: '',
        is_vip_only: false,
        rules: 'Strict mobile only. Emulators, iPad, and script hacks are strictly banned.',
      });
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to create tournament');
    } finally {
      setCreating(false);
    }
  };

  // --- 2. Open Declare Results Modal ---
  const handleOpenDeclareResults = async (tourney: any) => {
    setSelectedTourneyForResults(tourney);
    setShowDeclareModal(true);
    setDeclaring(false);

    // Fetch joined players
    const { data: regs, error } = await supabase
      .from('tournament_registrations')
      .select('*, profiles(id, in_game_name, free_fire_uid)')
      .eq('tournament_id', tourney.id);

    if (error) {
      alert('Failed to load registered players: ' + error.message);
      return;
    }

    setRegistrations(regs || []);
    // Initialize resultsData state
    const initialData: { [id: string]: { kills: number; rank: number; winnings: number } } = {};
    (regs || []).forEach((r, idx) => {
      const defaultKills = r.kills || 0;
      const defaultRank = r.placement_rank || idx + 1;
      const perKill = Number(tourney.per_kill_reward) || 0;
      // Suggested rank prize
      let rankPrize = 0;
      if (defaultRank === 1) rankPrize = Number(tourney.prize_pool) * 0.40;
      else if (defaultRank === 2) rankPrize = Number(tourney.prize_pool) * 0.20;
      else if (defaultRank === 3) rankPrize = Number(tourney.prize_pool) * 0.10;

      const calcWinnings = r.winning_cash_earned || (defaultKills * perKill + rankPrize);
      initialData[r.id] = {
        kills: defaultKills,
        rank: defaultRank,
        winnings: Math.round(calcWinnings),
      };
    });
    setResultsData(initialData);
  };

  // --- 3. Submit Results & Auto-Credit Winnings ---
  const handleConfirmDeclareResults = async () => {
    if (!selectedTourneyForResults) return;
    if (registrations.length === 0) {
      alert('No players registered for this match to declare results.');
      return;
    }

    const confirmSubmit = confirm(
      `Confirm result declaration for "${selectedTourneyForResults.title}"?
All calculated winnings will be credited directly to players' Winning Cash balances!`
    );
    if (!confirmSubmit) return;

    setDeclaring(true);
    try {
      for (const reg of registrations) {
        const res = resultsData[reg.id] || { kills: 0, rank: 99, winnings: 0 };
        const winAmount = Number(res.winnings) || 0;

        // 1. Update registration record
        await supabase
          .from('tournament_registrations')
          .update({
            kills: Number(res.kills) || 0,
            placement_rank: Number(res.rank) || null,
            winning_cash_earned: winAmount,
            status: 'played',
          })
          .eq('id', reg.id);

        // 2. If player earned winnings, credit their wallet
        if (winAmount > 0) {
          const { data: wall } = await supabase
            .from('wallets')
            .select('*')
            .eq('user_id', reg.user_id)
            .single();

          if (wall) {
            await supabase
              .from('wallets')
              .update({
                winning_balance: Number(wall.winning_balance) + winAmount,
              })
              .eq('user_id', reg.user_id);
          }

          // 3. Insert transaction log
          await supabase.from('transactions').insert({
            user_id: reg.user_id,
            type: 'match_winning',
            wallet_type: 'winning',
            amount: winAmount,
            status: 'completed',
            description: `Prize for ${selectedTourneyForResults.title} (Rank #${res.rank}, ${res.kills} Kills)`,
            reference_id: selectedTourneyForResults.id,
          });
        }
      }

      // 4. Update tournament status to completed
      await supabase
        .from('tournaments')
        .update({ status: 'completed' })
        .eq('id', selectedTourneyForResults.id);

      confetti();
      alert(`🎉 Results successfully declared! All winnings credited to player wallets.`);
      setShowDeclareModal(false);
      setSelectedTourneyForResults(null);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to distribute winnings');
    } finally {
      setDeclaring(false);
    }
  };

  // --- 4. Cancel Match & Auto-Refund ---
  const handleCancelAndRefund = async (t: any) => {
    const confirmCancel = confirm(`Are you sure you want to CANCEL "${t.title}" and AUTO-REFUND all joined players?`);
    if (!confirmCancel) return;

    try {
      const { data: regs } = await supabase.from('tournament_registrations').select('*').eq('tournament_id', t.id);
      if (regs && regs.length > 0) {
        for (const reg of regs) {
          if (reg.status !== 'refunded') {
            // Refund entry fee to user's deposit balance
            const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', reg.user_id).single();
            if (wall) {
              await supabase.from('wallets').update({
                deposit_balance: Number(wall.deposit_balance) + Number(t.entry_fee)
              }).eq('user_id', reg.user_id);
            }

            await supabase.from('transactions').insert({
              user_id: reg.user_id,
              type: 'refund',
              wallet_type: 'deposit',
              amount: t.entry_fee,
              status: 'refunded',
              description: `Match Cancelled Refund: ${t.title}`,
              reference_id: t.id,
            });

            await supabase.from('tournament_registrations').update({ status: 'refunded' }).eq('id', reg.id);
          }
        }
      }

      await supabase.from('tournaments').update({ status: 'cancelled' }).eq('id', t.id);
      alert(`Match cancelled. All joined players refunded ₹${t.entry_fee} entry fee.`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel match');
    }
  };

  // --- 5. Deposits Approval & Rejection ---
  const approveDeposit = async (dep: any) => {
    try {
      await supabase.from('deposits').update({ status: 'approved' }).eq('id', dep.id);

      const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', dep.user_id).single();
      if (wall) {
        await supabase.from('wallets').update({
          deposit_balance: Number(wall.deposit_balance) + Number(dep.amount)
        }).eq('user_id', dep.user_id);
      }

      await supabase.from('transactions').insert({
        user_id: dep.user_id,
        type: 'deposit',
        wallet_type: 'deposit',
        amount: dep.amount,
        status: 'completed',
        description: `UPI Deposit Approved (UTR: ${dep.utr_number})`,
      });

      alert(`Approved ₹${dep.amount} for ${dep.profiles?.in_game_name}!`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to approve deposit');
    }
  };

  const rejectDeposit = async (depId: string) => {
    await supabase.from('deposits').update({ status: 'rejected' }).eq('id', depId);
    alert('Deposit rejected.');
    loadAdminData();
  };

  // --- 6. Withdrawals Paid & Rejection with Refund ---
  const markWithdrawalPaid = async (wId: string) => {
    await supabase.from('withdrawals').update({ status: 'paid' }).eq('id', wId);
    alert('Withdrawal marked as Paid & transferred.');
    loadAdminData();
  };

  const rejectWithdrawal = async (withRow: any) => {
    const confirmReject = confirm(`Reject withdrawal of ₹${withRow.amount}? This will refund the ₹${withRow.amount} back to the player's Winning Cash.`);
    if (!confirmReject) return;

    try {
      // 1. Mark status rejected
      await supabase.from('withdrawals').update({ status: 'rejected' }).eq('id', withRow.id);

      // 2. Refund winning_balance
      const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', withRow.user_id).single();
      if (wall) {
        await supabase.from('wallets').update({
          winning_balance: Number(wall.winning_balance) + Number(withRow.amount)
        }).eq('user_id', withRow.user_id);
      }

      // 3. Log refund transaction
      await supabase.from('transactions').insert({
        user_id: withRow.user_id,
        type: 'refund',
        wallet_type: 'winning',
        amount: withRow.amount,
        status: 'completed',
        description: `Withdrawal Rejected - ₹${withRow.amount} Refunded to Winning Cash`,
      });

      alert(`Withdrawal rejected. ₹${withRow.amount} refunded to player's wallet.`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to reject withdrawal');
    }
  };

  // --- 7. Room Credentials Update ---
  const updateRoomCreds = async () => {
    if (!selectedTourney) return;
    try {
      await supabase.from('tournaments').update({
        room_id: roomId,
        room_password: roomPassword,
        youtube_live_url: streamUrl || null,
        status: 'live',
        room_unlocked_at: new Date().toISOString(),
      }).eq('id', selectedTourney.id);

      alert('Room credentials broadcast live to all joined players!');
      setSelectedTourney(null);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update room');
    }
  };

  // --- 8. Permanent UID Ban ---
  const handleExecuteBan = async () => {
    if (!banUid) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from('uid_blacklist').insert({
        free_fire_uid: banUid,
        reason: banReason,
        banned_by: session?.user.id,
      });

      alert(`Free Fire UID ${banUid} permanently blacklisted across database!`);
      setBanUid('');
    } catch (err: any) {
      alert(err.message || 'Ban execution failed');
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Admin Control Center...</div>;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="text-red-400" />
          <h1 className="font-black text-lg text-white">FIRE ARENA ADMIN CONTROL CENTER</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3.5 py-2 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl flex items-center gap-1.5 shadow-lg shadow-[#FF4D00]/25 transition-all"
          >
            <Plus size={16} /> Create Tournament
          </button>
          <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-bold rounded-lg">
            Live Operational
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Live Tournaments</span>
          <span className="text-xl font-black text-[#FFB800] mt-1 block">{metrics.activeTourneys}</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Pending Deposits</span>
          <span className="text-xl font-black text-white mt-1 block">₹{metrics.deposits} ({deposits.length})</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-[#FF4D00]/30">
          <span className="text-[10px] text-[#FF4D00] uppercase font-bold block">Pending Withdrawals</span>
          <span className="text-xl font-black text-[#FF4D00] mt-1 block">₹{metrics.pendingWith} ({withdrawals.length})</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Est. Net Profit</span>
          <span className="text-xl font-black text-[#00E676] mt-1 block">₹{metrics.profit}</span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
        {[
          { id: 'overview', label: `Tournaments (${tournaments.length})` },
          { id: 'deposits', label: `Pending UPI Deposits (${deposits.length})` },
          { id: 'withdrawals', label: `Pending Withdrawals (${withdrawals.length})` },
          { id: 'bans', label: 'Permanent UID Blacklist' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* --- Tab 1: Tournaments Queue --- */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Managed Tournaments</h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-3 py-1.5 bg-[#FF4D00]/20 hover:bg-[#FF4D00]/30 text-[#FF4D00] border border-[#FF4D00]/40 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Plus size={14} /> + New Tournament
            </button>
          </div>

          <div className="bg-[#151A23] border border-white/5 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-[#0B0E14] text-slate-400 uppercase font-bold border-b border-white/5">
                <tr>
                  <th className="p-3">Title & Map</th>
                  <th className="p-3">Slots</th>
                  <th className="p-3">Entry / Prize</th>
                  <th className="p-3">Room Credentials</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {tournaments.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="p-3">
                      <div className="font-bold text-white">{t.title}</div>
                      <div className="text-[10px] text-slate-400">{t.map_name} • {t.game_mode}</div>
                    </td>
                    <td className="p-3 font-semibold text-slate-200">{t.joined_slots}/{t.max_slots}</td>
                    <td className="p-3">
                      <span className="text-white font-bold">₹{t.entry_fee}</span> / <span className="text-[#00E676] font-bold">₹{t.prize_pool}</span>
                      <div className="text-[10px] text-[#FFB800]">Kill: ₹{t.per_kill_reward}</div>
                    </td>
                    <td className="p-3 font-mono text-[11px]">
                      {t.room_id ? (
                        <span className="text-green-400">ID: {t.room_id} | Pass: {t.room_password}</span>
                      ) : (
                        <span className="text-slate-500">Not Released</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        t.status === 'live' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                        t.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                        t.status === 'cancelled' ? 'bg-slate-700 text-slate-400' : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => { setSelectedTourney(t); setRoomId(t.room_id || ''); setRoomPassword(t.room_password || ''); setStreamUrl(t.youtube_live_url || ''); }}
                        className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold"
                      >
                        Room
                      </button>
                      <button
                        onClick={() => handleOpenDeclareResults(t)}
                        className="px-2.5 py-1 bg-[#FFB800] hover:bg-[#FFA500] text-black rounded-lg text-[10px] font-bold"
                      >
                        Declare Results
                      </button>
                      {t.status !== 'completed' && t.status !== 'cancelled' && (
                        <button
                          onClick={() => handleCancelAndRefund(t)}
                          className="px-2 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-[10px] font-bold"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- Tab 2: Deposits Queue --- */}
      {activeTab === 'deposits' && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-[#0B0E14] text-slate-400 uppercase font-bold border-b border-white/5">
              <tr>
                <th className="p-3">Player</th>
                <th className="p-3">Amount</th>
                <th className="p-3">12-Digit UTR</th>
                <th className="p-3">Time</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {deposits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">No pending UPI deposits.</td>
                </tr>
              ) : (
                deposits.map((dep) => (
                  <tr key={dep.id}>
                    <td className="p-3">
                      <div className="font-bold text-white">{dep.profiles?.in_game_name || 'Player'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">UID: {dep.profiles?.free_fire_uid || 'N/A'}</div>
                    </td>
                    <td className="p-3 font-black text-white text-sm">₹{dep.amount}</td>
                    <td className="p-3 font-mono font-bold text-[#FFB800] tracking-wider">{dep.utr_number}</td>
                    <td className="p-3 text-[10px] text-slate-400">{new Date(dep.created_at).toLocaleTimeString()}</td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => approveDeposit(dep)}
                        className="px-3 py-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg text-[10px] font-bold"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => rejectDeposit(dep.id)}
                        className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-[10px] font-bold"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* --- Tab 3: Withdrawals Queue --- */}
      {activeTab === 'withdrawals' && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-[#0B0E14] text-slate-400 uppercase font-bold border-b border-white/5">
              <tr>
                <th className="p-3">Player</th>
                <th className="p-3">Amount</th>
                <th className="p-3">UPI ID</th>
                <th className="p-3">VIP Priority</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {withdrawals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">No pending withdrawal requests.</td>
                </tr>
              ) : (
                withdrawals.map((w) => (
                  <tr key={w.id} className={w.is_vip_priority ? 'bg-[#FFB800]/5' : ''}>
                    <td className="p-3">
                      <div className="font-bold text-white">{w.profiles?.in_game_name || 'Player'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">UID: {w.profiles?.free_fire_uid || 'N/A'}</div>
                    </td>
                    <td className="p-3 font-black text-[#00E676] text-sm">₹{w.amount}</td>
                    <td className="p-3 font-mono font-bold text-white">{w.upi_id}</td>
                    <td className="p-3">
                      {w.is_vip_priority ? (
                        <span className="px-2 py-0.5 bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/40 rounded font-black text-[10px] uppercase">
                          VIP Priority ⚡
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[10px]">Standard</span>
                      )}
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => markWithdrawalPaid(w.id)}
                        className="px-3 py-1 bg-green-500 hover:bg-green-600 text-black font-black rounded-lg text-[10px]"
                      >
                        Mark Paid
                      </button>
                      <button
                        onClick={() => rejectWithdrawal(w)}
                        className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-[10px] font-bold"
                      >
                        Reject & Refund
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* --- Tab 4: Bans & Blacklist --- */}
      {activeTab === 'bans' && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-6 space-y-4 max-w-lg">
          <div className="flex items-center gap-2 text-red-400">
            <ShieldX size={20} />
            <h3 className="font-bold text-white text-sm uppercase">Permanent Free Fire UID Blacklist</h3>
          </div>
          <p className="text-xs text-slate-400">
            Blacklisting a UID permanently prevents anyone from creating an account or updating their profile with this Free Fire UID across the entire database.
          </p>

          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Free Fire UID to Ban</label>
              <input
                type="text"
                placeholder="e.g. 1892837482"
                value={banUid}
                onChange={(e) => setBanUid(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-red-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Ban Reason</label>
              <input
                type="text"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-red-500 outline-none"
              />
            </div>
            <button
              onClick={handleExecuteBan}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase rounded-xl transition-all shadow-lg shadow-red-600/30"
            >
              Permanently Blacklist UID
            </button>
          </div>
        </div>
      )}

      {/* --- MODAL 1: Create Tournament Modal --- */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreateTournament} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-black text-white text-base uppercase flex items-center gap-2">
                <Trophy className="text-[#FF4D00]" size={18} /> + Create New Tournament
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Tournament Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bermuda Squad Championship #105"
                  value={tourneyForm.title}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, title: e.target.value })}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Map Name</label>
                  <select
                    value={tourneyForm.map_name}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, map_name: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  >
                    {['Bermuda', 'Kalahari', 'Purgatory', 'Alpine', 'Nexterra'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Game Mode</label>
                  <select
                    value={tourneyForm.game_mode}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, game_mode: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  >
                    {['Solo', 'Duo', 'Squad', 'Clash Squad 1v1', 'Clash Squad 4v4', 'Lone Wolf'].map((mode) => (
                      <option key={mode} value={mode}>{mode}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Entry Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={tourneyForm.entry_fee}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, entry_fee: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Prize Pool (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={tourneyForm.prize_pool}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, prize_pool: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Per Kill (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={tourneyForm.per_kill_reward}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, per_kill_reward: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Max Slots</label>
                  <input
                    type="number"
                    min="2"
                    max="100"
                    required
                    value={tourneyForm.max_slots}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, max_slots: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Match Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={tourneyForm.match_time}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, match_time: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="vip_only"
                  checked={tourneyForm.is_vip_only}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, is_vip_only: e.target.checked })}
                  className="rounded border-white/20 bg-[#0B0E14] text-[#FF4D00]"
                />
                <label htmlFor="vip_only" className="text-xs text-slate-300 font-bold">VIP Only Tournament (Requires Golden Pass)</label>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-1/3 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="w-2/3 py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Publish Tournament Live'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- MODAL 2: Declare Results & Distribute Winnings Modal --- */}
      {showDeclareModal && selectedTourneyForResults && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-2xl w-full space-y-4 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <h3 className="font-black text-white text-base uppercase flex items-center gap-2">
                  <Award className="text-[#FFB800]" size={18} /> Declare Results: {selectedTourneyForResults.title}
                </h3>
                <span className="text-[11px] text-slate-400">
                  Per Kill: ₹{selectedTourneyForResults.per_kill_reward} | Total Prize: ₹{selectedTourneyForResults.prize_pool}
                </span>
              </div>
              <button type="button" onClick={() => setShowDeclareModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {registrations.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No players have registered for this tournament yet.
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-300">
                  Enter final Kills and Placement Rank for each player. Winnings are automatically calculated and will be directly credited to each player's <strong className="text-[#00E676]">Winning Cash</strong>.
                </p>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {registrations.map((reg) => {
                    const currentData = resultsData[reg.id] || { kills: 0, rank: 1, winnings: 0 };
                    return (
                      <div key={reg.id} className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {reg.profiles?.in_game_name || 'Player'}
                            {reg.slot_number && <span className="text-[10px] text-slate-400 font-mono">Slot #{reg.slot_number}</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">UID: {reg.profiles?.free_fire_uid || 'N/A'}</div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Rank</span>
                            <input
                              type="number"
                              min="1"
                              value={currentData.rank}
                              onChange={(e) => {
                                const newRank = Number(e.target.value);
                                const perKill = Number(selectedTourneyForResults.per_kill_reward) || 0;
                                let rankBonus = 0;
                                if (newRank === 1) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.40;
                                else if (newRank === 2) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.20;
                                else if (newRank === 3) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.10;
                                const total = currentData.kills * perKill + rankBonus;
                                setResultsData({
                                  ...resultsData,
                                  [reg.id]: { ...currentData, rank: newRank, winnings: Math.round(total) },
                                });
                              }}
                              className="w-14 bg-[#151A23] border border-white/10 rounded-lg px-2 py-1 text-center text-xs text-white"
                            />
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Kills</span>
                            <input
                              type="number"
                              min="0"
                              value={currentData.kills}
                              onChange={(e) => {
                                const newKills = Number(e.target.value);
                                const perKill = Number(selectedTourneyForResults.per_kill_reward) || 0;
                                let rankBonus = 0;
                                if (currentData.rank === 1) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.40;
                                else if (currentData.rank === 2) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.20;
                                else if (currentData.rank === 3) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.10;
                                const total = newKills * perKill + rankBonus;
                                setResultsData({
                                  ...resultsData,
                                  [reg.id]: { ...currentData, kills: newKills, winnings: Math.round(total) },
                                });
                              }}
                              className="w-14 bg-[#151A23] border border-white/10 rounded-lg px-2 py-1 text-center text-xs text-white"
                            />
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Winning Cash (₹)</span>
                            <input
                              type="number"
                              min="0"
                              value={currentData.winnings}
                              onChange={(e) => {
                                setResultsData({
                                  ...resultsData,
                                  [reg.id]: { ...currentData, winnings: Number(e.target.value) },
                                });
                              }}
                              className="w-20 bg-[#151A23] border border-[#00E676]/40 rounded-lg px-2 py-1 text-center text-xs font-bold text-[#00E676]"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowDeclareModal(false)}
                    className="w-1/3 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={declaring}
                    onClick={handleConfirmDeclareResults}
                    className="w-2/3 py-2.5 bg-[#00E676] hover:bg-[#00c868] text-black rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#00E676]/25 disabled:opacity-50"
                  >
                    <Award size={16} /> {declaring ? 'Crediting Wallets...' : 'Confirm & Distribute Winnings'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL 3: Update Room Credentials Modal --- */}
      {selectedTourney && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-white text-sm uppercase">Update Room: {selectedTourney.title}</h3>
              <button onClick={() => setSelectedTourney(null)} className="text-slate-400 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Custom Room ID</label>
                <input
                  type="text"
                  placeholder="e.g. 7483921"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Room Password</label>
                <input
                  type="text"
                  placeholder="e.g. 1234"
                  value={roomPassword}
                  onChange={(e) => setRoomPassword(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">YouTube Live Embed URL (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. https://www.youtube.com/embed/..."
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>
              <button
                onClick={updateRoomCreds}
                className="w-full py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl transition-all"
              >
                Broadcast Credentials Live
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
FILE_EOF

echo "✅ Project generation complete!"
echo ""
echo "To run the app:"
echo "  cd fire-arena"
echo "  npm install"
echo "  npm run dev"
echo ""
echo "Make sure to set your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local!"
