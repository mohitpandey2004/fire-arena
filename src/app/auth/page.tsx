"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Flame, Eye, EyeOff, X } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inGameName, setInGameName] = useState('');
  const [freeFireUid, setFreeFireUid] = useState('');
  const [upiId, setUpiId] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get('ref');
      if (ref) setReferralCode(ref.slice(0, 20));
    } catch {}
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (forgot) {
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/reset`,
        });
        if (error) throw error;
        setInfoMsg('If this email is registered, a password reset link has been sent. Please check your inbox (and spam folder).');
      } catch (err: any) {
        setErrorMsg(err.message || 'Could not send the reset email. Please try again.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!isLogin && !agreed) {
      setErrorMsg('Please read and accept the Terms & Conditions to create your account.');
      return;
    }

    setLoading(true);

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
              upi_id: upiId.trim(),
              referred_by: referralCode.trim(),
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
            {forgot ? 'Reset Password' : isLogin ? 'Player Login' : 'Create Esports Account'}
          </h2>
          <p className="text-xs text-slate-400">
            {forgot
              ? 'Enter your account email and we will send you a link to set a new password'
              : isLogin
              ? 'Enter your credentials to enter the arena'
              : 'Sign up and claim your 10 Coins welcome bonus'}
          </p>
        </div>

        {infoMsg && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs mb-4">
            {infoMsg}
          </div>
        )}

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

          {!forgot && (
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl pl-3.5 pr-11 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Show or hide password">
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {isLogin && (
                <button
                  type="button"
                  onClick={() => { setForgot(true); setErrorMsg(''); setInfoMsg(''); }}
                  className="text-[11px] font-bold text-[#FF4D00] mt-1.5"
                >
                  Forgot password?
                </button>
              )}
            </div>
          )}

          {!isLogin && !forgot && (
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
                <label className="text-xs text-slate-300 font-bold block mb-1">UPI ID (Optional – you can add it later in Profile)</label>
                <input
                  type="text"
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

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#FF4D00] shrink-0"
                />
                <span className="text-xs text-slate-300 leading-relaxed">
                  I have read and agree to the{' '}
                  <button type="button" onClick={() => setTermsOpen(true)} className="text-[#FF4D00] font-black underline">
                    Terms &amp; Conditions
                  </button>
                  .
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={loading || (!isLogin && !forgot && !agreed)}
            className="w-full py-3 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? 'Processing...' : forgot ? 'SEND RESET LINK' : isLogin ? 'LOGIN NOW' : 'CREATE ACCOUNT & CLAIM 10 Coins BONUS'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-white/5 text-center">
          {forgot ? (
            <button
              onClick={() => { setForgot(false); setIsLogin(true); setErrorMsg(''); setInfoMsg(''); }}
              className="text-xs text-slate-400 hover:text-white"
            >
              Back to login
            </button>
          ) : (
            <button
              onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); setInfoMsg(''); }}
              className="text-xs text-slate-400 hover:text-white"
            >
              {isLogin ? "Don't have an account? Sign up here" : "Already registered? Login to your account"}
            </button>
          )}
        </div>
      </div>

      {termsOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4" onClick={() => setTermsOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white uppercase">Terms &amp; Conditions (Brief)</h3>
              <button type="button" onClick={() => setTermsOpen(false)} className="w-8 h-8 rounded-full bg-white/5 text-slate-300 flex items-center justify-center" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed list-disc ml-4">
              <li>Fire Arena is a Free Fire esports tournament platform built for entertainment and friendly competition.</li>
              <li>You must be 18 or older (or have a parent or guardian&apos;s permission) and be legally allowed to join paid esports contests where you live.</li>
              <li>You must give correct information (name, Free Fire UID, UPI ID). One person can have only one account.</li>
              <li>You join tournaments voluntarily. You are fully responsible for your own decisions and for any amount you choose to add or use in the app. Past results do not guarantee future wins.</li>
              <li>Fair play is mandatory. Hacks, cheats, emulator misuse or teaming up will lead to a permanent ban and forfeited balance.</li>
              <li>The admin&apos;s decision on results, cancellations and disputes is final. If a match is cancelled, the entry fee is refunded to your wallet.</li>
              <li>The full Terms &amp; Conditions, Privacy Policy and Refund Policy are available in Profile &rarr; More.</li>
            </ul>
            <button
              type="button"
              onClick={() => { setAgreed(true); setTermsOpen(false); }}
              className="w-full py-3 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] text-black font-black text-xs uppercase tracking-wider rounded-xl"
            >
              I Agree
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
