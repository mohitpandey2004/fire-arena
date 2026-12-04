"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Swords, Crown, Shield, Gift, Plus, Check, Clock, Sparkles, MessageCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { ThemePicker } from '@/components/ThemePicker';

export default function ChallengesPage() {
  const [activeTab, setActiveTab] = useState<'pvp' | 'vip' | 'guilds' | 'spin'>('pvp');
  const [pvpList, setPvpList] = useState<any[]>([]);
  const [guilds, setGuilds] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Spin Wheel & 24h Cooldown State
  const [spinning, setSpinning] = useState(false);
  const [spinReward, setSpinReward] = useState<string | null>(null);
  const [cooldownEnd, setCooldownEnd] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<string | null>(null);

  // New PvP Modal
  const [showCreatePvp, setShowCreatePvp] = useState(false);
  const [pvpEntry, setPvpEntry] = useState('50');
  const [pvpMode, setPvpMode] = useState('1v1 Desert Eagle');
  const [creatingPvp, setCreatingPvp] = useState(false);
  const [buyingVip, setBuyingVip] = useState(false);
  const [loungeUrl, setLoungeUrl] = useState('');

  useEffect(() => {
    supabase.from('platform_settings').select('whatsapp_group_url').limit(1).maybeSingle()
      .then(({ data }) => { if (data?.whatsapp_group_url) setLoungeUrl(data.whatsapp_group_url); });
  }, []);

  const vipExpiry = profile?.vip_expires_at ? new Date(profile.vip_expires_at).getTime() : 0;
  const vipActive = !!profile?.is_vip && vipExpiry > Date.now();
  const vipDaysLeft = vipActive ? Math.max(1, Math.ceil((vipExpiry - Date.now()) / 86400000)) : 0;
  const activeTier: 'gold' | 'pro' | null = vipActive ? (profile?.vip_tier === 'pro' ? 'pro' : 'gold') : null;

  const loadData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
        if (prof) setProfile(prof);

        const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', session.user.id).single();
        if (wall) setWallet(wall);

        // Check 24-hour exact spin cooldown
        const { data: lastSpin } = await supabase
          .from('daily_spins')
          .select('created_at')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (lastSpin?.created_at) {
          const lastSpinTime = new Date(lastSpin.created_at).getTime();
          const nextAvailableTime = lastSpinTime + (24 * 60 * 60 * 1000); // exactly 24 hours
          if (Date.now() < nextAvailableTime) {
            setCooldownEnd(nextAvailableTime);
          } else {
            setCooldownEnd(null);
            setTimeLeft(null);
          }
        }
      }

      const { data: pvps } = await supabase
        .from('pvp_challenges')
        .select('*, challenger:profiles!challenger_id(in_game_name, free_fire_uid)')
        .order('created_at', { ascending: false });
      if (pvps) setPvpList(pvps);

      const { data: gList } = await supabase.from('guilds').select('*').order('total_trophies', { ascending: false });
      if (gList) setGuilds(gList);
    } catch (err) {
      console.error('Error loading challenges data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Live 1-second ticker for 24h countdown
  useEffect(() => {
    if (!cooldownEnd) {
      setTimeLeft(null);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const diff = cooldownEnd - now;

      if (diff <= 0) {
        setCooldownEnd(null);
        setTimeLeft(null);
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft(
        `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`
      );
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [cooldownEnd]);

  // --- 1. Daily Spin with Auto-Credit to Bonus Balance & 24h Lock ---
  const handleSpinWheel = async () => {
    if (cooldownEnd && Date.now() < cooldownEnd) {
      alert(`Please wait! Next spin is available in ${timeLeft || 'a few hours'}.`);
      return;
    }
    if (spinning) return;

    setSpinning(true);
    setSpinReward(null);

    setTimeout(async () => {
      const rewards = [1, 2, 3, 5];
      const wonAmount = rewards[Math.floor(Math.random() * rewards.length)];

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          alert('Please login first to claim spin rewards.');
          setSpinning(false);
          return;
        }

        const nowIso = new Date().toISOString();

        // 1. Record spin in daily_spins
        const { error: spinErr } = await supabase.from('daily_spins').insert({
          user_id: session.user.id,
          reward_type: 'bonus_cash',
          reward_amount: wonAmount,
          spin_date: nowIso.split('T')[0],
          created_at: nowIso,
        });

        if (spinErr) throw spinErr;

        // 2. Automatically credit Bonus Cash in user wallet
        const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', session.user.id).single();
        const currentBonus = Number(wall?.bonus_balance) || 0;
        const newBonus = currentBonus + wonAmount;

        const { error: wallErr } = await supabase
          .from('wallets')
          .update({ bonus_balance: newBonus })
          .eq('user_id', session.user.id);

        if (wallErr) throw wallErr;

        // 3. Log into transactions history
        await supabase.from('transactions').insert({
          user_id: session.user.id,
          type: 'spin_reward',
          wallet_type: 'bonus',
          amount: wonAmount,
          status: 'completed',
          description: `Daily Lucky Spin Bonus Cash: ₹${wonAmount} (Only usable for Match entry)`,
        });

        // Set local 24h cooldown timer
        const nextTime = Date.now() + (24 * 60 * 60 * 1000);
        setCooldownEnd(nextTime);

        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });

        setSpinReward(`🎉 You won ₹${wonAmount} Bonus Cash! Credited to your wallet (Usable in Matches).`);
        await loadData();
      } catch (err: any) {
        console.error('Spin error:', err);
        alert(err.message || 'Spin failed. Please try again.');
      } finally {
        setSpinning(false);
      }
    }, 2500);
  };

  // --- 2. Create PvP Challenge with Escrow Deduction ---
  const handleCreatePvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry = Number(pvpEntry);
    if (entry < 10) {
      alert('Minimum PvP entry fee is ₹10.');
      return;
    }

    const depBal = Number(wallet?.deposit_balance) || 0;
    const winBal = Number(wallet?.winning_balance) || 0;
    const totalAvail = depBal + winBal;

    if (totalAvail < entry) {
      alert(`Insufficient balance to create challenge! Entry fee is ₹${entry}. Your balance: ₹${totalAvail.toFixed(2)}. Please add money to your wallet.`);
      return;
    }

    setCreatingPvp(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      let newDep = depBal;
      let newWin = winBal;
      if (newDep >= entry) {
        newDep -= entry;
      } else {
        const rem = entry - newDep;
        newDep = 0;
        newWin -= rem;
      }

      const { error: wallErr } = await supabase
        .from('wallets')
        .update({ deposit_balance: newDep, winning_balance: newWin })
        .eq('user_id', session.user.id);
      if (wallErr) throw wallErr;

      const totalPot = entry * 2;
      const feeRate = activeTier === 'pro' ? 0 : 0.10;
      const winnerPayout = totalPot * (1 - feeRate);
      const platformFee = totalPot * feeRate;

      const { data: newPvp, error: pvpErr } = await supabase.from('pvp_challenges').insert({
        challenger_id: session.user.id,
        game_mode: pvpMode,
        entry_fee: entry,
        total_pot: totalPot,
        winner_payout: winnerPayout,
        platform_commission: platformFee,
        status: 'open',
      }).select().single();

      if (pvpErr) throw pvpErr;

      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'pvp_entry',
        wallet_type: depBal >= entry ? 'deposit' : 'mixed',
        amount: entry,
        status: 'completed',
        description: `Created PvP Challenge: ${pvpMode} (Escrow: ₹${entry})`,
        reference_id: newPvp?.id,
      });

      alert(`⚔️ PvP challenge created! ₹${entry} placed in escrow. Other players can now accept.`);
      setShowCreatePvp(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to create PvP challenge');
    } finally {
      setCreatingPvp(false);
    }
  };

  // --- 3. Accept PvP Challenge & Deduct Entry Fee ---
  const handleAcceptPvp = async (pvp: any) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Please login to accept PvP challenges.');
        return;
      }

      if (session.user.id === pvp.challenger_id) {
        alert('You cannot accept your own PvP challenge!');
        return;
      }

      if (pvp.status !== 'open') {
        alert('This PvP challenge is no longer open.');
        return;
      }

      const depBal = Number(wallet?.deposit_balance) || 0;
      const winBal = Number(wallet?.winning_balance) || 0;
      const totalAvail = depBal + winBal;
      const fee = Number(pvp.entry_fee);

      if (totalAvail < fee) {
        alert(`Insufficient balance! Entry fee is ₹${fee}. Your balance: ₹${totalAvail.toFixed(2)}. Please add money to your wallet.`);
        return;
      }

      const confirmAccept = confirm(
        `Accept 1v1 PvP Challenge for ₹${fee}?\nWinner receives ₹${pvp.winner_payout} (90% payout)!`
      );
      if (!confirmAccept) return;

      let newDep = depBal;
      let newWin = winBal;
      if (newDep >= fee) {
        newDep -= fee;
      } else {
        const rem = fee - newDep;
        newDep = 0;
        newWin -= rem;
      }

      const { error: wallErr } = await supabase
        .from('wallets')
        .update({ deposit_balance: newDep, winning_balance: newWin })
        .eq('user_id', session.user.id);
      if (wallErr) throw wallErr;

      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'pvp_entry',
        wallet_type: depBal >= fee ? 'deposit' : 'mixed',
        amount: fee,
        status: 'completed',
        description: `PvP Challenge Entry: ${pvp.game_mode} vs ${pvp.challenger?.in_game_name || 'Challenger'}`,
        reference_id: pvp.id,
      });

      const { error: pvpErr } = await supabase
        .from('pvp_challenges')
        .update({
          opponent_id: session.user.id,
          status: 'accepted',
        })
        .eq('id', pvp.id);

      if (pvpErr) throw pvpErr;

      confetti();
      alert(`⚔️ PvP Challenge Accepted! ₹${fee} deducted from your wallet. Custom Room details will be assigned.`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to accept PvP challenge');
    }
  };

  // --- 4. Buy VIP Pass (server-side: price, lock and perks are enforced in the database) ---
  const handleBuyVip = async (tier: 'gold' | 'pro') => {
    if (buyingVip) return;
    const cost = tier === 'gold' ? 150 : 250;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Please login first to purchase VIP.');
        return;
      }
      if (vipActive) return;

      const total = (Number(wallet?.deposit_balance) || 0) + (Number(wallet?.winning_balance) || 0);
      if (total < cost) {
        alert(`Insufficient balance. ${tier === 'gold' ? 'VIP Gold' : 'VIP Pro Elite'} costs ₹${cost}. Your balance: ₹${total.toFixed(2)}. Please add money to your wallet.`);
        return;
      }
      if (!confirm(`Buy ${tier === 'gold' ? 'VIP Gold' : 'VIP Pro Elite'} for ₹${cost}? It is valid for 30 days and will be deducted from your wallet.`)) return;

      setBuyingVip(true);
      const { error } = await supabase.rpc('buy_vip_pass', { p_tier: tier });
      if (error) throw error;

      confetti({ particleCount: 160, spread: 90, origin: { y: 0.7 } });
      alert(`🎉 ${tier === 'gold' ? 'VIP Gold' : 'VIP Pro Elite'} activated for 30 days! All perks are now on your account.`);
      await supabase.from('profiles').update({ theme_pref: null }).eq('id', session.user.id);
      await loadData();
      window.dispatchEvent(new Event('fa-theme-change'));
    } catch (err: any) {
      alert(err.message || 'Failed to activate VIP');
    } finally {
      setBuyingVip(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
        {[
          { id: 'pvp', label: '1v1 PvP Arena', icon: Swords },
          { id: 'vip', label: 'VIP Pass', icon: Crown },
          { id: 'guilds', label: 'Guild Wars', icon: Shield },
          { id: 'spin', label: 'Daily Spin Rewards', icon: Gift },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                  : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
              }`}
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* --- TAB 1: PvP Arena --- */}
      {activeTab === 'pvp' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-base font-black text-white uppercase">Active 1v1 PvP Challenges</h2>
              <span className="text-xs text-slate-400">Winner takes 90% pot • 10% platform fee (0% for VIP Pro)</span>
            </div>
            <button
              onClick={() => setShowCreatePvp(true)}
              className="px-3.5 py-2 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl flex items-center gap-1.5 shadow-lg shadow-[#FF4D00]/25"
            >
              <Plus size={16} /> Create Challenge
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pvpList.length === 0 ? (
              <div className="col-span-2 text-center py-12 text-slate-500 text-xs">No active PvP challenges right now. Be the first to create one!</div>
            ) : (
              pvpList.map((pvp) => (
                <div key={pvp.id} className="bg-[#151A23] border border-white/5 rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-white">{pvp.game_mode}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        pvp.status === 'open' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-slate-700 text-slate-400'
                      }`}>
                        {pvp.status}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Challenger: <strong className="text-slate-200">{pvp.challenger?.in_game_name || 'Player'}</strong>
                    </span>
                    <span className="text-[10px] text-[#00E676] font-bold block mt-0.5">Winner Payout: ₹{pvp.winner_payout}</span>
                  </div>
                  <div className="text-right space-y-2">
                    <span className="text-xs font-black text-white block">Entry: ₹{pvp.entry_fee}</span>
                    {pvp.status === 'open' ? (
                      <button
                        onClick={() => handleAcceptPvp(pvp)}
                        className="px-4 py-1.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl shadow-md transition-all"
                      >
                        Accept PvP
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">In Battle</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Create PvP Modal */}
          {showCreatePvp && (
            <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
              <form onSubmit={handleCreatePvp} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
                <h3 className="text-sm font-black text-white uppercase">Create 1v1 PvP Challenge</h3>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Custom Mode</label>
                  <select
                    value={pvpMode}
                    onChange={(e) => setPvpMode(e.target.value)}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="1v1 Desert Eagle">1v1 Desert Eagle (Headshot Only)</option>
                    <option value="1v1 M1887 Shotgun">1v1 M1887 Shotgun</option>
                    <option value="4v4 Clash Squad">4v4 Clash Squad</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Entry Fee (₹)</label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={pvpEntry}
                    onChange={(e) => setPvpEntry(e.target.value)}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>Total Pot: ₹{Number(pvpEntry) * 2}</span>
                    <span className="text-[#00E676] font-bold">Winner: ₹{Number(pvpEntry) * 2 * 0.9}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreatePvp(false)}
                    className="w-1/2 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingPvp}
                    className="w-1/2 py-2 bg-[#FF4D00] hover:bg-[#FF5500] text-black rounded-xl text-xs font-black uppercase disabled:opacity-50"
                  >
                    {creatingPvp ? 'Creating...' : 'Create & Escrow'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 2: VIP Passes --- */}
      {activeTab === 'vip' && (
        <div className="space-y-4 max-w-2xl mx-auto">
          {vipActive && (
            <div className={`rounded-2xl p-4 text-center border ${activeTier === 'pro' ? 'bg-purple-500/10 border-purple-400/40 text-purple-200' : 'bg-[#FFB800]/10 border-[#FFB800]/40 text-[#FFD769]'}`}>
              <Crown className="inline -mt-1 mr-1" size={16} />
              <span className="text-xs font-black uppercase tracking-wider">
                {activeTier === 'pro' ? 'VIP Pro Elite' : 'VIP Gold'} active • {vipDaysLeft} day{vipDaysLeft === 1 ? '' : 's'} left
              </span>
              <div className="text-[10px] opacity-70 mt-0.5">Valid until {new Date(vipExpiry).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}. You can buy a new pass after it expires.</div>
            </div>
          )}

          {vipActive && <ThemePicker profile={profile} onChanged={loadData} />}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Gold Pass - Rs 150 */}
            <div className="relative overflow-hidden rounded-3xl p-6 space-y-4 border-2 border-[#FFB800] bg-gradient-to-br from-[#2A1D00] via-[#151108] to-[#0B0E14] shadow-2xl shadow-[#FFB800]/20">
              <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-[#FFB800]/20 blur-3xl pointer-events-none" />
              <div className="relative flex justify-between items-start">
                <div>
                  <span className="px-2.5 py-0.5 bg-[#FFB800]/20 text-[#FFD769] rounded font-black text-[10px] uppercase">30 Days</span>
                  <h3 className="text-xl font-black mt-1 bg-gradient-to-r from-[#FFE08A] via-[#FFB800] to-[#FF8A00] bg-clip-text text-transparent">VIP GOLD PASS</h3>
                </div>
                <Crown className="text-[#FFB800] drop-shadow-[0_0_8px_rgba(255,184,0,0.7)]" size={34} />
              </div>
              <div className="relative text-4xl font-black text-[#FFB800]">₹150 <span className="text-xs text-slate-400 font-normal">/ month</span></div>

              <ul className="relative text-xs text-slate-200 space-y-2">
                <li className="flex items-center gap-2"><Check size={14} className="text-[#FFB800]" /> Golden Crown VIP badge on profile</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-[#FFB800]" /> Golden avatar ring &amp; premium gold profile</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-[#FFB800]" /> Access to VIP-only free tournaments</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-[#FFB800]" /> Priority UPI withdrawals</li>
              </ul>

              <button
                onClick={() => handleBuyVip('gold')}
                disabled={vipActive || buyingVip}
                className={`relative w-full py-3 font-black text-xs uppercase tracking-wider rounded-xl transition-all ${vipActive ? 'bg-white/5 text-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-[#FFD769] via-[#FFB800] to-[#FF8A00] text-black shadow-lg shadow-[#FFB800]/30 active:scale-95'}`}
              >
                {buyingVip ? 'Please wait...' : activeTier === 'gold' ? 'Already active' : vipActive ? 'Pass active' : 'Get VIP Gold • ₹150'}
              </button>
            </div>

            {/* Pro Elite Pass - Rs 250 */}
            <div className="relative overflow-hidden rounded-3xl p-6 space-y-4 border-2 border-fuchsia-500 bg-gradient-to-br from-[#2B0A4A] via-[#140A26] to-[#07101F] shadow-2xl shadow-fuchsia-500/25">
              <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-fuchsia-500/25 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-44 h-44 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none" />
              <div className="relative flex justify-between items-start">
                <div>
                  <span className="px-2.5 py-0.5 bg-fuchsia-500/20 text-fuchsia-300 rounded font-black text-[10px] uppercase">Best Value • 30 Days</span>
                  <h3 className="text-xl font-black mt-1 bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-purple-400 bg-clip-text text-transparent">VIP PRO ELITE</h3>
                </div>
                <Crown className="text-fuchsia-400 drop-shadow-[0_0_10px_rgba(217,70,239,0.8)]" size={34} />
              </div>
              <div className="relative text-4xl font-black text-white">₹250 <span className="text-xs text-slate-400 font-normal">/ month</span></div>

              <ul className="relative text-xs text-slate-200 space-y-2">
                <li className="flex items-center gap-2"><Check size={14} className="text-fuchsia-400" /> Everything in VIP Gold</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-fuchsia-400" /> 0% platform fee on PvP challenges you create</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-fuchsia-400" /> Purple Elite Crown &amp; neon profile theme</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-fuchsia-400" /> Exclusive VIP Lounge access (WhatsApp)</li>
              </ul>

              <button
                onClick={() => handleBuyVip('pro')}
                disabled={vipActive || buyingVip}
                className={`relative w-full py-3 font-black text-xs uppercase tracking-wider rounded-xl transition-all ${vipActive ? 'bg-white/5 text-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-purple-600 text-white shadow-lg shadow-fuchsia-500/30 active:scale-95'}`}
              >
                {buyingVip ? 'Please wait...' : activeTier === 'pro' ? 'Already active' : vipActive ? 'Pass active' : 'Get VIP Pro • ₹250'}
              </button>
            </div>
          </div>

          {activeTier === 'pro' && loungeUrl && (
            <a href={loungeUrl} target="_blank" rel="noopener noreferrer"
               className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#25D366] text-black font-black text-xs uppercase tracking-wider">
              <MessageCircle size={16} /> Join VIP Lounge
            </a>
          )}
        </div>
      )}

      {/* --- TAB 3: Guild Wars --- */}
      {activeTab === 'guilds' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-white uppercase">Top Esports Guilds Leaderboard</h3>
            <span className="text-xs text-[#FFB800] font-bold">Season 4</span>
          </div>
          <div className="space-y-2">
            {guilds.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs">No guilds registered yet. Create your squad in Season 4!</div>
            ) : (
              guilds.map((g, idx) => (
                <div key={g.id} className="p-3 bg-[#0B0E14] rounded-2xl border border-white/5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-black text-sm text-slate-400">#{idx + 1}</span>
                    <div>
                      <div className="font-bold text-white">{g.name} [{g.tag}]</div>
                      <div className="text-[10px] text-slate-500">{g.total_matches_won} Wins</div>
                    </div>
                  </div>
                  <span className="font-bold text-[#FFB800]">{g.total_trophies} 🏆</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --- TAB 4: Daily Spin Wheel with Live 24h Countdown --- */}
      {activeTab === 'spin' && (
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-8 max-w-sm mx-auto text-center space-y-6 shadow-2xl">
          <div className="relative inline-block">
            <Gift className="text-[#FFB800] mx-auto animate-bounce" size={48} />
            <Sparkles className="text-[#00E676] absolute -top-1 -right-2" size={20} />
          </div>
          <div>
            <h3 className="text-lg font-black text-white uppercase tracking-wider">Daily Lucky Spin</h3>
            <p className="text-xs text-slate-400 mt-1">
              Win <strong className="text-[#FFB800]">₹1 to ₹5 Bonus Cash</strong> every 24 hours!
            </p>
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Bonus Cash is directly added to your wallet for entering matches.
            </span>
          </div>

          {/* Wheel Graphic */}
          <div className="p-6 bg-[#0B0E14] rounded-full w-48 h-48 mx-auto flex flex-col items-center justify-center border-4 border-[#FF4D00] shadow-inner relative overflow-hidden">
            <span className={`text-3xl transition-transform duration-700 ${spinning ? 'animate-spin scale-125' : ''}`}>
              {spinning ? '🎰' : '🎡'}
            </span>
            <div className="mt-2 text-[10px] font-black text-[#FFB800] uppercase tracking-wider">
              {spinning ? 'Spinning...' : '₹1 • ₹2 • ₹3 • ₹5'}
            </div>
          </div>

          {/* Reward Alert */}
          {spinReward && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-bold rounded-xl animate-pulse">
              {spinReward}
            </div>
          )}

          {/* Countdown Display if on Cooldown */}
          {timeLeft && (
            <div className="p-3 bg-[#FF4D00]/10 border border-[#FF4D00]/30 rounded-xl flex items-center justify-center gap-2">
              <Clock size={16} className="text-[#FF4D00] animate-spin" />
              <div className="text-left">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Next Spin Unlocks In</span>
                <span className="text-sm font-black text-[#FF4D00] tracking-wider">{timeLeft}</span>
              </div>
            </div>
          )}

          {/* Spin Button */}
          <button
            onClick={handleSpinWheel}
            disabled={Boolean(timeLeft) || spinning}
            className={`w-full py-3.5 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg ${
              Boolean(timeLeft) || spinning
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
                : 'bg-[#FF4D00] hover:bg-[#FF5500] text-black shadow-[#FF4D00]/25 hover:scale-[1.02]'
            }`}
          >
            {spinning
              ? 'Checking Your Luck...'
              : timeLeft
              ? `Locked (${timeLeft})`
              : 'Spin the Wheel Now'}
          </button>
        </div>
      )}
    </div>
  );
}
