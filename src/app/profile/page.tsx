"use client";
import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { User, Trophy, Flame, ShieldCheck, Share2, Download, LogOut, Check, Image as ImageIcon, Sparkles, Pencil, X } from 'lucide-react';

const AVATAR_OPTIONS = [
  'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
];

export default function ProfilePage() {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [userEmail, setUserEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ign, setIgn] = useState('');
  const [ffUid, setFfUid] = useState('');
  const [upiId, setUpiId] = useState('');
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

      let { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!prof) {
        // old account without a profile row: create it so the player can fill details
        await supabase.rpc('ensure_my_profile');
        const again = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
        prof = again.data;
      }

      if (prof) {
        setProfile(prof);
        setIgn(prof.in_game_name || '');
        setFfUid(prof.free_fire_uid || '');
        setUpiId(prof.upi_id || '');
        setAvatarUrl(prof.avatar_url || AVATAR_OPTIONS[0]);
      }

      const { data: wall } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (wall) setWallet(wall);

      setLoading(false);
    }
    loadProfile();
  }, [router]);

  const openEdit = () => {
    setIgn(profile?.in_game_name || '');
    setFfUid(profile?.free_fire_uid || '');
    setUpiId(profile?.upi_id || '');
    setAvatarUrl(profile?.avatar_url || AVATAR_OPTIONS[0]);
    setFormError('');
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    setFormError('');
    const name = ign.trim();
    const uid = ffUid.trim();
    const upi = upiId.trim();
    if (!name) return setFormError('In-game name likho.');
    if (!/^\d{6,15}$/.test(uid)) return setFormError('Free Fire UID sirf number (6 se 15 digit) hona chahiye.');
    if (upi && !/^[\w.\-]{2,}@[\w.\-]{2,}$/.test(upi)) return setFormError('UPI ID sahi likho (jaise name@ybl).');
    if (!profile?.id) return setFormError('Profile load nahi hui, page refresh karo.');
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          in_game_name: name,
          free_fire_uid: uid,
          upi_id: upi || null,
          avatar_url: avatarUrl,
        })
        .eq('id', profile.id);

      if (error) throw error;
      setProfile((prev: any) => ({
        ...prev,
        in_game_name: name,
        free_fire_uid: uid,
        upi_id: upi || null,
        avatar_url: avatarUrl,
      }));
      setEditOpen(false);
    } catch (err: any) {
      const m = String(err?.message || 'Save nahi hua');
      setFormError(m.includes('blacklist') || m.includes('banned') ? 'Ye UID allowed nahi hai.' : m.includes('duplicate') || m.includes('unique') ? 'Ye UID pehle se kisi aur account me hai.' : m);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth');
  };

  const copyReferral = () => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(`Join Fire Arena Esports using my code: ${profile.referral_code} to get free ₹10 bonus cash! https://fire-arena-alpha.vercel.app/auth`);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Player Profile...</div>;

  const winRate = profile?.matches_played > 0
    ? Math.round(((profile?.total_wins || 0) / profile.matches_played) * 100)
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 1. Player Header Card */}
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative group">
            <img
              src={profile?.avatar_url || AVATAR_OPTIONS[0]}
              alt="Avatar"
              className="w-16 h-16 rounded-2xl object-cover border-2 border-[#FF4D00] shadow-lg shadow-[#FF4D00]/20"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white uppercase">{profile?.in_game_name || 'Player'}</h1>
              {profile?.is_vip && (
                <span className="text-[10px] font-black uppercase text-[#FFB800] bg-[#FFB800]/10 border border-[#FFB800]/20 px-2 py-0.5 rounded">
                  VIP {profile?.vip_tier || 'Gold'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              UID: <span className="text-white font-bold">{profile?.free_fire_uid || 'Not Set'}</span>
            </p>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              UPI: <span className="text-white font-bold">{profile?.upi_id || 'Not Set'}</span>
            </p>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">{userEmail}</p>
          </div>
        </div>

        <div className="flex gap-2">
        <button
          onClick={openEdit}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF4D00] hover:brightness-110 text-black border border-[#FF4D00] transition-all text-xs font-black uppercase"
        >
          <Pencil size={14} /> {profile?.in_game_name && profile?.free_fire_uid ? 'Edit Profile' : 'Create Profile'}
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-red-500/10 text-slate-400 hover:text-red-400 border border-white/5 transition-all text-xs font-bold"
        >
          <LogOut size={14} /> Logout
        </button>
        </div>
      </div>

      {/* 2. Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-4 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Matches Played</span>
          <span className="text-xl font-black text-white mt-1 block">{profile?.matches_played || 0}</span>
        </div>
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-4 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Kills</span>
          <span className="text-xl font-black text-[#FF4D00] mt-1 block">{profile?.total_kills || 0}</span>
        </div>
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-4 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Win Rate</span>
          <span className="text-xl font-black text-[#00E676] mt-1 block">{winRate}%</span>
        </div>
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-4 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Winning Cash</span>
          <span className="text-xl font-black text-[#FFB800] mt-1 block">₹{wallet?.winning_balance || 0}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 3. Shareable Esports Player Card */}
        <div className="space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Trophy size={14} className="text-[#FFB800]" /> Shareable Esports Player Card
          </h3>
          <div
            ref={cardRef}
            className="bg-gradient-to-br from-[#1E2532] via-[#121620] to-[#0A0D14] border border-[#FF4D00]/30 rounded-3xl p-6 relative overflow-hidden shadow-2xl space-y-6"
          >
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-black uppercase text-[#FF4D00] tracking-widest block">
                  FIRE ARENA PRO PLAYER
                </span>
                <h2 className="text-2xl font-black italic text-white mt-1 uppercase">
                  {profile?.in_game_name || 'Player'}
                </h2>
                <span className="text-[10px] font-mono text-[#00E676] font-bold block">
                  Free Fire Verified Competitor
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400 font-bold">
                UID: {profile?.free_fire_uid || 'N/A'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-black/40 p-3 rounded-xl border border-white/5 text-center">
              <div>
                <span className="text-[9px] text-slate-400 uppercase block font-bold">Kills</span>
                <span className="text-sm font-black text-[#FF4D00]">{profile?.total_kills || 0}</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 uppercase block font-bold">Win Rate</span>
                <span className="text-sm font-black text-[#00E676]">{winRate}%</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 uppercase block font-bold">Matches</span>
                <span className="text-sm font-black text-white">{profile?.matches_played || 0}</span>
              </div>
            </div>

            <div className="text-center border-t border-white/5 pt-3">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">
                fire-arena.vercel.app • Join & Win Real Cash
              </span>
            </div>
          </div>

          <button
            onClick={copyReferral}
            className="w-full py-3 bg-[#151A23] hover:bg-white/5 border border-white/10 text-slate-300 font-black text-xs uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2"
          >
            {copiedRef ? <Check size={14} className="text-[#00E676]" /> : <Share2 size={14} className="text-[#FF4D00]" />}
            {copiedRef ? 'Referral Link Copied!' : 'Share Referral & Earn ₹5'}
          </button>
        </div>

      </div>
      {editOpen && (
        <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" onClick={() => setEditOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
<div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 space-y-4 w-full max-w-md max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white uppercase flex items-center gap-2">
              <Sparkles size={16} className="text-[#FF4D00]" /> Edit Profile
            </h3>
            <button type="button" onClick={() => setEditOpen(false)} className="w-8 h-8 rounded-full bg-white/5 text-slate-300 flex items-center justify-center" aria-label="Close">
              <X size={16} />
            </button>
          </div>

          {/* Avatar Selector */}
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold block mb-2">
              Choose Profile Avatar
            </label>
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {AVATAR_OPTIONS.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAvatarUrl(url)}
                  className={`w-11 h-11 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                    avatarUrl === url ? 'border-[#FF4D00] scale-105' : 'border-white/10 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt={`Avatar ${idx}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
              In-Game Name (IGN) <span className="text-[#FF4D00]">*</span>
            </label>
            <input
              type="text"
              value={ign}
              onChange={(e) => setIgn(e.target.value)}
              placeholder="e.g. RAISTAR_07"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
              Free Fire UID (Digits Only) <span className="text-[#FF4D00]">*</span>
            </label>
            <input
              type="text"
              value={ffUid}
              onChange={(e) => setFfUid(e.target.value)}
              placeholder="e.g. 1984729104"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Used for custom room invite and prize payouts.
            </span>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
              Withdrawal UPI ID (PhonePe / GPay / Paytm)
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g. yourname@ybl or 9876543210@paytm"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Admin will send your winning cash directly to this UPI.
            </span>
          </div>

          {formError && <div className="rounded-xl p-2.5 text-xs bg-red-500/10 border border-red-500/30 text-red-300">{formError}</div>}

          <button
            onClick={handleUpdate}
            disabled={saving}
            className="w-full py-3.5 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'SAVE KARO'}
          </button>
        </div>
          </div>
        </div>
      )}
    </div>
  );
}
