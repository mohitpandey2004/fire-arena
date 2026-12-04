
"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { enablePush, pushPermission, isSubscribed, pushSupported } from '@/lib/push';

// Small one-time card asking players to turn on phone notifications.
export function PushPrompt() {
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!pushSupported()) return;
        const dismissed = Number(localStorage.getItem('fa_push_dismissed') || 0);
        if (Date.now() - dismissed < 3 * 86400000) return;
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        if (pushPermission() === 'denied') return;
        if (pushPermission() === 'granted' && (await isSubscribed())) return;
        setTimeout(() => { if (alive) setShow(true); }, 4000);
      } catch {}
    })();
    return () => { alive = false; };
  }, []);

  if (!show) return null;

  const later = () => {
    try { localStorage.setItem('fa_push_dismissed', String(Date.now())); } catch {}
    setShow(false);
  };
  const turnOn = async () => {
    setBusy(true);
    const r = await enablePush();
    setBusy(false);
    if (r.ok) setShow(false);
    else setMsg(r.message);
  };

  return (
    <div className="fixed left-3 right-3 bottom-24 lg:bottom-6 lg:left-auto lg:right-6 lg:w-80 z-50 rounded-2xl bg-[#151A23] border border-[#FF4D00]/40 p-4 shadow-2xl">
      <div className="text-sm font-black text-white">🔔 Turn on notifications</div>
      <div className="text-[11px] text-slate-400 mt-1">Get Room ID alerts and important updates on your phone, even when the app is closed.</div>
      {msg && <div className="text-[11px] text-[#FFB800] mt-2">{msg}</div>}
      <div className="flex gap-2 mt-3">
        <button onClick={turnOn} disabled={busy} className="flex-1 py-2 rounded-xl bg-[#FF4D00] text-black text-xs font-black uppercase">
          {busy ? 'Please wait...' : 'Allow'}
        </button>
        <button onClick={later} className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-bold">Later</button>
      </div>
    </div>
  );
}
