"use client";
import React from 'react';
import { Home, Wallet, Trophy, Users, MoreHorizontal } from 'lucide-react';

export type AdminSection = 'home' | 'money' | 'matches' | 'players' | 'more';

const ITEMS: { id: AdminSection; label: string; Icon: any }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'money', label: 'Money', Icon: Wallet },
  { id: 'matches', label: 'Matches', Icon: Trophy },
  { id: 'players', label: 'Players', Icon: Users },
  { id: 'more', label: 'More', Icon: MoreHorizontal },
];

export function AdminNav({
  section, onChange, badges,
}: {
  section: AdminSection;
  onChange: (s: AdminSection) => void;
  badges: Partial<Record<AdminSection, number>>;
}) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#0B0E14]/95 backdrop-blur border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-xl mx-auto grid grid-cols-5">
        {ITEMS.map(({ id, label, Icon }) => {
          const on = section === id;
          const b = badges[id] || 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => { onChange(id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-black uppercase tracking-wide transition-colors ${on ? 'text-[#FF4D00]' : 'text-slate-500'}`}
            >
              <span className="relative">
                <Icon size={21} />
                {b > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF4D00] text-black text-[9px] font-black flex items-center justify-center">{b}</span>
                )}
              </span>
              {label}
              {on && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#FF4D00]" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
