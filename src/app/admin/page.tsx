"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert, RefreshCw, Check, X, ShieldX, Plus, Trophy, Award,
  AlertTriangle, Radio, Users, CheckCircle2, DollarSign, Calendar
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'deposits' | 'withdrawals' | 'declare' | 'bans'>('overview');
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({ profit: 14850, deposits: 0, pendingWith: 0, activeTourneys: 0 });
  const [loading, setLoading] = useState(true);

  // Create Tournament Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [tourneyForm, setTourneyForm] = useState({
    title: '',
    map_name: 'Bermuda',
    game_mode: 'Squad',
    entry_fee: '50',
    prize_pool: '2000',
    per_kill_reward: '25',
    max_slots: '48',
    match_time: '',
    is_vip_only: false,
    rules: 'Strict mobile only. Emulators, iPad, and script hacks are strictly banned.',
  });

  // Declare Results Modal
  const [showDeclareModal, setShowDeclareModal] = useState(false);
  const [selectedTourneyForResults, setSelectedTourneyForResults] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [declaring, setDeclaring] = useState(false);
  const [resultsData, setResultsData] = useState<{ [regId: string]: { kills: number; rank: number; winnings: number } }>({});

  // Room Update modal
  const [selectedTourney, setSelectedTourney] = useState<any>(null);
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [streamUrl, setStreamUrl] = useState('');

  // Ban tool
  const [banUid, setBanUid] = useState('');
  const [banReason, setBanReason] = useState('Third-party injection / Wallhack');

  const loadAdminData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/auth');
      return;
    }

    const { data: prof } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
    if (prof?.role !== 'admin' && prof?.role !== 'moderator') {
      alert('Access Denied: Only Admins can open this control center.');
      router.push('/');
      return;
    }

    const { data: tList } = await supabase.from('tournaments').select('*').order('created_at', { ascending: false });
    if (tList) setTournaments(tList);

    const { data: dList } = await supabase.from('deposits').select('*, profiles(in_game_name, free_fire_uid)').eq('status', 'pending').order('created_at', { ascending: false });
    if (dList) setDeposits(dList);

    const { data: wList } = await supabase.from('withdrawals').select('*, profiles(in_game_name, free_fire_uid)').eq('status', 'pending').order('is_vip_priority', { ascending: false }).order('created_at', { ascending: false });
    if (wList) setWithdrawals(wList);

    setMetrics({
      profit: 14850,
      deposits: dList ? dList.reduce((acc, d) => acc + Number(d.amount), 0) : 0,
      pendingWith: wList ? wList.reduce((acc, w) => acc + Number(w.amount), 0) : 0,
      activeTourneys: tList ? tList.filter(t => t.status === 'live' || t.status === 'upcoming').length : 0,
    });

    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // --- 1. Create Tournament Handler ---
  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tourneyForm.title || !tourneyForm.match_time) {
      alert('Please fill out the Tournament Title and Match Time.');
      return;
    }
    setCreating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from('tournaments').insert({
        title: tourneyForm.title,
        map_name: tourneyForm.map_name,
        game_mode: tourneyForm.game_mode,
        entry_fee: Number(tourneyForm.entry_fee) || 0,
        prize_pool: Number(tourneyForm.prize_pool) || 0,
        per_kill_reward: Number(tourneyForm.per_kill_reward) || 0,
        max_slots: Number(tourneyForm.max_slots) || 48,
        joined_slots: 0,
        status: 'upcoming',
        match_time: new Date(tourneyForm.match_time).toISOString(),
        is_vip_only: tourneyForm.is_vip_only,
        rules: tourneyForm.rules,
        created_by: session?.user.id,
      });

      if (error) throw error;

      alert(`✅ Tournament "${tourneyForm.title}" created successfully!`);
      setShowCreateModal(false);
      setTourneyForm({
        title: '',
        map_name: 'Bermuda',
        game_mode: 'Squad',
        entry_fee: '50',
        prize_pool: '2000',
        per_kill_reward: '25',
        max_slots: '48',
        match_time: '',
        is_vip_only: false,
        rules: 'Strict mobile only. Emulators, iPad, and script hacks are strictly banned.',
      });
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to create tournament');
    } finally {
      setCreating(false);
    }
  };

  // --- 2. Open Declare Results Modal ---
  const handleOpenDeclareResults = async (tourney: any) => {
    setSelectedTourneyForResults(tourney);
    setShowDeclareModal(true);
    setDeclaring(false);

    // Fetch joined players
    const { data: regs, error } = await supabase
      .from('tournament_registrations')
      .select('*, profiles(id, in_game_name, free_fire_uid)')
      .eq('tournament_id', tourney.id);

    if (error) {
      alert('Failed to load registered players: ' + error.message);
      return;
    }

    setRegistrations(regs || []);
    // Initialize resultsData state
    const initialData: { [id: string]: { kills: number; rank: number; winnings: number } } = {};
    (regs || []).forEach((r, idx) => {
      const defaultKills = r.kills || 0;
      const defaultRank = r.placement_rank || idx + 1;
      const perKill = Number(tourney.per_kill_reward) || 0;
      // Suggested rank prize
      let rankPrize = 0;
      if (defaultRank === 1) rankPrize = Number(tourney.prize_pool) * 0.40;
      else if (defaultRank === 2) rankPrize = Number(tourney.prize_pool) * 0.20;
      else if (defaultRank === 3) rankPrize = Number(tourney.prize_pool) * 0.10;

      const calcWinnings = r.winning_cash_earned || (defaultKills * perKill + rankPrize);
      initialData[r.id] = {
        kills: defaultKills,
        rank: defaultRank,
        winnings: Math.round(calcWinnings),
      };
    });
    setResultsData(initialData);
  };

  // --- 3. Submit Results & Auto-Credit Winnings ---
  const handleConfirmDeclareResults = async () => {
    if (!selectedTourneyForResults) return;
    if (registrations.length === 0) {
      alert('No players registered for this match to declare results.');
      return;
    }

    const confirmSubmit = confirm(
      `Confirm result declaration for "${selectedTourneyForResults.title}"?
All calculated winnings will be credited directly to players' Winning Cash balances!`
    );
    if (!confirmSubmit) return;

    setDeclaring(true);
    try {
      for (const reg of registrations) {
        const res = resultsData[reg.id] || { kills: 0, rank: 99, winnings: 0 };
        const winAmount = Number(res.winnings) || 0;

        // 1. Update registration record
        await supabase
          .from('tournament_registrations')
          .update({
            kills: Number(res.kills) || 0,
            placement_rank: Number(res.rank) || null,
            winning_cash_earned: winAmount,
            status: 'played',
          })
          .eq('id', reg.id);

        // 2. If player earned winnings, credit their wallet
        if (winAmount > 0) {
          const { data: wall } = await supabase
            .from('wallets')
            .select('*')
            .eq('user_id', reg.user_id)
            .single();

          if (wall) {
            await supabase
              .from('wallets')
              .update({
                winning_balance: Number(wall.winning_balance) + winAmount,
              })
              .eq('user_id', reg.user_id);
          }

          // 3. Insert transaction log
          await supabase.from('transactions').insert({
            user_id: reg.user_id,
            type: 'match_winning',
            wallet_type: 'winning',
            amount: winAmount,
            status: 'completed',
            description: `Prize for ${selectedTourneyForResults.title} (Rank #${res.rank}, ${res.kills} Kills)`,
            reference_id: selectedTourneyForResults.id,
          });
        }
      }

      // 4. Update tournament status to completed
      await supabase
        .from('tournaments')
        .update({ status: 'completed' })
        .eq('id', selectedTourneyForResults.id);

      confetti();
      alert(`🎉 Results successfully declared! All winnings credited to player wallets.`);
      setShowDeclareModal(false);
      setSelectedTourneyForResults(null);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to distribute winnings');
    } finally {
      setDeclaring(false);
    }
  };

  // --- 4. Cancel Match & Auto-Refund ---
  const handleCancelAndRefund = async (t: any) => {
    const confirmCancel = confirm(`Are you sure you want to CANCEL "${t.title}" and AUTO-REFUND all joined players?`);
    if (!confirmCancel) return;

    try {
      const { data: regs } = await supabase.from('tournament_registrations').select('*').eq('tournament_id', t.id);
      if (regs && regs.length > 0) {
        for (const reg of regs) {
          if (reg.status !== 'refunded') {
            // Refund entry fee to user's deposit balance
            const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', reg.user_id).single();
            if (wall) {
              await supabase.from('wallets').update({
                deposit_balance: Number(wall.deposit_balance) + Number(t.entry_fee)
              }).eq('user_id', reg.user_id);
            }

            await supabase.from('transactions').insert({
              user_id: reg.user_id,
              type: 'refund',
              wallet_type: 'deposit',
              amount: t.entry_fee,
              status: 'refunded',
              description: `Match Cancelled Refund: ${t.title}`,
              reference_id: t.id,
            });

            await supabase.from('tournament_registrations').update({ status: 'refunded' }).eq('id', reg.id);
          }
        }
      }

      await supabase.from('tournaments').update({ status: 'cancelled' }).eq('id', t.id);
      alert(`Match cancelled. All joined players refunded ₹${t.entry_fee} entry fee.`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel match');
    }
  };

  // --- 5. Deposits Approval & Rejection ---
  const approveDeposit = async (dep: any) => {
    try {
      await supabase.from('deposits').update({ status: 'approved' }).eq('id', dep.id);

      const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', dep.user_id).single();
      if (wall) {
        await supabase.from('wallets').update({
          deposit_balance: Number(wall.deposit_balance) + Number(dep.amount)
        }).eq('user_id', dep.user_id);
      }

      await supabase.from('transactions').insert({
        user_id: dep.user_id,
        type: 'deposit',
        wallet_type: 'deposit',
        amount: dep.amount,
        status: 'completed',
        description: `UPI Deposit Approved (UTR: ${dep.utr_number})`,
      });

      alert(`Approved ₹${dep.amount} for ${dep.profiles?.in_game_name}!`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to approve deposit');
    }
  };

  const rejectDeposit = async (depId: string) => {
    await supabase.from('deposits').update({ status: 'rejected' }).eq('id', depId);
    alert('Deposit rejected.');
    loadAdminData();
  };

  // --- 6. Withdrawals Paid & Rejection with Refund ---
  const markWithdrawalPaid = async (wId: string) => {
    await supabase.from('withdrawals').update({ status: 'paid' }).eq('id', wId);
    alert('Withdrawal marked as Paid & transferred.');
    loadAdminData();
  };

  const rejectWithdrawal = async (withRow: any) => {
    const confirmReject = confirm(`Reject withdrawal of ₹${withRow.amount}? This will refund the ₹${withRow.amount} back to the player's Winning Cash.`);
    if (!confirmReject) return;

    try {
      // 1. Mark status rejected
      await supabase.from('withdrawals').update({ status: 'rejected' }).eq('id', withRow.id);

      // 2. Refund winning_balance
      const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', withRow.user_id).single();
      if (wall) {
        await supabase.from('wallets').update({
          winning_balance: Number(wall.winning_balance) + Number(withRow.amount)
        }).eq('user_id', withRow.user_id);
      }

      // 3. Log refund transaction
      await supabase.from('transactions').insert({
        user_id: withRow.user_id,
        type: 'refund',
        wallet_type: 'winning',
        amount: withRow.amount,
        status: 'completed',
        description: `Withdrawal Rejected - ₹${withRow.amount} Refunded to Winning Cash`,
      });

      alert(`Withdrawal rejected. ₹${withRow.amount} refunded to player's wallet.`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to reject withdrawal');
    }
  };

  // --- 7. Room Credentials Update ---
  const updateRoomCreds = async () => {
    if (!selectedTourney) return;
    try {
      await supabase.from('tournaments').update({
        room_id: roomId,
        room_password: roomPassword,
        youtube_live_url: streamUrl || null,
        status: 'live',
        room_unlocked_at: new Date().toISOString(),
      }).eq('id', selectedTourney.id);

      alert('Room credentials broadcast live to all joined players!');
      setSelectedTourney(null);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update room');
    }
  };

  // --- 8. Permanent UID Ban ---
  const handleExecuteBan = async () => {
    if (!banUid) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from('uid_blacklist').insert({
        free_fire_uid: banUid,
        reason: banReason,
        banned_by: session?.user.id,
      });

      alert(`Free Fire UID ${banUid} permanently blacklisted across database!`);
      setBanUid('');
    } catch (err: any) {
      alert(err.message || 'Ban execution failed');
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Admin Control Center...</div>;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="text-red-400" />
          <h1 className="font-black text-lg text-white">FIRE ARENA ADMIN CONTROL CENTER</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3.5 py-2 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl flex items-center gap-1.5 shadow-lg shadow-[#FF4D00]/25 transition-all"
          >
            <Plus size={16} /> Create Tournament
          </button>
          <span className="px-3 py-1 bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-bold rounded-lg">
            Live Operational
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Live Tournaments</span>
          <span className="text-xl font-black text-[#FFB800] mt-1 block">{metrics.activeTourneys}</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Pending Deposits</span>
          <span className="text-xl font-black text-white mt-1 block">₹{metrics.deposits} ({deposits.length})</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-[#FF4D00]/30">
          <span className="text-[10px] text-[#FF4D00] uppercase font-bold block">Pending Withdrawals</span>
          <span className="text-xl font-black text-[#FF4D00] mt-1 block">₹{metrics.pendingWith} ({withdrawals.length})</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Est. Net Profit</span>
          <span className="text-xl font-black text-[#00E676] mt-1 block">₹{metrics.profit}</span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
        {[
          { id: 'overview', label: `Tournaments (${tournaments.length})` },
          { id: 'deposits', label: `Pending UPI Deposits (${deposits.length})` },
          { id: 'withdrawals', label: `Pending Withdrawals (${withdrawals.length})` },
          { id: 'bans', label: 'Permanent UID Blacklist' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* --- Tab 1: Tournaments Queue --- */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Managed Tournaments</h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-3 py-1.5 bg-[#FF4D00]/20 hover:bg-[#FF4D00]/30 text-[#FF4D00] border border-[#FF4D00]/40 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Plus size={14} /> + New Tournament
            </button>
          </div>

          <div className="bg-[#151A23] border border-white/5 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-[#0B0E14] text-slate-400 uppercase font-bold border-b border-white/5">
                <tr>
                  <th className="p-3">Title & Map</th>
                  <th className="p-3">Slots</th>
                  <th className="p-3">Entry / Prize</th>
                  <th className="p-3">Room Credentials</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {tournaments.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="p-3">
                      <div className="font-bold text-white">{t.title}</div>
                      <div className="text-[10px] text-slate-400">{t.map_name} • {t.game_mode}</div>
                    </td>
                    <td className="p-3 font-semibold text-slate-200">{t.joined_slots}/{t.max_slots}</td>
                    <td className="p-3">
                      <span className="text-white font-bold">₹{t.entry_fee}</span> / <span className="text-[#00E676] font-bold">₹{t.prize_pool}</span>
                      <div className="text-[10px] text-[#FFB800]">Kill: ₹{t.per_kill_reward}</div>
                    </td>
                    <td className="p-3 font-mono text-[11px]">
                      {t.room_id ? (
                        <span className="text-green-400">ID: {t.room_id} | Pass: {t.room_password}</span>
                      ) : (
                        <span className="text-slate-500">Not Released</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        t.status === 'live' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                        t.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                        t.status === 'cancelled' ? 'bg-slate-700 text-slate-400' : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => { setSelectedTourney(t); setRoomId(t.room_id || ''); setRoomPassword(t.room_password || ''); setStreamUrl(t.youtube_live_url || ''); }}
                        className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold"
                      >
                        Room
                      </button>
                      <button
                        onClick={() => handleOpenDeclareResults(t)}
                        className="px-2.5 py-1 bg-[#FFB800] hover:bg-[#FFA500] text-black rounded-lg text-[10px] font-bold"
                      >
                        Declare Results
                      </button>
                      {t.status !== 'completed' && t.status !== 'cancelled' && (
                        <button
                          onClick={() => handleCancelAndRefund(t)}
                          className="px-2 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-[10px] font-bold"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- Tab 2: Deposits Queue --- */}
      {activeTab === 'deposits' && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-[#0B0E14] text-slate-400 uppercase font-bold border-b border-white/5">
              <tr>
                <th className="p-3">Player</th>
                <th className="p-3">Amount</th>
                <th className="p-3">12-Digit UTR</th>
                <th className="p-3">Time</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {deposits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">No pending UPI deposits.</td>
                </tr>
              ) : (
                deposits.map((dep) => (
                  <tr key={dep.id}>
                    <td className="p-3">
                      <div className="font-bold text-white">{dep.profiles?.in_game_name || 'Player'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">UID: {dep.profiles?.free_fire_uid || 'N/A'}</div>
                    </td>
                    <td className="p-3 font-black text-white text-sm">₹{dep.amount}</td>
                    <td className="p-3 font-mono font-bold text-[#FFB800] tracking-wider">{dep.utr_number}</td>
                    <td className="p-3 text-[10px] text-slate-400">{new Date(dep.created_at).toLocaleTimeString()}</td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => approveDeposit(dep)}
                        className="px-3 py-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg text-[10px] font-bold"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => rejectDeposit(dep.id)}
                        className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-[10px] font-bold"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* --- Tab 3: Withdrawals Queue --- */}
      {activeTab === 'withdrawals' && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-[#0B0E14] text-slate-400 uppercase font-bold border-b border-white/5">
              <tr>
                <th className="p-3">Player</th>
                <th className="p-3">Amount</th>
                <th className="p-3">UPI ID</th>
                <th className="p-3">VIP Priority</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {withdrawals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">No pending withdrawal requests.</td>
                </tr>
              ) : (
                withdrawals.map((w) => (
                  <tr key={w.id} className={w.is_vip_priority ? 'bg-[#FFB800]/5' : ''}>
                    <td className="p-3">
                      <div className="font-bold text-white">{w.profiles?.in_game_name || 'Player'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">UID: {w.profiles?.free_fire_uid || 'N/A'}</div>
                    </td>
                    <td className="p-3 font-black text-[#00E676] text-sm">₹{w.amount}</td>
                    <td className="p-3 font-mono font-bold text-white">{w.upi_id}</td>
                    <td className="p-3">
                      {w.is_vip_priority ? (
                        <span className="px-2 py-0.5 bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/40 rounded font-black text-[10px] uppercase">
                          VIP Priority ⚡
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[10px]">Standard</span>
                      )}
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => markWithdrawalPaid(w.id)}
                        className="px-3 py-1 bg-green-500 hover:bg-green-600 text-black font-black rounded-lg text-[10px]"
                      >
                        Mark Paid
                      </button>
                      <button
                        onClick={() => rejectWithdrawal(w)}
                        className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-[10px] font-bold"
                      >
                        Reject & Refund
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* --- Tab 4: Bans & Blacklist --- */}
      {activeTab === 'bans' && (
        <div className="bg-[#151A23] border border-white/5 rounded-2xl p-6 space-y-4 max-w-lg">
          <div className="flex items-center gap-2 text-red-400">
            <ShieldX size={20} />
            <h3 className="font-bold text-white text-sm uppercase">Permanent Free Fire UID Blacklist</h3>
          </div>
          <p className="text-xs text-slate-400">
            Blacklisting a UID permanently prevents anyone from creating an account or updating their profile with this Free Fire UID across the entire database.
          </p>

          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Free Fire UID to Ban</label>
              <input
                type="text"
                placeholder="e.g. 1892837482"
                value={banUid}
                onChange={(e) => setBanUid(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-red-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Ban Reason</label>
              <input
                type="text"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-red-500 outline-none"
              />
            </div>
            <button
              onClick={handleExecuteBan}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase rounded-xl transition-all shadow-lg shadow-red-600/30"
            >
              Permanently Blacklist UID
            </button>
          </div>
        </div>
      )}

      {/* --- MODAL 1: Create Tournament Modal --- */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreateTournament} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-black text-white text-base uppercase flex items-center gap-2">
                <Trophy className="text-[#FF4D00]" size={18} /> + Create New Tournament
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Tournament Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bermuda Squad Championship #105"
                  value={tourneyForm.title}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, title: e.target.value })}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Map Name</label>
                  <select
                    value={tourneyForm.map_name}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, map_name: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  >
                    {['Bermuda', 'Kalahari', 'Purgatory', 'Alpine', 'Nexterra'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Game Mode</label>
                  <select
                    value={tourneyForm.game_mode}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, game_mode: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  >
                    {['Solo', 'Duo', 'Squad', 'Clash Squad 1v1', 'Clash Squad 4v4', 'Lone Wolf'].map((mode) => (
                      <option key={mode} value={mode}>{mode}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Entry Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={tourneyForm.entry_fee}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, entry_fee: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Prize Pool (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={tourneyForm.prize_pool}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, prize_pool: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Per Kill (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={tourneyForm.per_kill_reward}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, per_kill_reward: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Max Slots</label>
                  <input
                    type="number"
                    min="2"
                    max="100"
                    required
                    value={tourneyForm.max_slots}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, max_slots: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Match Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={tourneyForm.match_time}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, match_time: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="vip_only"
                  checked={tourneyForm.is_vip_only}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, is_vip_only: e.target.checked })}
                  className="rounded border-white/20 bg-[#0B0E14] text-[#FF4D00]"
                />
                <label htmlFor="vip_only" className="text-xs text-slate-300 font-bold">VIP Only Tournament (Requires Golden Pass)</label>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-1/3 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="w-2/3 py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Publish Tournament Live'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- MODAL 2: Declare Results & Distribute Winnings Modal --- */}
      {showDeclareModal && selectedTourneyForResults && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-2xl w-full space-y-4 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <h3 className="font-black text-white text-base uppercase flex items-center gap-2">
                  <Award className="text-[#FFB800]" size={18} /> Declare Results: {selectedTourneyForResults.title}
                </h3>
                <span className="text-[11px] text-slate-400">
                  Per Kill: ₹{selectedTourneyForResults.per_kill_reward} | Total Prize: ₹{selectedTourneyForResults.prize_pool}
                </span>
              </div>
              <button type="button" onClick={() => setShowDeclareModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {registrations.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No players have registered for this tournament yet.
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-300">
                  Enter final Kills and Placement Rank for each player. Winnings are automatically calculated and will be directly credited to each player's <strong className="text-[#00E676]">Winning Cash</strong>.
                </p>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {registrations.map((reg) => {
                    const currentData = resultsData[reg.id] || { kills: 0, rank: 1, winnings: 0 };
                    return (
                      <div key={reg.id} className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {reg.profiles?.in_game_name || 'Player'}
                            {reg.slot_number && <span className="text-[10px] text-slate-400 font-mono">Slot #{reg.slot_number}</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">UID: {reg.profiles?.free_fire_uid || 'N/A'}</div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Rank</span>
                            <input
                              type="number"
                              min="1"
                              value={currentData.rank}
                              onChange={(e) => {
                                const newRank = Number(e.target.value);
                                const perKill = Number(selectedTourneyForResults.per_kill_reward) || 0;
                                let rankBonus = 0;
                                if (newRank === 1) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.40;
                                else if (newRank === 2) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.20;
                                else if (newRank === 3) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.10;
                                const total = currentData.kills * perKill + rankBonus;
                                setResultsData({
                                  ...resultsData,
                                  [reg.id]: { ...currentData, rank: newRank, winnings: Math.round(total) },
                                });
                              }}
                              className="w-14 bg-[#151A23] border border-white/10 rounded-lg px-2 py-1 text-center text-xs text-white"
                            />
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Kills</span>
                            <input
                              type="number"
                              min="0"
                              value={currentData.kills}
                              onChange={(e) => {
                                const newKills = Number(e.target.value);
                                const perKill = Number(selectedTourneyForResults.per_kill_reward) || 0;
                                let rankBonus = 0;
                                if (currentData.rank === 1) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.40;
                                else if (currentData.rank === 2) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.20;
                                else if (currentData.rank === 3) rankBonus = Number(selectedTourneyForResults.prize_pool) * 0.10;
                                const total = newKills * perKill + rankBonus;
                                setResultsData({
                                  ...resultsData,
                                  [reg.id]: { ...currentData, kills: newKills, winnings: Math.round(total) },
                                });
                              }}
                              className="w-14 bg-[#151A23] border border-white/10 rounded-lg px-2 py-1 text-center text-xs text-white"
                            />
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Winning Cash (₹)</span>
                            <input
                              type="number"
                              min="0"
                              value={currentData.winnings}
                              onChange={(e) => {
                                setResultsData({
                                  ...resultsData,
                                  [reg.id]: { ...currentData, winnings: Number(e.target.value) },
                                });
                              }}
                              className="w-20 bg-[#151A23] border border-[#00E676]/40 rounded-lg px-2 py-1 text-center text-xs font-bold text-[#00E676]"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowDeclareModal(false)}
                    className="w-1/3 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={declaring}
                    onClick={handleConfirmDeclareResults}
                    className="w-2/3 py-2.5 bg-[#00E676] hover:bg-[#00c868] text-black rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#00E676]/25 disabled:opacity-50"
                  >
                    <Award size={16} /> {declaring ? 'Crediting Wallets...' : 'Confirm & Distribute Winnings'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- MODAL 3: Update Room Credentials Modal --- */}
      {selectedTourney && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-white text-sm uppercase">Update Room: {selectedTourney.title}</h3>
              <button onClick={() => setSelectedTourney(null)} className="text-slate-400 hover:text-white">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Custom Room ID</label>
                <input
                  type="text"
                  placeholder="e.g. 7483921"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Room Password</label>
                <input
                  type="text"
                  placeholder="e.g. 1234"
                  value={roomPassword}
                  onChange={(e) => setRoomPassword(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">YouTube Live Embed URL (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. https://www.youtube.com/embed/..."
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FF4D00]"
                />
              </div>
              <button
                onClick={updateRoomCreds}
                className="w-full py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl transition-all"
              >
                Broadcast Credentials Live
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
