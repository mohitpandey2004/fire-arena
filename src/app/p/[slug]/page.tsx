"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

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

  return (
    <div className="max-w-md mx-auto space-y-4">
      <Link href="/profile" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400">
        <ArrowLeft size={14} /> Wapas
      </Link>
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading...</div>
      ) : !page ? (
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 text-center text-sm text-slate-400">Ye page nahi mila.</div>
      ) : (
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 space-y-1">
          <h1 className="text-xl font-black text-white uppercase mb-2">{page.title}</h1>
          {renderContent(page.content)}
        </div>
      )}
    </div>
  );
}

