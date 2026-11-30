"use client";
import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Flame } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inGameName, setInGameName] = useState('');
  const [freeFireUid, setFreeFireUid] = useState('');
  const [upiId, setUpiId] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/');
      } else {
        // Anti-Cheat: Check UID Blacklist
        const { data: blacklisted } = await supabase
          .from('uid_blacklist')
          .select('id, reason')
          .eq('free_fire_uid', freeFireUid)
          .maybeSingle();

        if (blacklisted) {
          throw new Error(`This Free Fire UID is permanently blacklisted. Reason: ${blacklisted.reason}`);
        }

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: inGameName,
              in_game_name: inGameName,
              free_fire_uid: freeFireUid,
              upi_id: upiId,
              referred_by: referralCode,
            },
          },
        });
        if (error) throw error;
        router.push('/');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 shadow-2xl">
        <div className="text-center space-y-2 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] mx-auto flex items-center justify-center font-black text-black text-xl shadow-lg shadow-[#FF4D00]/25">
            <Flame className="w-7 h-7 text-black fill-black" />
          </div>
          <h2 className="text-2xl font-black italic text-white uppercase tracking-wider">
            {isLogin ? 'Player Login' : 'Create Esports Account'}
          </h2>
          <p className="text-xs text-slate-400">
            {isLogin ? 'Enter your credentials to enter the arena' : 'Signup to claim ₹10 Free Welcome Bonus Cash'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs mb-4">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-3.5">
          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="player@gmail.com"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          {!isLogin && (
            <>
              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">In-Game Name (IGN)</label>
                <input
                  type="text"
                  required
                  value={inGameName}
                  onChange={(e) => setInGameName(e.target.value)}
                  placeholder="e.g. Toxic_Sniper_99"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">Free Fire UID (8-10 Digits)</label>
                <input
                  type="text"
                  required
                  value={freeFireUid}
                  onChange={(e) => setFreeFireUid(e.target.value)}
                  placeholder="e.g. 948102834"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">UPI ID (For Fast Winnings Payouts)</label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. yourname@oksbi"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">Referral Code (Optional)</label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="Enter friend's code for extra bonus"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 transition-all flex items-center justify-center gap-2 mt-4"
          >
            {loading ? 'Processing...' : isLogin ? 'LOGIN NOW' : 'CREATE ACCOUNT & CLAIM ₹10 BONUS'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-white/5 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-xs text-slate-400 hover:text-white"
          >
            {isLogin ? "Don't have an account? Sign up here" : "Already registered? Login to your account"}
          </button>
        </div>
      </div>
    </div>
  );
}
