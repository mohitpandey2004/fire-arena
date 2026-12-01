"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert, RefreshCw, Check, X, ShieldX, Plus, Trophy, Award,
  Users, DollarSign, Calendar, Edit, Trash2, Settings, Coins
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'settings' | 'players' | 'deposits' | 'withdrawals' | 'bans'>('overview');
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [playersList, setPlayersList] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({ profit: 14850, deposits: 0, pendingWith: 0, activeTourneys: 0 });
  const [loading, setLoading] = useState(true);

  // Platform Settings State
  const [platformSettings, setPlatformSettings] = useState({
    admin_upi: '8102584930@pthdfc',
    admin_qr_url: '',
    whatsapp_group_url: 'https://chat.whatsapp.com/EjRnYCFsUYyJIgJtE7LWuv?s=cl&p=a&iam=2',
    ticker_text: '🏆 Mohit won 5005',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Create / Edit Tournament Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTourneyId, setEditingTourneyId] = useState<string | null>(null);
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

  // Edit Player Balance Modal
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);
  const [showCoinModal, setShowCoinModal] = useState(false);
  const [coinForm, setCoinForm] = useState({
    deposit_balance: '0',
    winning_balance: '0',
    bonus_balance: '0',
  });
  const [updatingCoins, setUpdatingCoins] = useState(false);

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
    try {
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

      // 1. Tournaments
      const { data: tList } = await supabase.from('tournaments').select('*').order('created_at', { ascending: false });
      if (tList) setTournaments(tList);

      // 2. Deposits
      const { data: dList } = await supabase.from('deposits').select('*, profiles(in_game_name, free_fire_uid)').eq('status', 'pending').order('created_at', { ascending: false });
      if (dList) setDeposits(dList);

      // 3. Withdrawals
      const { data: wList } = await supabase.from('withdrawals').select('*, profiles(in_game_name, free_fire_uid)').eq('status', 'pending').order('is_vip_priority', { ascending: false }).order('created_at', { ascending: false });
      if (wList) setWithdrawals(wList);

      // 4. Platform Settings
      const { data: pSettings } = await supabase.from('platform_settings').select('*').eq('id', 'global').maybeSingle();
      if (pSettings) {
        setPlatformSettings({
          admin_upi: pSettings.admin_upi || pSettings.upi_id || '8102584930@pthdfc',
          admin_qr_url: pSettings.admin_qr_url || pSettings.qr_code_url || '',
          whatsapp_group_url: pSettings.whatsapp_group_url || 'https://chat.whatsapp.com/EjRnYCFsUYyJIgJtE7LWuv?s=cl&p=a&iam=2',
          ticker_text: pSettings.ticker_text || '🏆 Mohit won 5005',
        });
      }

      // 5. Players with Wallets
      const { data: pList } = await supabase.from('profiles').select('*, wallets(*)').order('created_at', { ascending: false });
      if (pList) setPlayersList(pList);

      // 6. Metrics
      setMetrics({
        profit: 14850,
        deposits: dList ? dList.reduce((acc, d) => acc + Number(d.amount), 0) : 0,
        pendingWith: wList ? wList.reduce((acc, w) => acc + Number(w.amount), 0) : 0,
        activeTourneys: tList ? tList.filter(t => t.status === 'live' || t.status === 'upcoming').length : 0,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // --- QR PHOTO FILE UPLOAD HANDLER ---
  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Please choose a QR image under 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Compress for rapid loading and instant database sync
        const canvas = document.createElement("canvas");
        const maxDim = 600;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setPlatformSettings((prev) => ({ ...prev, admin_qr_url: dataUrl }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // --- SAVE PLATFORM SETTINGS ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const { error } = await supabase.from('platform_settings').upsert({
        id: 'global',
        admin_upi: platformSettings.admin_upi.trim(),
        admin_qr_url: platformSettings.admin_qr_url.trim(),
        whatsapp_group_url: platformSettings.whatsapp_group_url.trim(),
        ticker_text: platformSettings.ticker_text.trim(),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      alert('✅ Settings Saved! UPI ID, QR Code, WhatsApp Link & Live Marquee are now updated live for all players.');
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  // --- CREATE OR EDIT TOURNAMENT ---
  const handleOpenCreateModal = () => {
    setEditingTourneyId(null);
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
    setShowCreateModal(true);
  };

  const handleOpenEditModal = (t: any) => {
    setEditingTourneyId(t.id);
    let formattedTime = '';
    if (t.match_time) {
      try {
        const d = new Date(t.match_time);
        formattedTime = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      } catch (err) {
        formattedTime = '';
      }
    }

    setTourneyForm({
      title: t.title || '',
      map_name: t.map_name || 'Bermuda',
      game_mode: t.game_mode || 'Squad',
      entry_fee: String(t.entry_fee || '0'),
      prize_pool: String(t.prize_pool || '0'),
      per_kill_reward: String(t.per_kill_reward || '0'),
      max_slots: String(t.max_slots || '48'),
      match_time: formattedTime,
      is_vip_only: !!t.is_vip_only,
      rules: t.rules || 'Strict mobile only.',
    });
    setShowCreateModal(true);
  };

  const handleSaveTourney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tourneyForm.title || !tourneyForm.match_time) {
      alert('Please fill out Title and Match Time.');
      return;
    }
    setCreating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (editingTourneyId) {
        const { error } = await supabase.from('tournaments').update({
          title: tourneyForm.title,
          map_name: tourneyForm.map_name,
          game_mode: tourneyForm.game_mode,
          entry_fee: Number(tourneyForm.entry_fee) || 0,
          prize_pool: Number(tourneyForm.prize_pool) || 0,
          per_kill_reward: Number(tourneyForm.per_kill_reward) || 0,
          max_slots: Number(tourneyForm.max_slots) || 48,
          match_time: new Date(tourneyForm.match_time).toISOString(),
          is_vip_only: tourneyForm.is_vip_only,
          rules: tourneyForm.rules,
        }).eq('id', editingTourneyId);
        if (error) throw error;
        alert('✅ Tournament updated successfully!');
      } else {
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
        alert('✅ Tournament created successfully!');
      }
      setShowCreateModal(false);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    } finally {
      setCreating(false);
    }
  };

  // --- DELETE TOURNAMENT ---
  const handleDeleteTourney = async (t: any) => {
    const confirmDelete = confirm(`Are you sure you want to permanently DELETE "${t.title}" from Supabase?`);
    if (!confirmDelete) return;

    try {
      const { error } = await supabase.from('tournaments').delete().eq('id', t.id);
      if (error) throw error;
      alert(`🗑️ Tournament "${t.title}" deleted.`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete tournament');
    }
  };

  // --- EDIT PLAYER BALANCE / COINS ---
  const handleOpenCoinModal = (p: any) => {
    setSelectedPlayer(p);
    const w = Array.isArray(p.wallets) ? p.wallets[0] : p.wallets;
    setCoinForm({
      deposit_balance: String(w?.deposit_balance || '0'),
      winning_balance: String(w?.winning_balance || '0'),
      bonus_balance: String(w?.bonus_balance || '0'),
    });
    setShowCoinModal(true);
  };

  const handleSaveCoins = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayer) return;
    setUpdatingCoins(true);
    try {
      const { error } = await supabase.from('wallets').upsert({
        user_id: selectedPlayer.id,
        deposit_balance: Number(coinForm.deposit_balance),
        winning_balance: Number(coinForm.winning_balance),
        bonus_balance: Number(coinForm.bonus_balance),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;

      alert(`✅ Wallet balance for ${selectedPlayer.in_game_name || selectedPlayer.email} updated successfully!`);
      setShowCoinModal(false);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update coins');
    } finally {
      setUpdatingCoins(false);
    }
  };

  // --- CANCEL & AUTO-REFUND ---
  const handleCancelAndRefund = async (t: any) => {
    const confirmCancel = confirm(`Are you sure you want to CANCEL "${t.title}" and AUTO-REFUND all joined players?`);
    if (!confirmCancel) return;

    try {
      const { data: regs } = await supabase.from('tournament_registrations').select('*').eq('tournament_id', t.id);
      if (regs && regs.length > 0) {
        for (const reg of regs) {
          if (reg.status !== 'refunded') {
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

  // --- DEPOSIT APPROVAL / REJECT ---
  const handleDepositAction = async (dep: any, action: 'approve' | 'reject') => {
    try {
      if (action === 'approve') {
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

        alert(`✅ Approved ₹${dep.amount} for ${dep.profiles?.in_game_name || 'Player'}!`);
      } else {
        await supabase.from('deposits').update({ status: 'rejected' }).eq('id', dep.id);
        alert('❌ Deposit rejected.');
      }
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  // --- WITHDRAWAL APPROVAL / REJECT ---
  const handleWithdrawalAction = async (w: any, action: 'paid' | 'reject') => {
    try {
      if (action === 'paid') {
        await supabase.from('withdrawals').update({ status: 'paid' }).eq('id', w.id);
        await supabase.from('transactions').insert({
          user_id: w.user_id,
          type: 'withdrawal',
          wallet_type: 'winning',
          amount: w.amount,
          status: 'completed',
          description: `UPI Withdrawal Sent to Account: ₹${w.amount}`,
          reference_id: w.id,
        });
        alert(`✅ Withdrawal of ₹${w.amount} marked as Paid!`);
      } else {
        const confirmReject = confirm(`Reject withdrawal of ₹${w.amount}? This will refund ₹${w.amount} back to player's Winning Cash.`);
        if (!confirmReject) return;

        await supabase.from('withdrawals').update({ status: 'rejected' }).eq('id', w.id);
        const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', w.user_id).single();
        if (wall) {
          await supabase.from('wallets').update({
            winning_balance: Number(wall.winning_balance) + Number(w.amount)
          }).eq('user_id', w.user_id);
        }

        await supabase.from('transactions').insert({
          user_id: w.user_id,
          type: 'refund',
          wallet_type: 'winning',
          amount: w.amount,
          status: 'refunded',
          description: `Withdrawal Rejected & Refunded: ₹${w.amount}`,
        });
        alert(`❌ Withdrawal rejected and ₹${w.amount} refunded to player wallet.`);
      }
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  // --- ROOM CREDENTIALS BROADCAST ---
  const handleUpdateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTourney) return;
    try {
      const { error } = await supabase.from('tournaments').update({
        room_id: roomId,
        room_password: roomPassword,
        youtube_live_url: streamUrl || null,
        status: 'live',
        room_unlocked_at: new Date().toISOString(),
      }).eq('id', selectedTourney.id);

      if (error) throw error;
      alert('Room credentials broadcast live to all joined players!');
      setSelectedTourney(null);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Update failed');
    }
  };

  // --- DECLARE RESULTS ---
  const handleOpenDeclareResults = async (t: any) => {
    setSelectedTourneyForResults(t);
    const { data: regs } = await supabase
      .from('tournament_registrations')
      .select('*, profiles(in_game_name, free_fire_uid, email)')
      .eq('tournament_id', t.id);

    if (regs) {
      setRegistrations(regs);
      const init: any = {};
      regs.forEach((r, idx) => {
        const defaultKills = r.kills || 0;
        const defaultRank = r.placement_rank || idx + 1;
        const perKill = Number(t.per_kill_reward) || 0;
        let rankPrize = 0;
        if (defaultRank === 1) rankPrize = Number(t.prize_pool) * 0.40;
        else if (defaultRank === 2) rankPrize = Number(t.prize_pool) * 0.20;
        else if (defaultRank === 3) rankPrize = Number(t.prize_pool) * 0.10;

        const calcWinnings = r.winning_cash_earned || (defaultKills * perKill + rankPrize);
        init[r.id] = { kills: defaultKills, rank: defaultRank, winnings: Math.round(calcWinnings) };
      });
      setResultsData(init);
    }
    setShowDeclareModal(true);
  };

  const handleResultChange = (regId: string, field: 'kills' | 'rank' | 'winnings', value: number) => {
    setResultsData(prev => {
      const current = prev[regId] || { kills: 0, rank: 0, winnings: 0 };
      const updated = { ...current, [field]: value };
      if (field !== 'winnings') {
        const perKill = Number(selectedTourneyForResults?.per_kill_reward) || 0;
        let rankPrize = 0;
        if (updated.rank === 1) rankPrize = Number(selectedTourneyForResults?.prize_pool) * 0.40;
        else if (updated.rank === 2) rankPrize = Number(selectedTourneyForResults?.prize_pool) * 0.20;
        else if (updated.rank === 3) rankPrize = Number(selectedTourneyForResults?.prize_pool) * 0.10;
        updated.winnings = Math.round(updated.kills * perKill + rankPrize);
      }
      return { ...prev, [regId]: updated };
    });
  };

  const handleConfirmDeclareResults = async () => {
    if (!selectedTourneyForResults) return;
    setDeclaring(true);
    try {
      for (const reg of registrations) {
        const res = resultsData[reg.id] || { kills: 0, rank: 99, winnings: 0 };
        const winAmount = Number(res.winnings) || 0;

        await supabase.from('tournament_registrations').update({
          kills: res.kills,
          placement_rank: res.rank,
          winning_cash_earned: winAmount,
          status: 'played',
        }).eq('id', reg.id);

        if (winAmount > 0) {
          const { data: wall } = await supabase.from('wallets').select('*').eq('user_id', reg.user_id).single();
          if (wall) {
            await supabase.from('wallets').update({
              winning_balance: Number(wall.winning_balance) + winAmount
            }).eq('user_id', reg.user_id);
          }

          await supabase.from('transactions').insert({
            user_id: reg.user_id,
            type: 'match_winning',
            wallet_type: 'winning',
            amount: winAmount,
            status: 'completed',
            description: `Match Winning Reward: ${selectedTourneyForResults.title} (Rank #${res.rank}, ${res.kills} Kills)`,
            reference_id: selectedTourneyForResults.id,
          });
        }
      }

      await supabase.from('tournaments').update({ status: 'completed' }).eq('id', selectedTourneyForResults.id);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      alert(`🎉 Results Declared! All player ranks, kills, and Winning Cash credited successfully!`);
      setShowDeclareModal(false);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to declare results');
    } finally {
      setDeclaring(false);
    }
  };

  // --- UID BLACKLIST ---
  const handleBanUid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banUid.trim()) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from('uid_blacklist').insert({
        free_fire_uid: banUid.trim(),
        banned_by: session?.user.id,
        reason: banReason,
      });
      if (error) throw error;
      alert(`🚫 Free Fire UID ${banUid} permanently blacklisted across Fire Arena!`);
      setBanUid('');
    } catch (err: any) {
      alert(err.message || 'Failed to blacklist UID');
    }
  };

  if (loading) return <div className="text-center py-20 text-slate-400">Loading Pro Admin Center...</div>;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#151A23] border border-white/10 rounded-3xl p-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-500 shadow-lg">
            <ShieldAlert size={24} />
          </div>
          <div>
            <h1 className="text-lg font-black text-white uppercase tracking-wider">Fire Arena Admin Control Center</h1>
            <p className="text-xs text-slate-400">Manage Matches, UPI Payments, Coins, and Platform Settings</p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={handleOpenCreateModal}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-[#FF4D00]/25 transition-all"
          >
            <Plus size={16} /> Create Tournament
          </button>
          <button
            onClick={loadAdminData}
            className="p-2.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl border border-white/10 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Live Tournaments</span>
          <span className="text-2xl font-black text-white mt-1 block">{metrics.activeTourneys}</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Pending Deposits</span>
          <span className="text-2xl font-black text-[#FFB800] mt-1 block">₹{metrics.deposits} ({deposits.length})</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Pending Withdrawals</span>
          <span className="text-2xl font-black text-[#FF4D00] mt-1 block">₹{metrics.pendingWith} ({withdrawals.length})</span>
        </div>
        <div className="bg-[#151A23] p-4 rounded-2xl border border-white/5">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Registered Players</span>
          <span className="text-2xl font-black text-[#00E676] mt-1 block">{playersList.length} Players</span>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap transition-all ${
            activeTab === 'overview' ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25' : 'bg-[#151A23] text-slate-400 hover:text-white'
          }`}
        >
          <Trophy size={14} /> Tournaments ({tournaments.length})
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap transition-all ${
            activeTab === 'settings' ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25' : 'bg-[#151A23] text-slate-400 hover:text-white'
          }`}
        >
          <Settings size={14} /> App Settings (UPI / Ticker)
        </button>

        <button
          onClick={() => setActiveTab('players')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap transition-all ${
            activeTab === 'players' ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25' : 'bg-[#151A23] text-slate-400 hover:text-white'
          }`}
        >
          <Coins size={14} /> Players & Coins ({playersList.length})
        </button>

        <button
          onClick={() => setActiveTab('deposits')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap transition-all ${
            activeTab === 'deposits' ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25' : 'bg-[#151A23] text-slate-400 hover:text-white'
          }`}
        >
          <DollarSign size={14} /> UPI Deposits ({deposits.length})
        </button>

        <button
          onClick={() => setActiveTab('withdrawals')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap transition-all ${
            activeTab === 'withdrawals' ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25' : 'bg-[#151A23] text-slate-400 hover:text-white'
          }`}
        >
          <Award size={14} /> Withdrawals ({withdrawals.length})
        </button>

        <button
          onClick={() => setActiveTab('bans')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap transition-all ${
            activeTab === 'bans' ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25' : 'bg-[#151A23] text-slate-400 hover:text-white'
          }`}
        >
          <ShieldX size={14} /> UID Blacklist
        </button>
      </div>

      {/* --- TAB 1: TOURNAMENTS (With Edit & Delete & Cancel) --- */}
      {activeTab === 'overview' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">Managed Tournaments</h3>
            <button
              onClick={handleOpenCreateModal}
              className="text-xs text-[#FF4D00] font-black uppercase hover:underline flex items-center gap-1"
            >
              <Plus size={14} /> New Tournament
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E14] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/5">
                <tr>
                  <th className="p-3">Title & Map</th>
                  <th className="p-3">Slots</th>
                  <th className="p-3">Entry / Prize</th>
                  <th className="p-3">Room Info</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {tournaments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500">No tournaments created yet.</td>
                  </tr>
                ) : (
                  tournaments.map((t) => (
                    <tr key={t.id} className="hover:bg-white/[0.02]">
                      <td className="p-3">
                        <div className="font-bold text-white">{t.title}</div>
                        <div className="text-[10px] text-slate-400">{t.map_name} • {t.game_mode}</div>
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-200">{t.joined_slots}/{t.max_slots}</td>
                      <td className="p-3 font-mono">
                        <span className="text-[#00E676]">₹{t.entry_fee}</span> / <span className="text-[#FFB800]">₹{t.prize_pool}</span>
                        <div className="text-[10px] text-slate-400">Kill: ₹{t.per_kill_reward}</div>
                      </td>
                      <td className="p-3 font-mono text-[11px]">
                        {t.room_id ? (
                          <span className="text-[#00E676]">ID: {t.room_id} | Pass: {t.room_password}</span>
                        ) : (
                          <span className="text-slate-500">Not Released</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          t.status === 'live' ? 'bg-[#00E676]/20 text-[#00E676]' :
                          t.status === 'completed' ? 'bg-blue-500/20 text-blue-400' :
                          t.status === 'cancelled' ? 'bg-red-500/20 text-red-400' :
                          'bg-amber-500/20 text-amber-400'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* Room update */}
                          <button
                            onClick={() => {
                              setSelectedTourney(t);
                              setRoomId(t.room_id || '');
                              setRoomPassword(t.room_password || '');
                              setStreamUrl(t.youtube_live_url || '');
                            }}
                            className="px-2 py-1 bg-white/5 hover:bg-white/10 text-white rounded text-[10px] font-bold"
                          >
                            Room Info
                          </button>

                          {/* Edit Tournament */}
                          <button
                            onClick={() => handleOpenEditModal(t)}
                            className="p-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded transition-all"
                            title="Edit Tournament"
                          >
                            <Edit size={12} />
                          </button>

                          {/* Delete Tournament */}
                          <button
                            onClick={() => handleDeleteTourney(t)}
                            className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded transition-all"
                            title="Delete Tournament from Database"
                          >
                            <Trash2 size={12} />
                          </button>

                          {/* Cancel & Refund */}
                          {t.status !== 'cancelled' && t.status !== 'completed' && (
                            <button
                              onClick={() => handleCancelAndRefund(t)}
                              className="px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded text-[10px] font-bold"
                            >
                              Cancel & Refund
                            </button>
                          )}

                          {/* Declare Results */}
                          {t.status !== 'completed' && t.status !== 'cancelled' && (
                            <button
                              onClick={() => handleOpenDeclareResults(t)}
                              className="px-2 py-1 bg-[#00E676] text-black hover:bg-[#00c868] rounded text-[10px] font-black uppercase"
                            >
                              Results
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 2: APP SETTINGS (UPI, QR IMAGE UPLOAD, TICKER, WHATSAPP) --- */}
      {activeTab === 'settings' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-5 max-w-2xl">
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Settings size={16} className="text-[#FF4D00]" /> Global App & Payment Settings
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Changes saved here update immediately across all players' mobile apps and wallets!
            </p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            {/* 1. Admin UPI ID */}
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Admin UPI ID (For Manual Deposits)</label>
              <input
                type="text"
                required
                value={platformSettings.admin_upi}
                onChange={(e) => setPlatformSettings({ ...platformSettings, admin_upi: e.target.value })}
                placeholder="e.g. 8102584930@pthdfc"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white font-mono focus:border-[#FF4D00] outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">Players see this UPI ID on the Add Money page to send payments.</span>
            </div>

            {/* 2. Admin UPI QR Code (Direct Photo Upload from Gallery) */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-300 block uppercase">Admin QR Code (Upload Image from Phone Gallery)</label>
              
              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all">
                  <span>📷 Choose QR Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleQrImageUpload}
                  />
                </label>

                {platformSettings.admin_qr_url && (
                  <button
                    type="button"
                    onClick={() => setPlatformSettings((prev) => ({ ...prev, admin_qr_url: "" }))}
                    className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs rounded-xl font-bold transition-all"
                  >
                    🗑️ Remove Photo (Use Auto-QR)
                  </button>
                )}
              </div>

              {platformSettings.admin_qr_url ? (
                <div className="p-3 bg-[#0B0E14] border border-white/10 rounded-2xl inline-block mt-2">
                  <span className="text-[10px] text-[#00E676] font-bold block mb-1">✓ Active QR Image Preview:</span>
                  <img
                    src={platformSettings.admin_qr_url}
                    alt="Active QR Preview"
                    className="max-h-48 max-w-[200px] object-contain rounded-lg border border-white/10"
                  />
                </div>
              ) : (
                <span className="text-[10px] text-slate-500 block">
                  Agar photo upload nahi karenge, to aapke UPI ID ({platformSettings.admin_upi}) se automatic payment QR code generate ho jayega.
                </span>
              )}
            </div>

            {/* 3. WhatsApp Group Invite Link */}
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Official WhatsApp Group Link</label>
              <input
                type="url"
                required
                value={platformSettings.whatsapp_group_url}
                onChange={(e) => setPlatformSettings({ ...platformSettings, whatsapp_group_url: e.target.value })}
                placeholder="https://chat.whatsapp.com/XXXXX"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white font-mono focus:border-[#FF4D00] outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">When players click the floating WhatsApp button on mobile, this group chat will open.</span>
            </div>

            {/* 4. Live Payout Marquee Ticker Text */}
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Live Payout Marquee Ticker (Top Scrolling Text)</label>
              <textarea
                rows={3}
                required
                value={platformSettings.ticker_text}
                onChange={(e) => setPlatformSettings({ ...platformSettings, ticker_text: e.target.value })}
                placeholder="🏆 Rohit_FF won ₹350 in Bermuda Squad • 🏆 Shadow_Ninja won ₹180 in 1v1 PvP"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:border-[#FF4D00] outline-none"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">This announcement scrolls at the top of the Home Screen in real time.</span>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-3.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 transition-all disabled:opacity-50"
            >
              {savingSettings ? 'Saving Settings...' : 'Save & Publish Settings Live'}
            </button>
          </form>
        </div>
      )}

      {/* --- TAB 3: PLAYERS & COINS / HACKER PENALTY --- */}
      {activeTab === 'players' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider">Players & Wallet Coin Balances</h3>
              <p className="text-xs text-slate-400 mt-0.5">View player coins and adjust/deduct balance for rule violations or rewards.</p>
            </div>
            <span className="text-xs text-[#00E676] font-bold">{playersList.length} Total Users</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E14] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/5">
                <tr>
                  <th className="p-3">Player IGN & UID</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Deposit Cash</th>
                  <th className="p-3">Winning Cash</th>
                  <th className="p-3">Bonus Cash</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y border-white/5">
                {playersList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-500">No players registered yet.</td>
                  </tr>
                ) : (
                  playersList.map((p) => {
                    const w = Array.isArray(p.wallets) ? p.wallets[0] : p.wallets;
                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="p-3">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {p.in_game_name || 'No IGN'}
                            {p.is_vip && <span className="text-[#FFB800] text-[10px]">👑 VIP</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">UID: {p.free_fire_uid || 'Not Set'}</div>
                        </td>
                        <td className="p-3 text-slate-300 font-mono text-[11px]">{p.email}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            p.role === 'admin' ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {p.role || 'player'}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-bold text-white">₹{Number(w?.deposit_balance || 0).toFixed(2)}</td>
                        <td className="p-3 font-mono font-bold text-[#00E676]">₹{Number(w?.winning_balance || 0).toFixed(2)}</td>
                        <td className="p-3 font-mono font-bold text-[#FFB800]">₹{Number(w?.bonus_balance || 0).toFixed(2)}</td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleOpenCoinModal(p)}
                            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ml-auto"
                          >
                            <Coins size={12} className="text-[#FFB800]" /> Edit Coins
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 4: UPI DEPOSITS --- */}
      {activeTab === 'deposits' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">Pending UPI Deposit Approvals</h3>
            <span className="text-xs text-[#FFB800] font-bold">{deposits.length} Requests</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E14] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/5">
                <tr>
                  <th className="p-3">Player Info</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">UTR Number</th>
                  <th className="p-3">Screenshot</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {deposits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-500">No pending deposits right now.</td>
                  </tr>
                ) : (
                  deposits.map((d) => (
                    <tr key={d.id} className="hover:bg-white/[0.02]">
                      <td className="p-3">
                        <div className="font-bold text-white">{d.profiles?.in_game_name || 'Player'}</div>
                        <div className="text-[10px] text-slate-400 font-mono">UID: {d.profiles?.free_fire_uid || 'N/A'}</div>
                      </td>
                      <td className="p-3 font-mono font-black text-base text-[#00E676]">₹{d.amount}</td>
                      <td className="p-3 font-mono text-xs font-bold text-slate-200 tracking-wider">{d.utr_number}</td>
                      <td className="p-3">
                        {d.screenshot_url ? (
                          <a href={d.screenshot_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#FF4D00] underline font-bold">
                            View Proof
                          </a>
                        ) : (
                          <span className="text-slate-500 text-[10px]">No Photo</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleDepositAction(d, 'approve')}
                            className="p-1.5 bg-[#00E676] text-black rounded-lg hover:bg-[#00c868] transition-all"
                            title="Approve & Credit Balance"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={() => handleDepositAction(d, 'reject')}
                            className="p-1.5 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all"
                            title="Reject Fake Deposit"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 5: WITHDRAWALS --- */}
      {activeTab === 'withdrawals' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">Pending Withdrawal Requests</h3>
            <span className="text-xs text-[#FF4D00] font-bold">{withdrawals.length} Pending Payouts</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E14] text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/5">
                <tr>
                  <th className="p-3">Player</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Destination UPI</th>
                  <th className="p-3">VIP Priority</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-500">No pending withdrawals.</td>
                  </tr>
                ) : (
                  withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-white/[0.02]">
                      <td className="p-3">
                        <div className="font-bold text-white">{w.profiles?.in_game_name || 'Player'}</div>
                        <div className="text-[10px] text-slate-400 font-mono">UID: {w.profiles?.free_fire_uid || 'N/A'}</div>
                      </td>
                      <td className="p-3 font-mono font-black text-base text-[#FF4D00]">₹{w.amount}</td>
                      <td className="p-3 font-mono text-xs text-[#00E676] font-bold">{w.upi_id}</td>
                      <td className="p-3">
                        {w.is_vip_priority ? (
                          <span className="px-2 py-0.5 rounded bg-[#FFB800]/20 text-[#FFB800] text-[10px] font-black uppercase">
                            ⚡ VIP Instant
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[10px]">Standard</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleWithdrawalAction(w, 'paid')}
                            className="px-2.5 py-1 bg-[#00E676] text-black font-black text-[10px] uppercase rounded-lg hover:bg-[#00c868]"
                          >
                            Mark Paid
                          </button>
                          <button
                            onClick={() => handleWithdrawalAction(w, 'reject')}
                            className="p-1.5 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30"
                            title="Reject & Refund Winning Cash"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 6: UID BLACKLIST --- */}
      {activeTab === 'bans' && (
        <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-5 max-w-xl">
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <ShieldX size={18} className="text-red-500" /> Free Fire UID Permanent Blacklist
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Banned UIDs cannot register for any tournaments, challenges, or rooms across Fire Arena.
            </p>
          </div>

          <form onSubmit={handleBanUid} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Free Fire UID to Blacklist</label>
              <input
                type="text"
                required
                placeholder="e.g. 192847192"
                value={banUid}
                onChange={(e) => setBanUid(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono tracking-wider focus:border-red-500 outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Reason for Ban</label>
              <input
                type="text"
                required
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:border-red-500 outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-600/30"
            >
              Blacklist UID Permanently
            </button>
          </form>
        </div>
      )}

      {/* --- MODAL: CREATE / EDIT TOURNAMENT --- */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                {editingTourneyId ? '✏️ Edit Tournament' : '🏆 Create New Tournament'}
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTourney} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Tournament Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bermuda Sunday Showdown #4"
                  value={tourneyForm.title}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, title: e.target.value })}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-[#FF4D00] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Map</label>
                  <select
                    value={tourneyForm.map_name}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, map_name: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  >
                    <option value="Bermuda">Bermuda</option>
                    <option value="Purgatory">Purgatory</option>
                    <option value="Kalahari">Kalahari</option>
                    <option value="Alpine">Alpine</option>
                    <option value="NexTerra">NexTerra</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Game Mode</label>
                  <select
                    value={tourneyForm.game_mode}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, game_mode: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  >
                    <option value="Solo">Solo</option>
                    <option value="Duo">Duo</option>
                    <option value="Squad">Squad</option>
                    <option value="Clash Squad 4v4">Clash Squad 4v4</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Entry Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={tourneyForm.entry_fee}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, entry_fee: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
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
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-[#FFB800] font-mono font-bold outline-none"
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
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-[#00E676] font-mono font-bold outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Total Slots</label>
                  <input
                    type="number"
                    min="2"
                    max="100"
                    required
                    value={tourneyForm.max_slots}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, max_slots: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Match Start Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={tourneyForm.match_time}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, match_time: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Rules & Guidelines</label>
                <textarea
                  rows={2}
                  value={tourneyForm.rules}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, rules: e.target.value })}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="vip_only"
                  checked={tourneyForm.is_vip_only}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, is_vip_only: e.target.checked })}
                  className="w-4 h-4 rounded text-[#FF4D00] bg-[#0B0E14] border-white/10"
                />
                <label htmlFor="vip_only" className="text-xs text-slate-300 font-bold cursor-pointer">
                  VIP Members Only Tournament
                </label>
              </div>

              <div className="flex gap-2 pt-3">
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
                  className="w-2/3 py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50"
                >
                  {creating ? 'Saving...' : editingTourneyId ? 'Update Tournament' : 'Publish Tournament'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: EDIT PLAYER COINS / BALANCE --- */}
      {showCoinModal && selectedPlayer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Coins size={16} className="text-[#FFB800]" /> Edit Player Coins
                </h3>
                <span className="text-xs text-slate-400">{selectedPlayer.in_game_name || selectedPlayer.email}</span>
              </div>
              <button onClick={() => setShowCoinModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCoins} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Deposit Cash (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={coinForm.deposit_balance}
                  onChange={(e) => setCoinForm({ ...coinForm, deposit_balance: e.target.value })}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#00E676] block mb-1 uppercase">Winning Cash (₹) - Withdrawable</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={coinForm.winning_balance}
                  onChange={(e) => setCoinForm({ ...coinForm, winning_balance: e.target.value })}
                  className="w-full bg-[#0B0E14] border border-[#00E676]/30 rounded-xl px-3 py-2 text-xs text-[#00E676] font-mono font-bold outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#FFB800] block mb-1 uppercase">Bonus Cash (₹) - Match Only</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={coinForm.bonus_balance}
                  onChange={(e) => setCoinForm({ ...coinForm, bonus_balance: e.target.value })}
                  className="w-full bg-[#0B0E14] border border-[#FFB800]/30 rounded-xl px-3 py-2 text-xs text-[#FFB800] font-mono font-bold outline-none"
                />
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCoinModal(false)}
                  className="w-1/3 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingCoins}
                  className="w-2/3 py-2.5 bg-[#00E676] hover:bg-[#00c868] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#00E676]/25 disabled:opacity-50"
                >
                  {updatingCoins ? 'Updating...' : 'Save Wallet Balance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: ROOM CREDENTIALS & STREAM --- */}
      {selectedTourney && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">Broadcast Room Credentials</h3>
                <span className="text-xs text-slate-400">{selectedTourney.title}</span>
              </div>
              <button onClick={() => setSelectedTourney(null)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateRoom} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Custom Room ID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 7489201"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Custom Room Password</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1234"
                  value={roomPassword}
                  onChange={(e) => setRoomPassword(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">YouTube Live Stream URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://youtube.com/live/..."
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                />
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedTourney(null)}
                  className="w-1/3 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 py-2.5 bg-[#00E676] hover:bg-[#00c868] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#00E676]/25"
                >
                  Release to Players Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: DECLARE RESULTS & DISTRIBUTE WINNINGS --- */}
      {showDeclareModal && selectedTourneyForResults && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-3xl w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Trophy size={16} className="text-[#FFB800]" /> Declare Match Results & Distribute Winnings
                </h3>
                <span className="text-xs text-slate-400">{selectedTourneyForResults.title} • Prize Pool: ₹{selectedTourneyForResults.prize_pool}</span>
              </div>
              <button onClick={() => setShowDeclareModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {registrations.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs">No registered players joined this match.</div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-400">
                  Enter placement rank and kills for each player. Winnings are automatically calculated based on rank percentage and kill rewards, and will be credited to their <strong>Winning Cash</strong> wallet.
                </p>

                <div className="divide-y divide-white/5 max-h-[50vh] overflow-y-auto pr-1">
                  {registrations.map((reg) => {
                    const currentData = resultsData[reg.id] || { kills: 0, rank: 99, winnings: 0 };
                    return (
                      <div key={reg.id} className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-white">{reg.profiles?.in_game_name || 'Player'}</div>
                          <div className="text-[10px] text-slate-400 font-mono">UID: {reg.profiles?.free_fire_uid || 'N/A'}</div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Rank</span>
                            <input
                              type="number"
                              min="1"
                              max="100"
                              value={currentData.rank}
                              onChange={(e) => handleResultChange(reg.id, 'rank', Number(e.target.value))}
                              className="w-14 bg-[#151A23] border border-white/10 rounded-lg px-2 py-1 text-center text-xs text-white"
                            />
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Kills</span>
                            <input
                              type="number"
                              min="0"
                              value={currentData.kills}
                              onChange={(e) => handleResultChange(reg.id, 'kills', Number(e.target.value))}
                              className="w-14 bg-[#151A23] border border-white/10 rounded-lg px-2 py-1 text-center text-xs text-white"
                            />
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase">Winning Cash (₹)</span>
                            <input
                              type="number"
                              min="0"
                              value={currentData.winnings}
                              onChange={(e) => handleResultChange(reg.id, 'winnings', Number(e.target.value))}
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
    </div>
  );
}
