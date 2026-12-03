"use client";
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Mic, MicOff, PhoneOff, Headphones } from 'lucide-react';
import { useVoice } from '@/components/VoiceProvider';

// Small bar shown on every page while you are in a voice room (so you can browse the app and keep talking)
export function VoiceMiniBar() {
  const { status, room, micOn, toggleMic, leaveRoom, endRoom, isHost, members } = useVoice();
  const pathname = usePathname();

  if (status !== 'connected' || !room || pathname === '/voice') return null;

  return (
    <div className="fixed bottom-16 lg:bottom-4 left-3 right-3 lg:left-auto lg:right-6 lg:w-80 z-50 bg-[#151A23] border border-[#00E676]/40 rounded-2xl px-3 py-2 flex items-center gap-2 shadow-xl shadow-black/40">
      <Link href="/voice" className="flex items-center gap-2 flex-1 min-w-0">
        <Headphones size={16} className="text-[#00E676] shrink-0" />
        <div className="min-w-0">
          <div className="text-xs font-black text-white truncate">{room.name}</div>
          <div className="text-[10px] text-slate-400">{members.length} log • tap karke room kholo</div>
        </div>
      </Link>
      <button
        onClick={toggleMic}
        className={`w-9 h-9 rounded-full flex items-center justify-center ${micOn ? 'bg-[#00E676]/20 text-[#00E676]' : 'bg-red-500/20 text-red-400'}`}
        aria-label="Mic"
      >
        {micOn ? <Mic size={16} /> : <MicOff size={16} />}
      </button>
      <button
        onClick={isHost ? endRoom : leaveRoom}
        className="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center"
        aria-label="Leave"
      >
        <PhoneOff size={16} />
      </button>
    </div>
  );
}
