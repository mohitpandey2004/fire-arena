"use client";
import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

let cachedPhone: string | null = null;

export function SupportButton() {
  const pathname = usePathname();
  const [phone, setPhone] = useState<string | null>(cachedPhone);

  useEffect(() => {
    if (cachedPhone) return;
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'contact_phone')
      .maybeSingle()
      .then(({ data }) => {
        const digits = String(data?.value || '').replace(/\D/g, '');
        if (digits) {
          cachedPhone = digits.length === 10 ? `91${digits}` : digits;
          setPhone(cachedPhone);
        }
      });
  }, []);

  if (!phone) return null;
  if (pathname?.startsWith('/admin') || pathname?.startsWith('/auth') || pathname?.startsWith('/voice')) return null;

  const text = encodeURIComponent('Hi Fire Arena Support, I need help with: ');
  return (
    <a
      href={`https://wa.me/${phone}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with support on WhatsApp"
      className="fixed right-3 bottom-24 lg:bottom-6 z-40 w-11 h-11 rounded-full bg-[#25D366] text-black flex items-center justify-center shadow-lg shadow-black/40"
    >
      <MessageCircle size={22} />
    </a>
  );
}

