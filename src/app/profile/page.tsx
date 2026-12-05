"use client";
import { Coin } from '@/components/Coin';
import { ThemePicker } from '@/components/ThemePicker';
import { ReferralCard } from '@/components/ReferralCard';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import {
  Pencil, Wallet, Gamepad2, Trophy, Crosshair, ChevronRight, LogOut, Headphones, Share2, Check, X,
  HelpCircle, FileText, Shield, RotateCcw, Info, MessageCircle, Youtube, Instagram, Phone, Mail, MapPin,
  Swords, Sparkles, LifeBuoy, Hash,
} from 'lucide-react';

const AVATAR_OPTIONS = [
  'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
];

const PAGE_ICONS: { [slug: string]: any } = {
  'help-support': LifeBuoy,
  faqs: HelpCircle,
  terms: FileText,
  privacy: Shield,
  refund: RotateCcw,
  about: Info,
};

function MenuRow({ href, onClick, icon: Icon, label }: { href?: string; onClick?: () => void; icon: any; label: string }) {
  const inner = (
    <>
      <span className="w-10 h-10 rounded-xl bg-[#0B0E14] border border-white/5 flex items-center justify-center text-[#FF4D00] shrink-0">
        <Icon size={18} />
      </span>
      <span className="flex-1 text-sm font-bold text-white text-left">{label}</span>
      <ChevronRight size={18} className="text-slate-500" />
    </>
  );
  const cls = 'w-full flex items-center gap-3 px-4 py-3.5 hover:bg-white/5 transition-colors';
  return href ? (
    <Link href={href} className={cls}>{inner}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>{inner}</button>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [pages, setPages] = useState<any[]>([]);
  const [cfg, setCfg] = useState<{ [k: string]: string }>({});
  const [groupUrl, setGroupUrl] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ign, setIgn] = useState('');
  const [ffUid, setFfUid] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    async function loadProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/auth');
        return;
      }
      setUserEmail(session.user?.email || '');

      const [profRes, wallRes, pagesRes, cfgRes, platRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle(),
        supabase.from('wallets').select('*').eq('user_id', session.user.id).maybeSingle(),
        supabase.from('site_pages').select('slug,title,sort_order').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase.from('site_settings').select('key,value'),
        supabase.from('platform_settings').select('whatsapp_group_url').limit(1).maybeSingle(),
      ]);

      let prof = profRes.data;
      if (!prof) {
        // old account without a profile row: create it so the player can fill details
        await supabase.rpc('ensure_my_profile');
        const again = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
        prof = again.data;
      }
      if (prof) setProfile(prof);
      if (wallRes.data) setWallet(wallRes.data);
      setPages(pagesRes.data || []);
      const map: { [k: string]: string } = {};
      (cfgRes.data || []).forEach((r: any) => { map[r.key] = r.value; });
      setCfg(map);
      setGroupUrl((platRes as any)?.data?.whatsapp_group_url || '');
      setLoading(false);
    }
    loadProfile();
  }, [router]);

  const openEdit = () => {
    setIgn(profile?.in_game_name || '');
    setFfUid(profile?.free_fire_uid || '');
    setUpiId(profile?.upi_id || '');
    setBio(profile?.bio || '');
    setAvatarUrl(profile?.avatar_url || AVATAR_OPTIONS[0]);
    setFormError('');
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    setFormError('');
    const name = ign.trim();
    const uid = ffUid.trim();
    const upi = upiId.trim();
    const about = bio.trim().slice(0, 120);
    if (!name) return setFormError('Please enter your in-game name.');
    if (!/^\d{6,15}$/.test(uid)) return setFormError('Free Fire UID must be numbers only (6 to 15 digits).');
    if (upi && !/^[\w.\-]{2,}@[\w.\-]{2,}$/.test(upi)) return setFormError('Enter a valid UPI ID (e.g. name@ybl).');
    if (!profile?.id) return setFormError('Profile could not be loaded. Please refresh the page.');
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ in_game_name: name, free_fire_uid: uid, upi_id: upi || null, avatar_url: avatarUrl, bio: about || null })
        .eq('id', profile.id);
      if (error) throw error;
      setProfile((prev: any) => ({ ...prev, in_game_name: name, free_fire_uid: uid, upi_id: upi || null, avatar_url: avatarUrl, bio: about || null }));
      setEditOpen(false);
    } catch (err: any) {
      const m = String(err?.message || 'Could not save. Please try again.');
      setFormError(m.includes('profiles_upi_unique') ? 'This UPI ID is already linked to another account.' : m.includes('blacklist') || m.includes('banned') ? 'This UID is not allowed.' : m.includes('duplicate') || m.includes('unique') ? 'This UID is already used by another account.' : m);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth');
  };

  const copyReferral = async () => {
    if (!profile?.referral_code) return;
    const msg = `Join ${cfg.brand_name || 'Fire Arena'} with my code ${profile.referral_code} and get 10 free Coins on signup! ${window.location.origin}/auth?ref=${profile.referral_code}`;
    try {
      if (navigator.share) {
        await navigator.share({ text: msg });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Player Profile...</div>;

  const brand = cfg.brand_name || 'Fire Arena';
  const socials = [
    { url: cfg.whatsapp_url || groupUrl || 'https://chat.whatsapp.com/G4Y7s196JgI19Y2b9h15jX', icon: MessageCircle, label: 'WhatsApp' },
    { url: cfg.discord_url, icon: Hash, label: 'Discord' },
    { url: cfg.youtube_url, icon: Youtube, label: 'YouTube' },
    { url: cfg.instagram_url, icon: Instagram, label: 'Instagram' },
  ].filter((s) => s.url);
  const hasContact = cfg.contact_phone || cfg.contact_email || cfg.contact_country;
  const playerTag = profile?.free_fire_uid || profile?.referral_code || '';
  const vipEnd = profile?.vip_expires_at ? new Date(profile.vip_expires_at).getTime() : 0;
  const vipOn = !!profile?.is_vip && vipEnd > Date.now();
  const isPro = vipOn && profile?.vip_tier === 'pro';
  const vipDays = vipOn ? Math.max(1, Math.ceil((vipEnd - Date.now()) / 86400000)) : 0;
  const ring = isPro
    ? 'border-fuchsia-400 shadow-fuchsia-500/50'
    : vipOn ? 'border-[#FFB800] shadow-[#FFB800]/50' : 'border-[#FF4D00]/70 shadow-[#FF4D00]/20';

  return (
    <div className="max-w-md mx-auto space-y-6 pb-4">
      {/* Header */}
      <div className="text-center pt-2">
        <button onClick={openEdit} className="relative inline-block" aria-label="Edit profile">
          <img
            src={profile?.avatar_url || AVATAR_OPTIONS[0]}
            alt="Avatar"
            className={`w-32 h-32 rounded-full object-cover border-4 shadow-2xl ${ring}`}
          />
          <span className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-[#FF4D00] text-black flex items-center justify-center border-2 border-[#0B0E14]">
            <Pencil size={15} />
          </span>
        </button>
        <h1 className={`mt-4 text-2xl font-black break-all ${isPro ? 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-purple-400 bg-clip-text text-transparent' : vipOn ? 'bg-gradient-to-r from-[#FFE08A] to-[#FFB800] bg-clip-text text-transparent' : 'text-white'}`}>{vipOn ? '👑 ' : ''}{profile?.in_game_name || 'Player'}</h1>
        {vipOn && (
          <div className="mt-2">
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase px-3 py-1 rounded-full border ${isPro ? 'text-fuchsia-200 bg-gradient-to-r from-purple-600/30 to-cyan-500/20 border-fuchsia-400/50 shadow-lg shadow-fuchsia-500/20' : 'text-[#FFE08A] bg-gradient-to-r from-[#FFB800]/25 to-[#FF8A00]/15 border-[#FFB800]/50 shadow-lg shadow-[#FFB800]/20'}`}>
              👑 {isPro ? 'VIP Pro Elite' : 'VIP Gold'} • {vipDays}d left
            </span>
          </div>
        )}
        {playerTag && (
          <div className="mt-2">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#151A23] border border-[#FF4D00]/30 text-[#FF4D00] font-mono font-black text-sm">
              <Hash size={14} /> {playerTag}
            </span>
          </div>
        )}
        <p className="mt-3 text-sm text-slate-400 px-4">{profile?.bio || 'Hey there! I\'m a passionate gamer.'}</p>
        {profile?.upi_id && <p className="mt-1 text-[11px] text-slate-500 font-mono">UPI: {profile.upi_id}</p>}
        <p className="text-[11px] text-slate-600 font-mono">{userEmail}</p>
      </div>

      {vipOn && <ThemePicker profile={profile} onChanged={() => window.dispatchEvent(new Event('fa-theme-change'))} />}

      {/* Edit / Wallet */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={openEdit}
          className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#151A23] border border-[#FF4D00]/40 text-[#FF4D00] font-black text-sm"
        >
          <Pencil size={16} /> {profile?.in_game_name && profile?.free_fire_uid ? 'Edit Profile' : 'Create Profile'}
        </button>
        <Link
          href="/wallet"
          className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#151A23] border border-[#FFB800]/40 text-[#FFB800] font-black text-sm"
        >
          <Wallet size={16} /> Wallet
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Games', value: profile?.matches_played || 0, icon: Gamepad2, color: 'text-[#FF4D00]' },
          { label: 'Wins', value: profile?.total_wins || 0, icon: Trophy, color: 'text-[#FFB800]' },
          { label: 'Kills', value: profile?.total_kills || 0, icon: Crosshair, color: 'text-red-400' },
        ].map((st) => (
          <Link href="/my-matches" key={st.label} className="block bg-[#151A23] border border-white/5 rounded-3xl py-5 text-center active:scale-95 transition-transform">
            <span className={`w-10 h-10 rounded-xl bg-[#0B0E14] mx-auto flex items-center justify-center ${st.color}`}>
              <st.icon size={18} />
            </span>
            <div className="text-3xl font-black text-white mt-2">{st.value}</div>
            <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">{st.label}</div>
          </Link>
        ))}
      </div>
      <div className="bg-[#151A23] border border-white/5 rounded-2xl px-4 py-3 flex items-center justify-between">
        <span className="text-[11px] font-black uppercase whitespace-nowrap text-slate-400">Winning Coins</span>
        <span className="text-lg font-black whitespace-nowrap text-[#FFB800]"><Coin />{wallet?.winning_balance || 0}</span>
      </div>

      <ReferralCard />

      {/* More (managed by admin) */}
      <div>
        <h2 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2 px-1">More</h2>
        <div className="bg-[#151A23] border border-white/5 rounded-3xl overflow-hidden divide-y divide-white/5">
          <MenuRow href="/leaderboard" icon={Trophy} label="Leaderboard" />
          {pages.map((pg) => (
            <MenuRow key={pg.slug} href={`/p/${pg.slug}`} icon={PAGE_ICONS[pg.slug] || FileText} label={pg.title} />
          ))}
          <MenuRow onClick={copyReferral} icon={copiedRef ? Check : Share2} label={copiedRef ? 'Referral Link Copied!' : 'Share & Earn 5 Coins'} />
        </div>
      </div>

      <button
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 font-black text-sm"
      >
        <LogOut size={16} /> Logout
      </button>

      {/* Footer (managed by admin) */}
      <div className="border-t border-white/5 pt-6 space-y-5">
        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF4D00] to-[#FF7700] flex items-center justify-center text-black font-black">F</span>
          <span className="text-lg font-black italic text-white uppercase">{brand}</span>
        </div>
        {cfg.about_text && <p className="text-sm text-slate-400 leading-relaxed">{cfg.about_text}</p>}

        {socials.length > 0 && (
          <div className="flex gap-3">
            {socials.map((s) => (
              <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label}
                className="w-11 h-11 rounded-xl bg-[#151A23] border border-white/10 flex items-center justify-center text-[#FF4D00]">
                <s.icon size={18} />
              </a>
            ))}
          </div>
        )}

        {hasContact && (
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-white mb-2">Get In Touch</h3>
            <div className="space-y-2 text-sm text-slate-300">
              {cfg.contact_phone && <a href={`tel:${cfg.contact_phone}`} className="flex items-center gap-2"><Phone size={15} className="text-[#FF4D00]" /> {cfg.contact_phone}</a>}
              {cfg.contact_email && <a href={`mailto:${cfg.contact_email}`} className="flex items-center gap-2"><Mail size={15} className="text-[#FF4D00]" /> {cfg.contact_email}</a>}
              {cfg.contact_country && <div className="flex items-center gap-2"><MapPin size={15} className="text-[#FF4D00]" /> {cfg.contact_country}</div>}
            </div>
          </div>
        )}

        <div className="pb-2 space-y-1 text-center border-t border-white/5 pt-4">
          <p className="text-[11px] text-slate-500">© {new Date().getFullYear()} {brand}. {cfg.footer_text}</p>
          <p className="text-[11px] text-slate-400 font-bold">Developed by Mohit Pandey</p>
        </div>
      </div>

      {/* Edit modal */}
      {editOpen && (
        <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" onClick={() => setEditOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 space-y-4 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white uppercase flex items-center gap-2">
                <Sparkles size={16} className="text-[#FF4D00]" /> Edit Profile
              </h3>
              <button type="button" onClick={() => setEditOpen(false)} className="w-8 h-8 rounded-full bg-white/5 text-slate-300 flex items-center justify-center" aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-2">Choose Profile Avatar</label>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {AVATAR_OPTIONS.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAvatarUrl(url)}
                    className={`w-11 h-11 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${avatarUrl === url ? 'border-[#FF4D00] scale-105' : 'border-white/10 opacity-60 hover:opacity-100'}`}
                  >
                    <img src={url} alt={`Avatar ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">In-Game Name (IGN) <span className="text-[#FF4D00]">*</span></label>
              <input type="text" value={ign} onChange={(e) => setIgn(e.target.value)} placeholder="e.g. RAISTAR_07"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]" />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Free Fire UID (Digits Only) <span className="text-[#FF4D00]">*</span></label>
              <input type="text" inputMode="numeric" value={ffUid} onChange={(e) => setFfUid(e.target.value)} placeholder="e.g. 1984729104"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]" />
              <span className="text-[10px] text-slate-500 mt-1 block">Used for custom room invite and prize payouts.</span>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Bio (short intro)</label>
              <input type="text" value={bio} onChange={(e) => setBio(e.target.value.slice(0, 120))} placeholder="Hey there! I'm a passionate gamer."
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]" />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Withdrawal UPI ID (PhonePe / GPay / Paytm)</label>
              <input type="text" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="e.g. yourname@ybl or 9876543210@paytm"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]" />
              <span className="text-[10px] text-slate-500 mt-1 block">Admin will send your winning cash directly to this UPI.</span>
            </div>

            {formError && <div className="rounded-xl p-2.5 text-xs bg-red-500/10 border border-red-500/30 text-red-300">{formError}</div>}

            <button
              onClick={handleUpdate}
              disabled={saving}
              className="w-full py-3.5 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'SAVE CHANGES'}
            </button>
            <p className="text-[10px] text-slate-500 text-center">You can edit all of this anytime.</p>
          </div>
        </div>
      )}
    </div>
  );
}
