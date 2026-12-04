"use client";
import React, { useCallback, useEffect, useState } from 'react';
import { Save, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const SETTING_FIELDS: { key: string; label: string; placeholder: string }[] = [
  { key: 'brand_name', label: 'App ka naam', placeholder: 'Fire Arena' },
  { key: 'about_text', label: 'Footer me chhota intro', placeholder: 'Hamare baare me 1-2 line' },
  { key: 'contact_phone', label: 'Phone number', placeholder: '+91 98XXXXXXXX' },
  { key: 'contact_email', label: 'Email', placeholder: 'info@example.com' },
  { key: 'contact_country', label: 'Desh / Location', placeholder: 'India' },
  { key: 'whatsapp_url', label: 'WhatsApp link', placeholder: 'https://wa.me/91XXXXXXXXXX' },
  { key: 'discord_url', label: 'Discord link', placeholder: 'https://discord.gg/...' },
  { key: 'youtube_url', label: 'YouTube link', placeholder: 'https://youtube.com/@...' },
  { key: 'instagram_url', label: 'Instagram link', placeholder: 'https://instagram.com/...' },
  { key: 'footer_text', label: 'Copyright ke baad ka text', placeholder: 'All Rights Reserved.' },
];

const slugify = (t: string) => t.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export default function AdminContentManager() {
  const [pages, setPages] = useState<any[]>([]);
  const [cfg, setCfg] = useState<{ [k: string]: string }>({});
  const [sel, setSel] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [p, s] = await Promise.all([
      supabase.from('site_pages').select('*').order('sort_order', { ascending: true }),
      supabase.from('site_settings').select('key,value'),
    ]);
    setPages(p.data || []);
    const m: { [k: string]: string } = {};
    (s.data || []).forEach((r: any) => { m[r.key] = r.value; });
    setCfg(m);
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 3000);
  };

  const savePage = async () => {
    if (!sel) return;
    const title = String(sel.title || '').trim();
    if (!title) return flash('Title likho.');
    setBusy(true);
    const row: any = {
      title,
      content: sel.content || '',
      sort_order: Number(sel.sort_order) || 100,
      is_active: !!sel.is_active,
      updated_at: new Date().toISOString(),
    };
    let error;
    if (sel.id) {
      ({ error } = await supabase.from('site_pages').update(row).eq('id', sel.id));
    } else {
      const slug = slugify(title) || `page-${Date.now()}`;
      ({ error } = await supabase.from('site_pages').insert({ ...row, slug }));
    }
    setBusy(false);
    if (error) return flash(error.message.includes('duplicate') ? 'Is naam ka page pehle se hai.' : error.message);
    flash('Page save ho gaya.');
    setSel(null);
    load();
  };

  const deletePage = async () => {
    if (!sel?.id || !confirm(`"${sel.title}" page delete karna hai?`)) return;
    setBusy(true);
    const { error } = await supabase.from('site_pages').delete().eq('id', sel.id);
    setBusy(false);
    if (error) return flash(error.message);
    setSel(null);
    load();
  };

  const toggleActive = async (pg: any) => {
    await supabase.from('site_pages').update({ is_active: !pg.is_active }).eq('id', pg.id);
    load();
  };

  const saveSettings = async () => {
    setBusy(true);
    const rows = SETTING_FIELDS.map((f) => ({ key: f.key, value: (cfg[f.key] || '').trim(), updated_at: new Date().toISOString() }));
    const { error } = await supabase.from('site_settings').upsert(rows);
    setBusy(false);
    flash(error ? error.message : 'Footer / contact save ho gaya.');
  };

  const input = 'w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]';

  return (
    <div className="space-y-6">
      {msg && <div className="rounded-xl p-3 text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">{msg}</div>}

      <div className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-white uppercase">📄 Profile ke pages (Terms, Privacy, FAQ...)</h3>
          <button
            onClick={() => setSel({ title: '', content: '', sort_order: (pages.length + 1) * 10, is_active: true })}
            className="px-3 py-2 rounded-xl bg-[#FF4D00] text-black text-xs font-black uppercase flex items-center gap-1"
          >
            <Plus size={14} /> Naya page
          </button>
        </div>
        <p className="text-[11px] text-slate-400">Yaha jo pages hain wahi player ke Profile page me "More" list me dikhte hain. Edit karo, chhupao ya naya page jodo.</p>

        <div className="space-y-2">
          {pages.map((pg) => (
            <div key={pg.id} className="flex items-center gap-2 bg-[#0B0E14] border border-white/5 rounded-xl p-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-white truncate">{pg.title}</div>
                <div className="text-[10px] text-slate-500 font-mono">/p/{pg.slug} • order {pg.sort_order}</div>
              </div>
              <button onClick={() => toggleActive(pg)} className={`w-8 h-8 rounded-lg flex items-center justify-center ${pg.is_active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/5 text-slate-500'}`} aria-label="Show/hide">
                {pg.is_active ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button onClick={() => setSel({ ...pg })} className="px-3 py-1.5 rounded-lg bg-white/5 text-xs font-bold text-white">Edit</button>
            </div>
          ))}
        </div>
      </div>

      {sel && (
        <div className="fixed inset-0 z-[100] bg-black/80 overflow-y-auto p-3 flex items-start justify-center" onClick={() => setSel(null)}>
        <div onClick={(e) => e.stopPropagation()} className="bg-[#151A23] border border-[#FF4D00]/30 rounded-2xl p-5 space-y-3 w-full max-w-lg my-4">
          <h3 className="text-sm font-black text-white uppercase">{sel.id ? 'Page edit karo' : 'Naya page'}</h3>
          <input className={input} value={sel.title} onChange={(e) => setSel({ ...sel, title: e.target.value })} placeholder="Page ka naam (jaise Terms & Conditions)" />
          <textarea
            className={`${input} min-h-[260px] font-mono`}
            value={sel.content}
            onChange={(e) => setSel({ ...sel, content: e.target.value })}
            placeholder={'# Heading likho\nneeche uski detail likho\n- bullet point'}
          />
          <p className="text-[10px] text-slate-500">Tip: line ke shuru me "# " lagao to heading banegi, "- " lagao to bullet.</p>
          <div className="flex items-center gap-3">
            <label className="text-[11px] text-slate-400 flex items-center gap-2">
              Order
              <input type="number" className="w-20 bg-[#0B0E14] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white" value={sel.sort_order} onChange={(e) => setSel({ ...sel, sort_order: e.target.value })} />
            </label>
            <label className="text-[11px] text-slate-400 flex items-center gap-2">
              <input type="checkbox" checked={!!sel.is_active} onChange={(e) => setSel({ ...sel, is_active: e.target.checked })} /> Players ko dikhao
            </label>
          </div>
          <div className="flex gap-2">
            <button disabled={busy} onClick={savePage} className="flex-1 py-3 rounded-xl bg-[#FF4D00] text-black text-xs font-black uppercase flex items-center justify-center gap-1.5 disabled:opacity-50">
              <Save size={14} /> Save
            </button>
            <button onClick={() => setSel(null)} className="px-4 py-3 rounded-xl bg-white/5 text-xs font-bold text-slate-300">Cancel</button>
            {sel.id && (
              <button disabled={busy} onClick={deletePage} className="px-4 py-3 rounded-xl bg-red-500/15 text-red-400 text-xs font-bold flex items-center gap-1">
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
        </div>
      )}

      <div className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-3">
        <h3 className="text-base font-black text-white uppercase">🔗 Footer, Contact aur Social links</h3>
        <p className="text-[11px] text-slate-400">Khali chhodoge to wo item player ko dikhega hi nahi.</p>
        {SETTING_FIELDS.map((f) => (
          <div key={f.key}>
            <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">{f.label}</label>
            <input className={input} value={cfg[f.key] || ''} onChange={(e) => setCfg({ ...cfg, [f.key]: e.target.value })} placeholder={f.placeholder} />
          </div>
        ))}
        <button disabled={busy} onClick={saveSettings} className="w-full py-3 rounded-xl bg-[#FF4D00] text-black text-xs font-black uppercase flex items-center justify-center gap-1.5 disabled:opacity-50">
          <Save size={14} /> Save karo
        </button>
      </div>
    </div>
  );
}
