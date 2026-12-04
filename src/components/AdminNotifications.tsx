"use client";
import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

export function AdminNotifications() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('/');
  const [audience, setAudience] = useState<'all' | 'vip'>('all');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState('');

  const send = async () => {
    setResult('');
    if (!title.trim()) { setResult('Please enter a title.'); return; }
    if (!confirm(`Send this to ${audience === 'vip' ? 'all VIP players' : 'ALL players'}? It cannot be undone.`)) return;
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-push', {
        body: { mode: 'broadcast', title: title.trim(), body: body.trim(), url: link.trim() || '/', audience },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const d: any = data;
      setResult(`✅ Sent to ${d.users} players. Phone push delivered: ${d.pushed}${d.failed ? ` (failed: ${d.failed})` : ''}.`);
      setTitle(''); setBody('');
    } catch (e: any) {
      setResult(`❌ ${e?.message || 'Failed to send'}`);
    } finally {
      setSending(false);
    }
  };

  const presets = [
    { t: '🛠️ Maintenance', b: 'Fire Arena is under maintenance for a short time. We will be back soon.' },
    { t: '✅ We are back', b: 'Maintenance is complete. You can play again now!' },
    { t: '🏆 New tournament', b: 'A new tournament is live. Join now before slots fill up!' },
  ];

  return (
    <div className="max-w-xl space-y-4">
      <div>
        <h2 className="text-lg font-black text-white">🔔 Send Notification</h2>
        <p className="text-[11px] text-slate-400">Goes to every player&apos;s bell, and to the phone of everyone who allowed notifications.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button key={p.t} onClick={() => { setTitle(p.t); setBody(p.b); }} className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-[11px] font-bold">
            {p.t}
          </button>
        ))}
      </div>

      <div className="space-y-3 bg-[#151A23] border border-white/10 rounded-2xl p-4">
        <div>
          <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm text-white" placeholder="e.g. Website maintenance" />
        </div>
        <div>
          <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Message</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={300} rows={3} className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm text-white" placeholder="Write the message players will see" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Send to</label>
            <select value={audience} onChange={(e) => setAudience(e.target.value as any)} className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm text-white">
              <option value="all">All players</option>
              <option value="vip">VIP players only</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Opens page</label>
            <input value={link} onChange={(e) => setLink(e.target.value)} className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm text-white" placeholder="/" />
          </div>
        </div>
        <button onClick={send} disabled={sending} className="w-full py-3 rounded-xl bg-[#FF4D00] text-black font-black text-xs uppercase tracking-wider">
          {sending ? 'Sending...' : 'Send to everyone'}
        </button>
        {result && <div className="text-xs text-[#FFB800]">{result}</div>}
      </div>
    </div>
  );
}

