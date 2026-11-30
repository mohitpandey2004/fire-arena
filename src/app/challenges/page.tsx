"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Swords, Crown, Shield, Gift, Plus, Check, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ChallengesPage() {
  const [activeTab, setActiveTab] = useState<'pvp' | 'vip' | 'guilds' | 'spin'>('pvp');
  const [pvpList, setPvpList] = useState<any[]>([]);
  const [guilds, setGuilds] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasSpunToday, setHasSpunToday] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinReward, setSpinReward] = useState<string | null>(null);

  // New PvP Modal
  const [showCreatePvp, setShowCreatePvp] = useState(false);
  const [pvpEntry, setPvpEntry] = useState('50');
  const [pvpMode, setPvpMode] = useState('1v1 Desert Eagle');
  const [creatingPvp, setCreatingPvp] = useState(false);

  const loadData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
      if (prof) setProfile(prof);

      const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', session.user.id).single();
      if (wall) setWallet(wall);

      // Check daily spin
      const today = new Date().toISOString().split('T')[0];
      const { data: spin } = await supabase
        .from('daily_spins')
        .select('id')
        .eq('user_id', session.user.id)
        .eq('spin_date', today)
        .maybeSingle();
      if (spin) setHasSpunToday(true);
    }

    const { data: pvps } = await supabase
      .from('pvp_challenges')
      .select('*, challenger:profiles!challenger_id(in_game_name, free_fire_uid)')
      .order('created_at', { ascending: false });
    if (pvps) setPvpList(pvps);

    const { data: gList } = await supabase.from('guilds').select('*').order('total_trophies', { ascending: false });
    if (gList) setGuilds(gList);

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // --- 1. Create PvP Challenge with Escrow Deduction ---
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

      // 1. Deduct entry fee from wallet (deposit first, then winning)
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
      const winnerPayout = totalPot * 0.90; // 90%
      const platformFee = totalPot * 0.10;  // 10%

      // 2. Insert challenge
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

      // 3. Log escrow transaction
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

  // --- 2. Accept PvP Challenge & Deduct Entry Fee ---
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
        `Accept 1v1 PvP Challenge for ₹${fee}?
Winner receives ₹${pvp.winner_payout} (90% payout)!`
      );
      if (!confirmAccept) return;

      // Deduct entry fee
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

      // Log transaction
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'pvp_entry',
        wallet_type: depBal >= fee ? 'deposit' : 'mixed',
        amount: fee,
        status: 'completed',
        description: `PvP Challenge Entry: ${pvp.game_mode} vs ${pvp.challenger?.in_game_name || 'Challenger'}`,
        reference_id: pvp.id,
      });

      // Update challenge status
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

  // --- 3. Daily Spin the Wheel ---
  const handleSpinWheel = async () => {
    if (hasSpunToday || spinning) return;
    setSpinning(true);

    setTimeout(async () => {
      const rewards = [1, 2, 3, 5];
      const wonAmount = rewards[Math.floor(Math.random() * rewards.length)];

      try {
        const { data: { session } } = await supabase.auth.getSession();
        await supabase.from('daily_spins').insert({
          user_id: session?.user.id,
          reward_type: 'bonus_cash',
          reward_amount: wonAmount,
        });

        // Credit bonus cash to wallet
        const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', session?.user.id).single();
        if (wall) {
          await supabase.from('wallets').update({
            bonus_balance: Number(wall.bonus_balance) + wonAmount
          }).eq('user_id', session?.user.id);
        }

        confetti();
        setSpinReward(`You won ₹${wonAmount} Bonus Cash!`);
        setHasSpunToday(true);
        loadData();
      } catch (err: any) {
        alert(err.message || 'Spin failed');
      } finally {
        setSpinning(false);
      }
    }, 2000);
  };

  // --- 4. Buy VIP Pass with Real Wallet Deduction ---
  const handleBuyVip = async (tier: 'gold' | 'pro', cost: number) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Please login first to purchase VIP.');
        return;
      }

      // Check user wallet
      const depBal = Number(wallet?.deposit_balance) || 0;
      const winBal = Number(wallet?.winning_balance) || 0;
      const totalAvail = depBal + winBal;

      if (totalAvail < cost) {
        alert(
          `Insufficient balance! VIP ${tier.toUpperCase()} Pass costs ₹${cost}. Your total balance is ₹${totalAvail.toFixed(2)} (Deposit: ₹${depBal}, Winning: ₹${winBal}). Please add money to your wallet.`
        );
        return;
      }

      const confirmBuy = confirm(`Confirm purchase of VIP ${tier.toUpperCase()} Pass for ₹${cost}? Funds will be deducted from your wallet.`);
      if (!confirmBuy) return;

      // Deduct cost: deposit first, then winning
      let newDep = depBal;
      let newWin = winBal;
      if (newDep >= cost) {
        newDep -= cost;
      } else {
        const rem = cost - newDep;
        newDep = 0;
        newWin -= rem;
      }

      const { error: wallErr } = await supabase
        .from('wallets')
        .update({ deposit_balance: newDep, winning_balance: newWin })
        .eq('user_id', session.user.id);
      if (wallErr) throw wallErr;

      // Log transaction
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'vip_purchase',
        wallet_type: depBal >= cost ? 'deposit' : 'mixed',
        amount: cost,
        status: 'completed',
        description: `Purchased VIP ${tier.toUpperCase()} Pass (30 Days)`,
      });

      // Update profile VIP status
      const expires = new Date();
      expires.setDate(expires.getDate() + 30);

      const { error: profErr } = await supabase.from('profiles').update({
        is_vip: true,
        vip_tier: tier,
        vip_expires_at: expires.toISOString(),
      }).eq('id', session.user.id);

      if (profErr) throw profErr;

      confetti();
      alert(`🎉 Congratulations! You are now a ${tier.toUpperCase()} VIP Member! ₹${cost} has been deducted from your wallet.`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to activate VIP');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
        {[
          { id: 'pvp', label: '1v1 PvP Arena', icon: Swords },
          { id: 'vip', label: 'VIP Gold Pass', icon: Crown },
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
              <span className="text-xs text-slate-400">Winner takes 90% pot • 10% platform fee</span>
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

      {/* --- TAB 2: VIP Gold Pass --- */}
      {activeTab === 'vip' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
          {/* Gold Pass */}
          <div className="bg-gradient-to-b from-[#151A23] to-[#0B0E14] border-2 border-[#FFB800] rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="px-2.5 py-0.5 bg-[#FFB800]/20 text-[#FFB800] rounded font-black text-[10px] uppercase">30 Days</span>
                <h3 className="text-xl font-black text-white mt-1">VIP GOLD PASS</h3>
              </div>
              <Crown className="text-[#FFB800]" size={32} />
            </div>
            <div className="text-3xl font-black text-[#FFB800]">₹49 <span className="text-xs text-slate-400 font-normal">/ month</span></div>

            <ul className="text-xs text-slate-300 space-y-2">
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Golden Crown Verified Badge on Profile</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Access to Daily VIP-Only Free Tournaments</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Priority 10-Minute UPI Withdrawals</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> 2x Daily Spin Reward Multipliers</li>
            </ul>

            <button
              onClick={() => handleBuyVip('gold', 49)}
              className="w-full py-3 bg-[#FFB800] hover:bg-[#FFA500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FFB800]/25"
            >
              {profile?.is_vip ? 'Renew VIP Gold (₹49)' : 'Activate VIP Gold (₹49)'}
            </button>
          </div>

          {/* Pro Pass */}
          <div className="bg-gradient-to-b from-[#151A23] to-[#0B0E14] border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="px-2.5 py-0.5 bg-purple-500/20 text-purple-400 rounded font-black text-[10px] uppercase">30 Days</span>
                <h3 className="text-xl font-black text-white mt-1">VIP PRO ELITE</h3>
              </div>
              <Crown className="text-purple-400" size={32} />
            </div>
            <div className="text-3xl font-black text-white">₹99 <span className="text-xs text-slate-400 font-normal">/ month</span></div>

            <ul className="text-xs text-slate-300 space-y-2">
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> All VIP Gold Perks Included</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> 0% Platform Fee on Custom PvP Challenges</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> Exclusive Discord & WhatsApp VIP Lounge</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-[#00E676]" /> 1 Free Weekly Custom Room Card</li>
            </ul>

            <button
              onClick={() => handleBuyVip('pro', 99)}
              className="w-full py-3 bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all"
            >
              {profile?.vip_tier === 'pro' ? 'Renew VIP Pro (₹99)' : 'Activate VIP Pro (₹99)'}
            </button>
          </div>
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

      {/* --- TAB 4: Daily Spin Wheel --- */}
      {activeTab === 'spin' && (
        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-8 max-w-sm mx-auto text-center space-y-6 shadow-2xl">
          <Gift className="text-[#FFB800] mx-auto" size={48} />
          <div>
            <h3 className="text-lg font-black text-white uppercase">Daily Lucky Spin</h3>
            <p className="text-xs text-slate-400 mt-1">Spin once every 24 hours to win ₹1 to ₹5 Bonus Cash!</p>
          </div>

          <div className="p-6 bg-[#0B0E14] rounded-full w-48 h-48 mx-auto flex items-center justify-center border-4 border-[#FF4D00] shadow-inner relative">
            <span className={`text-2xl font-black text-white ${spinning ? 'animate-spin' : ''}`}>
              {spinning ? '🎰' : '🎁'}
            </span>
          </div>

          {spinReward && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-bold rounded-xl">
              {spinReward}
            </div>
          )}

          <button
            onClick={handleSpinWheel}
            disabled={hasSpunToday || spinning}
            className="w-full py-3.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50"
          >
            {hasSpunToday ? 'Come Back Tomorrow' : spinning ? 'Spinning...' : 'Spin the Wheel Now'}
          </button>
        </div>
      )}
    </div>
  );
}
