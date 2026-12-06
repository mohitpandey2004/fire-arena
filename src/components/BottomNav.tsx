"use client";
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Swords, Trophy, Wallet, User, Headphones } from 'lucide-react';

export function BottomNav() {
  const pathname = usePathname();

  if (pathname && pathname.startsWith('/admin')) return null;

  const links = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/challenges', label: 'Scrims', icon: Swords },
    { href: '/voice', label: 'Voice', icon: Headphones },
    { href: '/my-matches', label: 'Matches', icon: Trophy },
    { href: '/wallet', label: 'Wallet', icon: Wallet },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0E14] border-t border-white/10 px-3 py-2 flex items-center justify-around">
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
