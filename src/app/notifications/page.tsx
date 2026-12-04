
"use client";
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { enablePush, disablePush, isSubscribed, pushPermission, pushSupported, isIos, isStandalone } from '@/lib/push';

function ago(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [subbed, setSubbed] = useState(false);
  const [perm, setPerm] = useState('default');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { router.push('/auth'); return; }
    const { data } = await supabase
      .from('notifications')
      .select('id,title,body,url,kind,is_read,created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    setItems(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    setPerm(pushPermission());
    isSubscribed().then(setSubbed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = async (n: any) => {
    if (!n.is_read) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', n.id);
      window.dispatchEvent(new Event('fa-notif-change'));
    }
    router.push(n.url || '/');
  };

  const markAll = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', session.user.id).eq('is_read', false);
    setItems((p) => p.map((x) => ({ ...x, is_read: true })));
    window.dispatchEvent(new Event('fa-notif-change'));
  };

  const turnOn = async () => {
    setBusy(true);
    const r = await enablePush();
    setBusy(false);
    setMsg(r.message);
    setPerm(pushPermission());
    setSubbed(await isSubscribed());
  };
  const turnOff = async () => {
    setBusy(true);
    await disablePush();
    setBusy(false);
    setSubbed(false);
    setMsg('Phone notifications are OFF.');
  };

  const unread = items.filter((i) => !i.is_read).length;
  const needsHome = isIos() && !isStandalone();

  return (
    <div className="max-w-md mx-auto space-y-4 pb-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black text-white">🔔 Notifications</h1>
        {unread > 0 && (
          <button onClick={markAll} className="text-[11px] font-black uppercase text-[#FF4D00]">Mark all read</button>
        )}
      </div>

      <div className="rounded-2xl bg-[#151A23] border border-white/10 p-4 space-y-2">
        <div className="text-xs font-black text-white uppercase tracking-wider">Phone notifications</div>
        {needsHome ? (
          <div className="text-[11px] text-slate-400">On iPhone: tap Share, then &quot;Add to Home Screen&quot;, and open Fire Arena from there. Then come back here to turn notifications on.</div>
        ) : !pushSupported() ? (
          <div className="text-[11px] text-slate-400">This browser does not support phone notifications.</div>
        ) : perm === 'denied' ? (
          <div className="text-[11px] text-slate-400">Notifications are blocked. Allow them in your browser/site settings, then come back.</div>
        ) : subbed ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#00E676] font-bold">✅ ON for this device</span>
            <button onClick={turnOff} disabled={busy} className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-[11px] font-bold">Turn off</button>
          </div>
        ) : (
          <button onClick={turnOn} disabled={busy} className="w-full py-2.5 rounded-xl bg-[#FF4D00] text-black text-xs font-black uppercase">
            {busy ? 'Please wait...' : 'Turn on notifications'}
          </button>
        )}
        {msg && <div className="text-[11px] text-[#FFB800]">{msg}</div>}
      </div>

      {loading ? (
        <div className="text-center text-slate-400 py-8 text-sm">Loading...</div>
      ) : items.length === 0 ? (
        <div className="text-center text-slate-500 py-10 text-sm">No notifications yet.</div>
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <button
              key={n.id}
              onClick={() => open(n)}
              className={`w-full text-left rounded-2xl p-3.5 border ${n.is_read ? 'bg-[#151A23] border-white/5' : 'bg-[#FF4D00]/10 border-[#FF4D00]/40'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm font-black text-white">{n.kind === 'room' ? '🎮 ' : '📢 '}{n.title}</div>
                <span className="text-[10px] text-slate-500 shrink-0">{ago(n.created_at)}</span>
              </div>
              {n.body && <div className="text-xs text-slate-300 mt-1">{n.body}</div>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
