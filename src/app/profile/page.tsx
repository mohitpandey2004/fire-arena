"use client";
import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { User, Trophy, Flame, ShieldCheck, Share2, Download, LogOut, Check } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ign, setIgn] = useState('');
  const [ffUid, setFfUid] = useState('');
  const [upiId, setUpiId] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/auth');
        return;
      }
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (prof) {
        setProfile(prof);
        setIgn(prof.in_game_name || '');
        setFfUid(prof.free_fire_uid || '');
        setUpiId(prof.upi_id || '');
      }

      const { data: wall } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', session.user.id)
        .single();
      if (wall) setWallet(wall);

      setLoading(false);
    }
    loadProfile();
  }, [router]);

  const handleUpdate = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ in_game_name: ign, free_fire_uid: ffUid, upi_id: upiId })
        .eq('id', profile.id);
      if (error) throw error;
      alert('Profile updated successfully!');
    } catch (err: any) {
      alert(err.message || 'Failed to update profile');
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
      navigator.clipboard.writeText(`Join Fire Arena Esports using my code: ${profile.referral_code} to get free ₹10 bonus cash! https://fire-arena.vercel.app/auth`);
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
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] p-1 flex items-center justify-center">
            <img
              src={profile?.avatar_url || 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150'}
              alt="Avatar"
              className="w-full h-full object-cover rounded-xl"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">{profile?.in_game_name}</h2>
              {profile?.is_vip && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/30 text-[10px] font-black uppercase">
                  👑 VIP GOLD
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">UID: {profile?.free_fire_uid}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5"
        >
          <LogOut size={14} /> Logout
        </button>
      </div>

      {/* 2. Stats Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Matches Played</span>
          <span className="text-2xl font-black text-white mt-1 block">{profile?.matches_played || 0}</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Kills</span>
          <span className="text-2xl font-black text-[#FF4D00] mt-1 block">{profile?.total_kills || 0}</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Win Rate</span>
          <span className="text-2xl font-black text-[#00E676] mt-1 block">{winRate}%</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 text-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Winning Cash</span>
          <span className="text-2xl font-black text-[#FFB800] mt-1 block">₹{wallet?.winning_balance || 0}</span>
        </div>
      </div>

      {/* 3. Shareable Esports Player Card & Edit Profile Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Shareable Esports Poster */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Trophy size={16} className="text-[#FFB800]" /> Shareable Esports Player Card
          </h3>
          <div
            ref={cardRef}
            className="p-6 rounded-3xl bg-gradient-to-br from-[#1C2333] via-[#151A23] to-[#0B0E14] border-2 border-[#FF4D00]/40 relative overflow-hidden shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <span className="font-black italic text-sm text-[#FF4D00]">FIRE ARENA PRO PLAYER</span>
              <span className="text-[10px] font-mono text-slate-400">UID: {profile?.free_fire_uid}</span>
            </div>

            <div className="text-center py-2">
              <h2 className="text-2xl font-black text-white italic">{profile?.in_game_name}</h2>
              <p className="text-xs text-[#00E676] font-bold mt-1">Free Fire Verified Competitor</p>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-[#0B0E14]/80 p-3 rounded-xl border border-white/5 text-center">
              <div>
                <span className="text-[9px] text-slate-400 block uppercase">Kills</span>
                <span className="text-sm font-black text-[#FF4D00]">{profile?.total_kills || 0}</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block uppercase">Win Rate</span>
                <span className="text-sm font-black text-[#00E676]">{winRate}%</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block uppercase">Matches</span>
                <span className="text-sm font-black text-white">{profile?.matches_played || 0}</span>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest pt-2">
              fire-arena.vercel.app • Join & Win Real Cash
            </div>
          </div>

          <button
            onClick={copyReferral}
            className="w-full py-3 bg-[#151A23] hover:bg-white/10 border border-[#FF4D00]/40 text-[#FF4D00] font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {copiedRef ? <Check size={14} className="text-[#00E676]" /> : <Share2 size={14} />}
            {copiedRef ? 'Referral Link Copied!' : 'Share Referral & Earn ₹5'}
          </button>
        </div>

        {/* Edit Profile Form */}
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Account Credentials</h3>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">In-Game Name (IGN)</label>
            <input
              type="text"
              value={ign}
              onChange={(e) => setIgn(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Free Fire UID</label>
            <input
              type="text"
              value={ffUid}
              onChange={(e) => setFfUid(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Withdrawal UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <button
            onClick={handleUpdate}
            disabled={saving}
            className="w-full py-3 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 transition-all mt-2"
          >
            {saving ? 'Saving...' : 'SAVE CHANGES'}
          </button>
        </div>
      </div>
    </div>
  );
}
