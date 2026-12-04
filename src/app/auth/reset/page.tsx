"use client";
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flame, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    // the reset link signs the player in for a moment so they are allowed to choose a new password
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) setReady(true);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true);
      setTimeout(() => setChecked(true), 1500);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Both passwords must match.');
    setLoading(true);
    try {
      // this replaces the old password completely; only the new one works from now on
      const { error: upErr } = await supabase.auth.updateUser({ password });
      if (upErr) throw upErr;
      try {
        // log out every other device that was using the old password
        await supabase.auth.signOut({ scope: 'others' });
      } catch {
        // not critical
      }
      setDone(true);
      setTimeout(() => router.push('/'), 1800);
    } catch (err: any) {
      setError(err.message || 'Could not update the password. Please request a new reset link.');
    } finally {
      setLoading(false);
    }
  };

  const input = 'w-full bg-[#0B0E14] border border-white/10 rounded-xl pl-3.5 pr-11 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]';

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] mx-auto flex items-center justify-center shadow-lg shadow-[#FF4D00]/25">
            <Flame className="w-7 h-7 text-black fill-black" />
          </div>
          <h2 className="text-2xl font-black italic text-white uppercase tracking-wider">Set New Password</h2>
        </div>

        {done ? (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-sm text-center">
            Your password has been changed. Taking you to the app…
          </div>
        ) : !ready ? (
          <div className="text-center text-sm text-slate-400 space-y-3">
            {checked ? (
              <>
                <p>This reset link is invalid or has expired.</p>
                <button onClick={() => router.push('/auth')} className="px-5 py-2.5 bg-[#FF4D00] text-black font-black text-xs uppercase rounded-xl">
                  Request a new link
                </button>
              </>
            ) : (
              <p>Checking your reset link…</p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">{error}</div>}
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">New Password</label>
              <div className="relative">
                <input type={show ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className={input} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Show or hide password">
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Confirm New Password</label>
              <input type={show ? 'text' : 'password'} required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type it again" className={input} />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] text-black font-black text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'SAVE NEW PASSWORD'}
            </button>
            <p className="text-[10px] text-slate-500 text-center">Your old password will stop working as soon as you save.</p>
          </form>
        )}
      </div>
    </div>
  );
}

