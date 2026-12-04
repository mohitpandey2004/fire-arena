"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const DEFAULT_GROUP = 'https://chat.whatsapp.com/G4Y7s196JgI19Y2b9h15jX';

function renderContent(text: string) {
  const lines = String(text || '').split('\n');
  return lines.map((raw, i) => {
    const line = raw.trimEnd();
    if (!line.trim()) return <div key={i} className="h-2" />;
    if (line.startsWith('# ')) return <h2 key={i} className="text-base font-black text-white mt-3">{line.slice(2)}</h2>;
    if (line.startsWith('- ')) return <li key={i} className="ml-5 list-disc text-sm text-slate-300">{line.slice(2)}</li>;
    return <p key={i} className="text-sm text-slate-300 leading-relaxed">{line}</p>;
  });
}

export default function InfoPage() {
  const params = useParams();
  const slug = String((params as any)?.slug || '');
  const [page, setPage] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [wa, setWa] = useState(DEFAULT_GROUP);

  useEffect(() => {
    supabase
      .from('site_pages')
      .select('title,content,updated_at')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle()
      .then(({ data }) => {
        setPage(data);
        setLoading(false);
      });
  }, [slug]);

  useEffect(() => {
    if (slug !== 'help-support') return;
    Promise.all([
      supabase.from('site_settings').select('value').eq('key', 'whatsapp_url').maybeSingle(),
      supabase.from('platform_settings').select('whatsapp_group_url').limit(1).maybeSingle(),
    ]).then(([a, b]) => {
      const url = (a.data as any)?.value || (b.data as any)?.whatsapp_group_url || DEFAULT_GROUP;
      setWa(url);
    });
  }, [slug]);

  return (
    <div className="max-w-md mx-auto space-y-4">
      <Link href="/profile" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400">
        <ArrowLeft size={14} /> Back
      </Link>
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading...</div>
      ) : !page ? (
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 text-center text-sm text-slate-400">This page was not found.</div>
      ) : (
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 space-y-1">
          <h1 className="text-xl font-black text-white uppercase mb-2">{page.title}</h1>
          {renderContent(page.content)}
        </div>
      )}
      {!loading && page && slug === 'help-support' && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 bg-[#25D366] text-black rounded-3xl p-4 font-black"
        >
          <span className="w-12 h-12 rounded-full bg-black/15 flex items-center justify-center">
            <MessageCircle size={26} />
          </span>
          <span className="flex-1">
            <span className="block text-sm uppercase">Join our WhatsApp group</span>
            <span className="block text-[11px] font-bold opacity-80">Tap here, join the group and get your problem solved</span>
          </span>
        </a>
      )}
    </div>
  );
}
