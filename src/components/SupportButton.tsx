"use client";
import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, Users, Headphones, X } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const DEFAULT_GROUP = 'https://chat.whatsapp.com/G4Y7s196JgI19Y2b9h15jX';
let cache: { phone: string | null; group: string | null } | null = null;

export function SupportButton() {
  const pathname = usePathname();
  const [info, setInfo] = useState(cache);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (cache) return;
    (async () => {
      const [{ data: s }, { data: p }] = await Promise.all([
        supabase.from('site_settings').select('value').eq('key', 'contact_phone').maybeSingle(),
        supabase.from('platform_settings').select('whatsapp_group_url').eq('id', 'global').maybeSingle(),
      ]);
      const digits = String(s?.value || '').replace(/\D/g, '');
      const phone = digits ? (digits.length === 10 ? `91${digits}` : digits) : null;
      const g = String(p?.whatsapp_group_url || '');
      const group = g.startsWith('https://chat.whatsapp.com/') && g.length > 35 ? g : DEFAULT_GROUP;
      cache = { phone, group };
      setInfo(cache);
    })();
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  if (!info) return null;
  if (pathname?.startsWith('/admin') || pathname?.startsWith('/auth') || pathname?.startsWith('/voice')) return null;

  const supportUrl = info.phone
    ? `https://wa.me/${info.phone}?text=${encodeURIComponent('Hi Fire Arena Support, I need help with: ')}`
    : null;

  return (
    <div className="fixed right-3 bottom-24 lg:bottom-6 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-2 shadow-2xl shadow-black/50 w-56 space-y-1">
          <a
            href={info.group || DEFAULT_GROUP}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 text-white text-sm font-bold"
          >
            <span className="w-8 h-8 rounded-lg bg-[#25D366]/15 text-[#25D366] flex items-center justify-center"><Users size={16} /></span>
            Join WhatsApp Group
          </a>
          {supportUrl && (
            <a
              href={supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 text-white text-sm font-bold"
            >
              <span className="w-8 h-8 rounded-lg bg-[#25D366]/15 text-[#25D366] flex items-center justify-center"><Headphones size={16} /></span>
              Chat with Support
            </a>
          )}
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="WhatsApp help"
        className="w-12 h-12 rounded-full bg-[#25D366] text-black flex items-center justify-center shadow-lg shadow-black/40"
      >
        {open ? <X size={22} /> : <MessageCircle size={24} />}
      </button>
    </div>
  );
}
