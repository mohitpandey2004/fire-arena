"use client";
import { Coin } from '@/components/Coin';
import { AdminNotifications } from '@/components/AdminNotifications';
import { AdminStats } from '@/components/AdminStats';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert, RefreshCw, Check, X, ShieldX, Plus, Trophy, Award,
  AlertTriangle, Radio, Users, CheckCircle2, DollarSign, Calendar,
  Search, Copy, ExternalLink, Settings, Edit2, Trash2, ArrowDownCircle, ArrowUpCircle, Clock, Upload, Ban
} from 'lucide-react';
import confetti from 'canvas-confetti';
import AdminContentManager from '@/components/AdminContentManager';

export default function AdminPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notAdmin, setNotAdmin] = useState(false);

  const [activeTab, setActiveTab] = useState<'withdrawals' | 'deposits' | 'tournaments' | 'players' | 'settings' | 'bans' | 'content' | 'notify' | 'stats'>('withdrawals');

  const [tournaments, setTournaments] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  const [playerMap, setPlayerMap] = useState<{ [id: string]: any }>({});
  const [walletMap, setWalletMap] = useState<{ [id: string]: any }>({});
  const [blacklist, setBlacklist] = useState<any[]>([]);

  const [playerSearch, setPlayerSearch] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeclareModal, setShowDeclareModal] = useState(false);
  const [showCoinModal, setShowCoinModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);
  const [coinAdjustment, setCoinAdjustment] = useState({ amount: '', type: 'deposit', reason: '' });
  const [selectedTourney, setSelectedTourney] = useState<any>(null);
  const [registeredPlayers, setRegisteredPlayers] = useState<any[]>([]);
  const [resultsData, setResultsData] = useState<{ [regId: string]: { kills: number; rank: number; winnings: number } }>({});
  const [declaring, setDeclaring] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [settingsId, setSettingsId] = useState<string>('global');
  const [qrUrl, setQrUrl] = useState<string>('');
  const [uploadingQr, setUploadingQr] = useState(false);

  const [settings, setSettings] = useState({
    admin_upi: '8102584930@pthdfc',
    whatsapp_url: '',
    ticker_text: '🏆 Welcome to Fire Arena! Play Daily Tournaments & Win Coins! Fast UPI Withdrawals.',
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState<string | null>(null);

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
    status: 'upcoming',
    rules: 'Strict mobile only. Emulators, iPad, and script hacks are strictly banned.',
    rank_prizes: ['', '', ''] as string[],
  });

  const [adminStage, setAdminStage] = useState<'upcoming' | 'live' | 'completed' | 'cancelled'>('upcoming');
  const [roomCredsSaved, setRoomCredsSaved] = useState<{ [id: string]: any }>({});
  const [roomCreds, setRoomCreds] = useState<{ [id: string]: { roomId: string; roomPass: string; streamUrl: string } }>({});
  const [banUid, setBanUid] = useState('');
  const [banReason, setBanReason] = useState('Aim-Lock / Auto-Aim script detected');

  useEffect(() => {
    async function checkRole() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/auth');
        return;
      }
      const { data: prof } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (prof?.role === 'admin') {
        setIsAdmin(true);
        loadAdminData();
      } else {
        setNotAdmin(true);
        setLoading(false);
      }
    }
    checkRole();
  }, [router]);

  const loadAdminData = async () => {
    setLoading(true);

    // All requests run at the same time (much faster than one after another)
    const [rcRes, pRes, wRes, wdRes, dRes, tRes, bRes, sRes] = await Promise.all([
      supabase.from('tournament_room_credentials').select('*'),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('wallets').select('*'),
      supabase.from('withdrawals').select('*').order('created_at', { ascending: false }),
      supabase.from('deposits').select('*').order('created_at', { ascending: false }),
      // Matches the admin did not start within 5 minutes of match time become "Not Held" (+ refunds), then load
      Promise.resolve(supabase.rpc('auto_cancel_overdue_tournaments')).then(() =>
        supabase.from('tournaments').select('*').order('match_time', { ascending: false })
      ),
      supabase.from('uid_blacklist').select('*').order('banned_at', { ascending: false }),
      supabase.from('platform_settings').select('*').limit(1).maybeSingle(),
    ]);

    const m: { [id: string]: any } = {};
    (rcRes.data || []).forEach((r: any) => { m[r.tournament_id] = r; });
    setRoomCredsSaved(m);

    const pMap: { [id: string]: any } = {};
    if (pRes.data) {
      setPlayers(pRes.data);
      pRes.data.forEach((p: any) => { pMap[p.id] = p; });
      setPlayerMap(pMap);
    }

    const wMap: { [id: string]: any } = {};
    if (wRes.data) {
      wRes.data.forEach((w: any) => { wMap[w.user_id] = w; });
      setWalletMap(wMap);
    }

    if (wdRes.error) console.error('Withdrawals fetch error:', wdRes.error);
    if (wdRes.data) setWithdrawals(wdRes.data);
    if (dRes.error) console.error('Deposits fetch error:', dRes.error);
    if (dRes.data) setDeposits(dRes.data);
    if (tRes.data) setTournaments(tRes.data);
    if (bRes.data) setBlacklist(bRes.data);

    const sett: any = sRes.data;
    if (sett) {
      if (sett.id) setSettingsId(String(sett.id));
      setQrUrl(sett.admin_qr_url || '');
      setSettings({
        admin_upi: sett.admin_upi || '8102584930@pthdfc',
        whatsapp_url: sett.whatsapp_group_url || '',
        ticker_text: sett.ticker_text || '',
      });
    }

    setLoading(false);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUpi(id);
    setTimeout(() => setCopiedUpi(null), 2000);
  };

  // Finds the player's own "Processing" ledger line for this withdrawal
  const findPendingWithdrawalTx = async (withItem: any) => {
    const { data: txs } = await supabase
      .from('transactions')
      .select('id, created_at')
      .eq('user_id', withItem.user_id)
      .eq('type', 'withdrawal')
      .eq('status', 'pending')
      .eq('amount', withItem.amount);
    if (!txs || txs.length === 0) return null;
    const target = new Date(withItem.created_at).getTime();
    txs.sort((a: any, b: any) =>
      Math.abs(new Date(a.created_at).getTime() - target) - Math.abs(new Date(b.created_at).getTime() - target)
    );
    return txs[0];
  };

  const handleWithdrawalAction = async (withItem: any, action: 'paid' | 'rejected') => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const newStatus = action === 'paid' ? 'paid' : 'rejected';

      // Claim the request first (only if still pending) so it can never be processed twice
      const { data: claimed, error: updErr } = await supabase
        .from('withdrawals')
        .update({
          status: newStatus,
          reviewed_at: new Date().toISOString(),
          reviewed_by: session?.user.id || null,
        })
        .eq('id', withItem.id)
        .eq('status', 'pending')
        .select('id');

      if (updErr) throw updErr;
      if (!claimed || claimed.length === 0) {
        alert('This withdrawal was already processed. Refreshing list.');
        loadAdminData();
        return;
      }

      const ledgerTx = await findPendingWithdrawalTx(withItem);

      if (action === 'paid') {
        if (ledgerTx) {
          await supabase
            .from('transactions')
            .update({ status: 'completed', description: `Withdrawal Paid to UPI: ${withItem.upi_id}` })
            .eq('id', ledgerTx.id);
        } else {
          await supabase.from('transactions').insert({
            user_id: withItem.user_id,
            type: 'withdrawal',
            wallet_type: 'winning',
            amount: withItem.amount,
            status: 'completed',
            description: `Withdrawal Paid to UPI: ${withItem.upi_id}`,
            reference_id: withItem.id,
          });
        }
        alert(`✅ ${withItem.amount} Coins marked as Paid!`);
      } else {
        const { data: currentWallet } = await supabase
          .from('wallets')
          .select('winning_balance')
          .eq('user_id', withItem.user_id)
          .single();

        const currentWin = currentWallet ? Number(currentWallet.winning_balance) : 0;
        const { error: refundErr } = await supabase
          .from('wallets')
          .update({ winning_balance: currentWin + Number(withItem.amount), updated_at: new Date().toISOString() })
          .eq('user_id', withItem.user_id);
        if (refundErr) throw refundErr;

        if (ledgerTx) {
          await supabase.from('transactions').update({ status: 'refunded' }).eq('id', ledgerTx.id);
        }
        await supabase.from('transactions').insert({
          user_id: withItem.user_id,
          type: 'refund',
          wallet_type: 'winning',
          amount: withItem.amount,
          status: 'completed',
          description: `Withdrawal Rejected & Refunded: ${withItem.amount} Coins`,
          reference_id: withItem.id,
        });

        alert(`❌ Withdrawal rejected and ${withItem.amount} Coins refunded back to player winning cash.`);
      }
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update withdrawal');
      loadAdminData();
    }
  };

  const handleDepositAction = async (depositItem: any, action: 'approved' | 'rejected') => {
    try {
      if (action === 'approved') {
        const { data: currentWallet } = await supabase
          .from('wallets')
          .select('deposit_balance')
          .eq('user_id', depositItem.user_id)
          .single();

        const currentDep = currentWallet ? Number(currentWallet.deposit_balance) : 0;
        await supabase
          .from('wallets')
          .update({ deposit_balance: currentDep + Number(depositItem.amount) })
          .eq('user_id', depositItem.user_id);

        await supabase
          .from('deposits')
          .update({ status: 'approved', reviewed_at: new Date().toISOString() })
          .eq('id', depositItem.id);

        await supabase.from('transactions').insert({
          user_id: depositItem.user_id,
          type: 'deposit',
          wallet_type: 'deposit',
          amount: depositItem.amount,
          status: 'completed',
          description: `Deposit Approved via UTR: ${depositItem.utr_number}`,
          reference_id: depositItem.id,
        });

        alert(`✅ Deposit of ${depositItem.amount} Coins Approved & Credited to Player Wallet!`);
      } else {
        await supabase
          .from('deposits')
          .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
          .eq('id', depositItem.id);

        alert(`❌ Deposit of ${depositItem.amount} Coins Rejected.`);
      }
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update deposit');
    }
  };

  const toLocalInput = (iso: string) => {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openNewTournament = () => {
    setEditingId(null);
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
      status: 'upcoming',
      rules: 'Strict mobile only. Emulators, iPad, and script hacks are strictly banned.',
      rank_prizes: ['', '', ''],
    });
    setShowCreateModal(true);
  };

  const openEditTournament = (t: any) => {
    setEditingId(t.id);
    setTourneyForm({
      title: t.title || '',
      map_name: t.map_name || 'Bermuda',
      game_mode: t.game_mode || 'Squad',
      entry_fee: String(t.entry_fee ?? 0),
      prize_pool: String(t.prize_pool ?? 0),
      per_kill_reward: String(t.per_kill_reward ?? 0),
      max_slots: String(t.max_slots ?? 48),
      match_time: t.match_time ? toLocalInput(t.match_time) : '',
      is_vip_only: !!t.is_vip_only,
      status: t.status || 'upcoming',
      rules: t.rules || '',
      rank_prizes: Array.isArray(t.prize_distribution) && t.prize_distribution.length > 0
        ? t.prize_distribution.map((n: any) => String(n))
        : ['', '', ''],
    });
    setShowCreateModal(true);
  };

  const handleSaveTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const payload: any = {
        title: tourneyForm.title.trim(),
        map_name: tourneyForm.map_name,
        game_mode: tourneyForm.game_mode,
        entry_fee: Number(tourneyForm.entry_fee) || 0,
        prize_pool: Number(tourneyForm.prize_pool) || 0,
        per_kill_reward: Number(tourneyForm.per_kill_reward) || 0,
        max_slots: Number(tourneyForm.max_slots) || 48,
        match_time: new Date(tourneyForm.match_time).toISOString(),
        is_vip_only: tourneyForm.is_vip_only,
        rules: tourneyForm.rules,
      };

      // Rank prizes (shown to players, used to pre-fill results)
      const dist = tourneyForm.rank_prizes.map((v) => Math.max(0, Number(v) || 0));
      while (dist.length > 0 && dist[dist.length - 1] === 0) dist.pop();
      const distSum = dist.reduce((a, b) => a + b, 0);
      if (distSum > payload.prize_pool) {
        throw new Error(`Rank prizes total (${distSum}) is more than the Prize Pool (${payload.prize_pool}). Please fix it.`);
      }
      payload.prize_distribution = dist.length > 0 ? dist : null;

      if (editingId) {
        const current = tournaments.find((t) => t.id === editingId);
        if (current && payload.max_slots < (current.joined_slots || 0)) {
          throw new Error(`Max slots cannot be less than already joined slots (${current.joined_slots}).`);
        }
        if (tourneyForm.status === 'upcoming' || tourneyForm.status === 'live') payload.status = tourneyForm.status;
        const { error } = await supabase.from('tournaments').update(payload).eq('id', editingId);
        if (error) throw error;
        alert(`✅ Tournament "${payload.title}" updated!`);
      } else {
        const { error } = await supabase.from('tournaments').insert({
          ...payload,
          joined_slots: 0,
          status: 'upcoming',
          created_by: session?.user.id,
        });
        if (error) throw error;
        alert(`✅ Tournament "${payload.title}" created successfully!`);
      }

      setShowCreateModal(false);
      setEditingId(null);
      loadAdminData();
    } catch (err: any) {
      const msg = String(err?.message || '');
      alert(msg.includes('Failed to fetch') ? 'Internet connection dropped. Please check your network and tap Save again.' : (msg || 'Failed to save tournament'));
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTournament = async (t: any) => {
    try {
      const { count } = await supabase
        .from('tournament_registrations')
        .select('id', { count: 'exact', head: true })
        .eq('tournament_id', t.id);
      const regCount = count || 0;
      const isOpen = t.status === 'upcoming' || t.status === 'live' || t.status === 'result_pending';

      if (isOpen && regCount > 0) {
        alert(`This match has ${regCount} registered team(s) who already paid. Use "Cancel & Refund" first, then delete.`);
        return;
      }
      if (!confirm(`Delete "${t.title}" permanently?${regCount > 0 ? ` Its ${regCount} registration record(s) will also be removed.` : ''}`)) return;

      const { data: removed, error } = await supabase
        .from('tournaments')
        .delete()
        .eq('id', t.id)
        .select('id');
      if (error) throw error;
      if (!removed || removed.length === 0) throw new Error('Delete was blocked. Please make sure you are logged in as admin.');

      alert('🗑️ Tournament deleted.');
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete tournament');
    }
  };

  const handleCancelTournament = async (t: any) => {
    const reason = window.prompt(
      `Why is "${t.title}" not being held?\n(Players will see this reason. Entry fees are refunded automatically.)`,
      ''
    );
    if (reason === null) return;
    if (!reason.trim()) {
      alert('Please type a reason.');
      return;
    }
    try {
      const { data, error } = await supabase.rpc('admin_cancel_tournament', {
        p_tournament_id: t.id,
        p_reason: reason.trim(),
      });
      if (error) throw error;
      if (data && data.success === false) throw new Error(data.error);
      alert(`🚫 Match marked as NOT HELD. ${data?.refunded ?? 0} team(s) refunded.`);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel match');
      loadAdminData();
    }
  };

  // QR upload: resize in the browser and keep it as a small image inside platform_settings
  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file (PNG / JPG).');
      return;
    }
    setUploadingQr(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        try {
          const maxSide = 700;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Could not process image');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

          const { error } = await supabase
            .from('platform_settings')
            .update({ admin_qr_url: dataUrl, updated_at: new Date().toISOString() })
            .eq('id', settingsId);
          if (error) throw error;
          setQrUrl(dataUrl);
          alert('✅ Payment QR uploaded! Players will now see this QR in Add Coins.');
        } catch (err: any) {
          alert(err.message || 'QR upload failed');
        } finally {
          setUploadingQr(false);
        }
      };
      img.onerror = () => {
        setUploadingQr(false);
        alert('Could not read this image. Try another file.');
      };
      img.src = reader.result as string;
    };
    reader.onerror = () => {
      setUploadingQr(false);
      alert('Could not read this file.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveQr = async () => {
    if (!confirm('Remove the uploaded QR? Players will see an auto-generated QR from your UPI ID instead.')) return;
    const { error } = await supabase
      .from('platform_settings')
      .update({ admin_qr_url: null, updated_at: new Date().toISOString() })
      .eq('id', settingsId);
    if (error) {
      alert(error.message);
      return;
    }
    setQrUrl('');
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const { error } = await supabase
        .from('platform_settings')
        .update({
          admin_upi: settings.admin_upi.trim(),
          whatsapp_group_url: settings.whatsapp_url.trim(),
          ticker_text: settings.ticker_text,
          updated_at: new Date().toISOString(),
        })
        .eq('id', settingsId);
      if (error) throw error;
      alert('✅ App settings saved successfully!');
    } catch (err: any) {
      alert(err.message || 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleOpenDeclareModal = async (tourney: any) => {
    setSelectedTourney(tourney);
    setRegisteredPlayers([]);
    setShowDeclareModal(true);
    setDeclaring(false);

    const { data: regs, error } = await supabase
      .from('tournament_registrations')
      .select('*')
      .eq('tournament_id', tourney.id)
      .order('slot_number', { ascending: true });

    if (error) {
      alert('Failed to load registered players: ' + error.message);
      return;
    }

    setRegisteredPlayers(regs || []);

    const initialData: any = {};
    (regs || []).forEach((reg: any, idx: number) => {
      initialData[reg.id] = {
        kills: reg.kills || 0,
        rank: reg.placement_rank || idx + 1,
        winnings: reg.winning_cash_earned || autoPrize(tourney, reg.placement_rank || idx + 1, reg.kills || 0) || 0,
      };
    });
    setResultsData(initialData);
  };

  // Suggested prize = rank prize (from tournament setup) + kills x per-kill reward
  const autoPrize = (t: any, rank: number, kills: number): number | null => {
    const dist = t?.prize_distribution;
    if (!Array.isArray(dist) || dist.length === 0) return null;
    const base = rank >= 1 ? Number(dist[rank - 1]) || 0 : 0;
    return base + Math.max(0, kills) * (Number(t?.per_kill_reward) || 0);
  };

  const totalPayout = registeredPlayers.reduce(
    (sum, reg) => sum + (Number(resultsData[reg.id]?.winnings) || 0),
    0
  );

  const handleDistributeWinnings = async () => {
    if (!selectedTourney) return;
    if (!confirm(`Declare result and credit ${totalPayout} Coins in total to the players' Winning Coins? This cannot be repeated.`)) return;

    setDeclaring(true);
    try {
      const payload = registeredPlayers.map((reg) => {
        const res = resultsData[reg.id] || { kills: 0, rank: 0, winnings: 0 };
        return {
          registration_id: reg.id,
          kills: Number(res.kills) || 0,
          rank: Number(res.rank) || 0,
          winnings: Number(res.winnings) || 0,
        };
      });

      const { data, error } = await supabase.rpc('admin_declare_results', {
        p_tournament_id: selectedTourney.id,
        p_results: payload,
      });
      if (error) throw error;
      if (data && data.success === false) throw new Error(data.error);

      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      alert(`🎉 Result declared! ${data?.total ?? totalPayout} Coins credited to ${data?.paid_players ?? 0} player(s) Winning Coins. Match is now COMPLETED.`);
      setShowDeclareModal(false);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to declare result');
    } finally {
      setDeclaring(false);
    }
  };

  // Save Room ID & Password privately (joined players see them in My Matches immediately)
  const saveRoomCredentials = async (tourneyId: string): Promise<boolean> => {
    const typed = roomCreds[tourneyId] || ({} as any);
    const saved = roomCredsSaved[tourneyId] || ({} as any);
    const roomId = String(typed.roomId ?? saved.room_id ?? '').trim();
    const roomPass = String(typed.roomPass ?? saved.room_password ?? '').trim();
    if (!roomId || !roomPass) {
      alert('Pehle Room ID aur Password dono daalo.');
      return false;
    }
    const { error } = await supabase.from('tournament_room_credentials').upsert({
      tournament_id: tourneyId,
      room_id: roomId,
      room_password: roomPass,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      alert(error.message || 'Failed to save room details');
      return false;
    }
    setRoomCredsSaved((prev) => ({ ...prev, [tourneyId]: { tournament_id: tourneyId, room_id: roomId, room_password: roomPass } }));
    return true;
  };

  const handleSaveRoom = async (tourneyId: string) => {
    if (await saveRoomCredentials(tourneyId)) {
      alert('✅ Room ID & Password save ho gaye. Joined players ko My Matches me dikh rahe hain.');
    }
  };

  const handleBroadcastRoom = async (tourneyId: string) => {
    const saved = roomCredsSaved[tourneyId];
    const typed = roomCreds[tourneyId];
    // make sure the latest typed values are saved before going live
    if (typed || !saved) {
      if (!(await saveRoomCredentials(tourneyId))) return;
    }
    try {
      const { data: updated, error } = await supabase.from('tournaments').update({
        status: 'live',
      }).eq('id', tourneyId).eq('status', 'upcoming').select('id');

      if (error) throw error;
      if (!updated || updated.length === 0) {
        alert('This match is no longer in the Upcoming stage (it may have been marked Not Held because time passed).');
        loadAdminData();
        return;
      }
      let notified = '';
      try {
        const tt: any = tournaments.find((x: any) => x.id === tourneyId);
        const { data: nd } = await supabase.functions.invoke('send-push', {
          body: {
            mode: 'tournament',
            tournament_id: tourneyId,
            title: `Room ID is ready${tt?.title ? ` - ${tt.title}` : ''}`,
            body: 'Your match is LIVE. Open My Matches to see the Room ID and Password.',
            url: '/my-matches',
          },
        });
        if (nd && (nd as any).users !== undefined) notified = ` Notification sent to ${(nd as any).users} players.`;
      } catch {}
      alert('🚀 Match is LIVE!' + notified);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to go live');
    }
  };

  const handleExecuteBan = async () => {
    if (!banUid.trim()) {
      alert('Please enter a Free Fire UID to blacklist.');
      return;
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from('uid_blacklist').insert({
        free_fire_uid: banUid.trim(),
        reason: banReason,
        banned_by: session?.user.id,
      });

      if (error) throw error;
      alert(`🚫 Free Fire UID ${banUid} permanently blacklisted.`);
      setBanUid('');
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to ban UID');
    }
  };

  const handleCoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(coinAdjustment.amount);
    if (!amt || isNaN(amt)) return;

    try {
      const { data: currentWallet } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', selectedPlayer.id)
        .single();

      if (!currentWallet) throw new Error('Wallet not found');

      const targetField = coinAdjustment.type === 'deposit'
        ? 'deposit_balance'
        : coinAdjustment.type === 'winning'
        ? 'winning_balance'
        : 'bonus_balance';

      const updatedVal = Math.max(0, Number(currentWallet[targetField]) + amt);

      await supabase
        .from('wallets')
        .update({ [targetField]: updatedVal, updated_at: new Date().toISOString() })
        .eq('user_id', selectedPlayer.id);

      await supabase.from('transactions').insert({
        user_id: selectedPlayer.id,
        type: amt >= 0 ? 'deposit' : 'withdrawal',
        wallet_type: coinAdjustment.type,
        amount: Math.abs(amt),
        status: 'completed',
        description: `Admin manual adjustment: ${coinAdjustment.reason || 'Admin modification'}`,
      });

      alert(`✅ Updated ${selectedPlayer.in_game_name}'s ${coinAdjustment.type} balance to ${updatedVal} Coins!`);
      setShowCoinModal(false);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to modify coins');
    }
  };

  const pendingWithdrawalsCount = withdrawals.filter(w => w.status === 'pending').length;
  const pendingDepositsCount = deposits.filter(d => d.status === 'pending').length;

  const filteredPlayers = players.filter((p) => {
    const q = playerSearch.toLowerCase();
    return (
      (p.in_game_name && p.in_game_name.toLowerCase().includes(q)) ||
      (p.free_fire_uid && p.free_fire_uid.toLowerCase().includes(q)) ||
      (p.email && p.email.toLowerCase().includes(q))
    );
  });

  if (notAdmin) {
    return (
      <div className="max-w-sm mx-auto bg-[#151A23] border border-white/10 rounded-3xl p-6 text-center space-y-3 mt-8">
        <ShieldAlert className="mx-auto text-[#FF4D00]" />
        <p className="text-sm text-slate-300">Ye account admin nahi hai. Admin account se login karo.</p>
        <button onClick={() => { window.location.href = '/'; }} className="px-5 py-2.5 bg-[#FF4D00] text-black font-black text-xs uppercase rounded-xl">
          Home par jao
        </button>
      </div>
    );
  }

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Admin Center...</div>;
  if (!isAdmin) return null;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase text-[#FF4D00] bg-[#FF4D00]/10 border border-[#FF4D00]/20 px-2 py-0.5 rounded">
            Super Admin Control
          </span>
          <h1 className="text-2xl font-black text-white uppercase mt-1">Fire Arena Admin Center</h1>
          <p className="text-xs text-slate-400">Manage Matches, Payouts, Deposits, Coins & Settings</p>
        </div>

        <button
          onClick={openNewTournament}
          className="px-5 py-3 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-2xl shadow-xl shadow-[#FF4D00]/25 transition-all flex items-center gap-2"
        >
          <Plus size={16} /> Create Tournament
        </button>
      </div>

      {/* Global Player Search Bar */}
      <div className="bg-[#151A23] border border-white/10 rounded-2xl p-3 flex items-center gap-3">
        <Search size={18} className="text-[#FF4D00] shrink-0 ml-2" />
        <input
          type="text"
          value={playerSearch}
          onChange={(e) => setPlayerSearch(e.target.value)}
          placeholder="Search any player by Free Fire UID (e.g. 64839929), In-Game Name, or Email..."
          className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
        />
        {playerSearch && (
          <button onClick={() => setPlayerSearch('')} className="text-slate-400 hover:text-white mr-2">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Metrics Row (tap a card to open that section) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { tab: 'withdrawals', label: 'Pending Withdrawals', value: pendingWithdrawalsCount, color: 'text-[#FFB800]', hot: pendingWithdrawalsCount > 0 },
          { tab: 'deposits', label: 'Pending Deposits', value: pendingDepositsCount, color: 'text-[#00E676]', hot: pendingDepositsCount > 0 },
          { tab: 'tournaments', label: 'Active Matches', value: tournaments.filter((t) => ['upcoming', 'live', 'result_pending'].includes(t.status)).length, color: 'text-white', hot: tournaments.some((t) => t.status === 'live' || t.status === 'result_pending') },
          { tab: 'players', label: 'Players', value: players.length, color: 'text-[#FF4D00]', hot: false },
        ].map((m) => (
          <button
            key={m.tab}
            type="button"
            onClick={() => {
              setActiveTab(m.tab as any);
              setTimeout(() => document.getElementById('admin-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
            }}
            className={`bg-[#151A23] border rounded-2xl p-4 text-center active:scale-95 transition-transform ${m.hot ? 'border-[#FF4D00]/60' : 'border-white/5'} ${activeTab === m.tab ? 'ring-1 ring-[#FF4D00]' : ''}`}
          >
            <span className="text-[10px] text-slate-400 uppercase font-bold block">{m.label}</span>
            <span className={`text-2xl font-black mt-1 block ${m.color}`}>{m.value}</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Tap to open</span>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div id="admin-tabs" className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto scroll-mt-20">
        {[
          { id: 'withdrawals', label: `💸 Withdrawals & Payouts (${pendingWithdrawalsCount})` },
          { id: 'deposits', label: `💳 UPI Deposits (${pendingDepositsCount})` },
          { id: 'tournaments', label: `🏆 Tournaments (${tournaments.length})` },
          { id: 'players', label: `👥 Players & Coins (${filteredPlayers.length})` },
          { id: 'settings', label: '⚙️ App Settings (UPI/QR)' },
          { id: 'bans', label: '🚫 UID Blacklist' },
          { id: 'content', label: '📄 Pages & Footer' },
          { id: 'notify', label: '🔔 Notifications' },
          { id: 'stats', label: '📊 Stats' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: WITHDRAWALS & PAYOUTS */}
      {activeTab === 'withdrawals' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-3">
            <div>
              <h3 className="text-base font-black text-white uppercase flex items-center gap-2">
                <DollarSign className="text-[#00E676]" size={18} /> Player Withdrawal Requests & Payouts
              </h3>
              <p className="text-xs text-slate-400">
                1-Click Copy Player UPI, send payment via PhonePe/GPay/Paytm, and click "Mark Paid".
              </p>
            </div>
            <button onClick={loadAdminData} className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl text-xs flex items-center gap-1.5">
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {withdrawals.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No withdrawal requests submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {withdrawals.map((w) => {
                const player = playerMap[w.user_id];
                const targetUpi = w.upi_id || player?.upi_id || 'N/A';
                const isPending = w.status === 'pending';

                return (
                  <div key={w.id} className="py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white uppercase">
                          {player?.in_game_name || 'Player'}
                        </span>
                        <span className="text-xs text-[#FF4D00] font-mono font-bold">
                          UID: {player?.free_fire_uid || 'N/A'}
                        </span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          w.status === 'paid'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : w.status === 'rejected'
                            ? 'bg-red-500/10 text-red-400'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse'
                        }`}>
                          {w.status === 'pending' ? '⏳ PENDING' : w.status === 'paid' ? '✅ PAID' : '❌ REJECTED'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-400 font-bold">Player UPI ID:</span>
                        <span className="font-mono text-white bg-black/60 px-2.5 py-1 rounded-lg border border-white/15 text-xs font-bold">
                          {targetUpi}
                        </span>
                        {targetUpi !== 'N/A' && (
                          <button
                            onClick={() => handleCopy(targetUpi, w.id)}
                            className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
                          >
                            {copiedUpi === w.id ? <Check size={12} /> : <Copy size={12} />}
                            {copiedUpi === w.id ? 'Copied!' : 'Copy UPI'}
                          </button>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-500 font-mono">
                        Email: {player?.email || 'N/A'} • Requested: {new Date(w.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Withdrawal Amount</span>
                        <span className="text-2xl font-black text-[#FFB800]"><Coin />{w.amount}</span><span className="block text-[10px] text-slate-400 font-normal">Pay {w.amount} Coins via UPI</span>
                      </div>

                      {isPending && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleWithdrawalAction(w, 'paid')}
                            className="px-3.5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs uppercase rounded-xl transition-all shadow-lg flex items-center gap-1"
                          >
                            <Check size={14} /> Mark Paid
                          </button>
                          <button
                            onClick={() => handleWithdrawalAction(w, 'rejected')}
                            className="px-3.5 py-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold text-xs uppercase rounded-xl transition-all"
                          >
                            Reject & Refund
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UPI DEPOSITS */}
      {activeTab === 'deposits' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-3">
            <div>
              <h3 className="text-base font-black text-white uppercase flex items-center gap-2">
                <ArrowDownCircle className="text-[#00E676]" size={18} /> Player Add Coins (UPI / UTR Deposits)
              </h3>
              <p className="text-xs text-slate-400">
                Verify the 12-digit UTR in your bank statement, then click "Approve" to credit player deposit cash.
              </p>
            </div>
            <button onClick={loadAdminData} className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl text-xs flex items-center gap-1.5">
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {deposits.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">No deposit requests submitted yet.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {deposits.map((d) => {
                const player = playerMap[d.user_id];
                const isPending = d.status === 'pending';

                return (
                  <div key={d.id} className="py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white uppercase">{player?.in_game_name || 'Player'}</span>
                        <span className="text-xs text-[#FF4D00] font-mono font-bold">UID: {player?.free_fire_uid || 'N/A'}</span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          d.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : d.status === 'rejected' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400 animate-pulse'
                        }`}>
                          {d.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-400 font-bold">12-Digit UTR:</span>
                        <span className="font-mono text-white bg-black/60 px-2.5 py-1 rounded-lg border border-white/15 text-xs font-bold">
                          {d.utr_number}
                        </span>
                        <button
                          onClick={() => handleCopy(d.utr_number, d.id)}
                          className="px-2 py-0.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded text-xs"
                        >
                          {copiedUpi === d.id ? 'Copied!' : 'Copy UTR'}
                        </button>
                      </div>

                      {d.screenshot_url && (
                        <a href={d.screenshot_url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#FF4D00] hover:underline flex items-center gap-1">
                          <ExternalLink size={12} /> View Payment Screenshot
                        </a>
                      )}

                      <p className="text-[11px] text-slate-500 font-mono">
                        Date: {new Date(d.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Deposit Amount</span>
                        <span className="text-2xl font-black text-[#00E676]"><Coin />{d.amount}</span><span className="block text-[10px] text-slate-400 font-normal">Received {d.amount} Coins via UPI</span>
                      </div>

                      {isPending && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDepositAction(d, 'approved')}
                            className="px-3.5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs uppercase rounded-xl transition-all shadow-lg flex items-center gap-1"
                          >
                            <Check size={14} /> Approve & Credit
                          </button>
                          <button
                            onClick={() => handleDepositAction(d, 'rejected')}
                            className="px-3.5 py-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold text-xs uppercase rounded-xl transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TOURNAMENTS */}
      {activeTab === 'tournaments' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {[
              { key: 'upcoming', label: '⏳ Upcoming', hint: 'Players can join until match time', list: tournaments.filter((t) => t.status === 'upcoming') },
              { key: 'live', label: '🔴 Live', hint: 'Declare the result when the match ends', list: tournaments.filter((t) => t.status === 'live' || t.status === 'result_pending') },
              { key: 'completed', label: '✅ Completed', hint: 'Result declared and prizes paid', list: tournaments.filter((t) => t.status === 'completed') },
              { key: 'cancelled', label: '🚫 Not Held', hint: 'Cancelled matches (reason shown to players)', list: tournaments.filter((t) => t.status === 'cancelled') },
            ].map((sec, _i, all) => (
              sec.key !== adminStage ? null : (
              <React.Fragment key={sec.key}>
                {/* Stage tabs */}
                <div className="grid grid-cols-4 gap-2">
                  {all.map((x) => (
                    <button
                      key={x.key}
                      onClick={() => setAdminStage(x.key as any)}
                      className={`py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border ${
                        adminStage === x.key
                          ? 'bg-[#FF4D00] text-black border-[#FF4D00] shadow-lg shadow-[#FF4D00]/25'
                          : 'bg-[#151A23] text-slate-400 border-white/5'
                      }`}
                    >
                      <span className="block text-sm leading-none mb-0.5">{x.label.split(' ')[0]}</span>
                      {x.label.split(' ').slice(1).join(' ')}
                      <span className="block text-[10px] opacity-80">({x.list.length})</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-3">
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">{sec.label} ({sec.list.length})</h3>
                    <p className="text-[10px] text-slate-500">{sec.hint}</p>
                  </div>
                </div>
                {sec.list.length === 0 && (
                  <div className="text-center py-4 text-slate-600 text-[11px] bg-[#151A23]/50 border border-white/5 rounded-2xl">Nothing here</div>
                )}
                {sec.list.map((t) => (
              <div key={t.id} className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-white/5 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase text-[#FF4D00] bg-[#FF4D00]/10 px-2 py-0.5 rounded">
                        {t.map_name} • {t.game_mode}
                      </span>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                        t.status === 'live' ? 'bg-red-500/20 text-red-400 animate-pulse' : t.status === 'completed' ? 'bg-slate-700 text-slate-400' : t.status === 'cancelled' ? 'bg-red-900/40 text-red-300' : 'bg-emerald-500/20 text-emerald-400'
                      }`}>
                        {t.status === 'cancelled' ? 'not held' : t.status}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-white mt-1">{t.title}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Clock size={12} className="text-[#FFB800]" />
                      {new Date(t.match_time).toLocaleString()} • Joined: {t.joined_slots || 0}/{t.max_slots} Slots
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => openEditTournament(t)}
                      className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                      <Edit2 size={13} className="text-[#FF4D00]" /> Edit
                    </button>
                    {(t.status === 'upcoming' || t.status === 'live' || t.status === 'result_pending') && (
                      <button
                        onClick={() => handleCancelTournament(t)}
                        className="px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                      >
                        <Ban size={13} /> Not Holding (Cancel)
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteTournament(t)}
                      className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                    {(t.status === 'live' || t.status === 'result_pending') && (
                      <button
                        onClick={() => handleOpenDeclareModal(t)}
                        className="px-3.5 py-2 bg-gradient-to-r from-[#FFB800] to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase rounded-xl transition-all shadow-lg flex items-center gap-1.5"
                      >
                        <Award size={14} /> Declare Results & Pay
                      </button>
                    )}
                  </div>
                </div>

                {/* Stage guide: what the admin should do next */}
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                  {[
                    { k: 'upcoming', l: 'Upcoming' },
                    { k: 'live', l: 'Live' },
                    { k: 'completed', l: 'Completed' },
                  ].map((st, i) => {
                    const cur = t.status === 'result_pending' ? 'live' : t.status;
                    return (
                      <React.Fragment key={st.k}>
                        {i > 0 && <span className="text-slate-600">→</span>}
                        <span className={`px-2 py-1 rounded-lg ${cur === st.k ? 'bg-[#FF4D00] text-black' : 'bg-white/5 text-slate-500'}`}>{st.l}</span>
                      </React.Fragment>
                    );
                  })}
                  {t.status === 'cancelled' && <span className="px-2 py-1 rounded-lg bg-red-900/40 text-red-300">Not Held</span>}
                </div>
                {t.status === 'upcoming' && (
                  <p className="text-[11px] text-amber-400">
                    Step 1: Room ID + Password daalke "Save" dabao (joined players ko dikhne lagega). Step 2: sab join kar lein to "Go Live" dabao. Time + 5 min tak live nahi kiya to match apne aap Not Held ho jayega. Match nahi karwana to "Not Holding (Cancel)" dabao.
                  </p>
                )}
                {(t.status === 'live' || t.status === 'result_pending') && (
                  <p className="text-[11px] text-amber-400">
                    Next step: match khatam hone par "Declare Results & Pay" dabao — result dene par match Completed me chala jayega.
                  </p>
                )}

                {t.status === 'cancelled' && (
                  <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-3 text-xs text-red-300">
                    <span className="font-black uppercase text-[10px] block text-red-400 mb-0.5">Reason shown to players</span>
                    {t.cancel_reason || 'No reason recorded.'}
                  </div>
                )}

                {(t.status === 'upcoming' || t.status === 'live') && (
                  <div className="bg-[#0B0E14] p-3.5 rounded-xl border border-white/5 space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                      Room ID & Password (sirf joined players ko dikhega)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Custom Room ID"
                        value={roomCreds[t.id]?.roomId ?? roomCredsSaved[t.id]?.room_id ?? ''}
                        onChange={(e) => setRoomCreds(prev => ({ ...prev, [t.id]: { ...(prev[t.id] || {}), roomId: e.target.value } }))}
                        className="bg-[#151A23] border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Room Password"
                        value={roomCreds[t.id]?.roomPass ?? roomCredsSaved[t.id]?.room_password ?? ''}
                        onChange={(e) => setRoomCreds(prev => ({ ...prev, [t.id]: { ...(prev[t.id] || {}), roomPass: e.target.value } }))}
                        className="bg-[#151A23] border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveRoom(t.id)}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase rounded-xl transition-all flex items-center justify-center gap-1.5"
                      >
                        <Check size={14} /> Save (Players ko dikhao)
                      </button>
                      {t.status === 'upcoming' && (
                        <button
                          onClick={() => handleBroadcastRoom(t.id)}
                          className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase rounded-xl transition-all shadow-lg shadow-red-600/30 flex items-center justify-center gap-1.5"
                        >
                          <Radio size={14} /> Go Live
                        </button>
                      )}
                    </div>
                    {roomCredsSaved[t.id] && (
                      <p className="text-[10px] text-emerald-400">✔ Saved: Room ID {roomCredsSaved[t.id].room_id} • Password {roomCredsSaved[t.id].room_password}</p>
                    )}
                  </div>
                )}
              </div>
                ))}
              </React.Fragment>
              )
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PLAYERS & COINS */}
      {activeTab === 'players' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-3">
            <h3 className="text-base font-black text-white uppercase flex items-center gap-2">
              <Users className="text-[#FF4D00]" size={18} /> Player Accounts & Balances
            </h3>
            <span className="text-xs text-slate-400 font-bold">Showing {filteredPlayers.length} Players</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredPlayers.map((p) => {
              const wall = walletMap[p.id];
              return (
                <div key={p.id} className="bg-[#0B0E14] p-4 rounded-xl border border-white/5 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-white uppercase">{p.in_game_name || 'Player'}</span>
                        {p.role === 'admin' && (
                          <span className="text-[9px] font-black uppercase text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">UID: {p.free_fire_uid || 'Not Set'}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{p.email}</p>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedPlayer(p);
                        setCoinAdjustment({ amount: '', type: 'deposit', reason: '' });
                        setShowCoinModal(true);
                      }}
                      className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
                    >
                      <Edit2 size={12} className="text-[#FF4D00]" /> Edit Coins
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-[#151A23] p-2 rounded-lg text-center text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-bold">Deposit</span>
                      <span className="font-mono font-bold text-white"><Coin />{wall?.deposit_balance || 0}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-bold">Winning</span>
                      <span className="font-mono font-bold text-[#FFB800]"><Coin />{wall?.winning_balance || 0}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-bold">Bonus</span>
                      <span className="font-mono font-bold text-[#00E676]"><Coin />{wall?.bonus_balance || 0}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: APP SETTINGS */}
      {activeTab === 'settings' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-4 max-w-xl">
          <h3 className="text-base font-black text-white uppercase flex items-center gap-2">
            <Settings className="text-[#FF4D00]" size={18} /> Global Payment & Announcement Settings
          </h3>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Admin UPI ID (Deposit Receiver)</label>
              <input
                type="text"
                value={settings.admin_upi}
                onChange={(e) => setSettings({ ...settings, admin_upi: e.target.value })}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">WhatsApp Community Link</label>
              <input
                type="text"
                value={settings.whatsapp_url}
                onChange={(e) => setSettings({ ...settings, whatsapp_url: e.target.value })}
                placeholder="https://chat.whatsapp.com/..."
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Live Announcement Ticker</label>
              <textarea
                value={settings.ticker_text}
                onChange={(e) => setSettings({ ...settings, ticker_text: e.target.value })}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white h-20"
              />
            </div>

            <div className="bg-[#0B0E14] border border-white/10 rounded-2xl p-4 space-y-3">
              <label className="text-xs text-slate-300 font-bold block">Payment QR Code (shown to players in Add Coins)</label>
              {qrUrl ? (
                <img src={qrUrl} alt="Payment QR" className="w-44 h-44 object-contain bg-white rounded-xl border border-white/10" />
              ) : (
                <p className="text-[11px] text-slate-500">No QR uploaded. Players currently see an auto-generated QR from your UPI ID.</p>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <label className="px-4 py-2.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl cursor-pointer flex items-center gap-1.5 transition-all">
                  <Upload size={14} /> {uploadingQr ? 'Uploading...' : qrUrl ? 'Change QR' : 'Upload QR'}
                  <input type="file" accept="image/*" onChange={handleQrUpload} disabled={uploadingQr} className="hidden" />
                </label>
                {qrUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveQr}
                    className="px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold text-xs uppercase rounded-xl transition-all"
                  >
                    Remove QR
                  </button>
                )}
              </div>
            </div>

            <button
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="py-3 px-6 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] text-black font-black text-xs uppercase rounded-xl transition-all shadow-lg"
            >
              {savingSettings ? 'Saving...' : 'SAVE APP SETTINGS'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'notify' && <AdminNotifications />}
      {activeTab === 'stats' && <AdminStats />}

      {activeTab === 'content' && (
        <div className="max-w-2xl">
          <AdminContentManager />
        </div>
      )}

      {/* TAB 6: BANS */}
      {activeTab === 'bans' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-5 space-y-4 max-w-xl">
          <h3 className="text-base font-black text-white uppercase flex items-center gap-2">
            <ShieldX className="text-red-500" size={18} /> Permanent Free Fire UID Blacklist
          </h3>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Enter Free Fire UID to Ban"
              value={banUid}
              onChange={(e) => setBanUid(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Ban Reason (e.g. Aim-Lock hack)"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              onClick={handleExecuteBan}
              className="py-2.5 px-5 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase rounded-xl transition-all shadow-lg shadow-red-600/30"
            >
              Permanently Blacklist UID
            </button>
          </div>
        </div>
      )}

      {/* MODAL: DECLARE RESULTS & DISTRIBUTE PRIZES */}
      {showDeclareModal && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-2xl w-full space-y-4 my-8 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-[#FFB800]">Results & Payouts</span>
                <h3 className="text-base font-black text-white uppercase mt-0.5">
                  {selectedTourney?.title} (Pool: <Coin />{selectedTourney?.prize_pool})
                </h3>
              </div>
              <button onClick={() => setShowDeclareModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {registeredPlayers.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No registered teams or players found for this match.
              </div>
            ) : (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {registeredPlayers.map((reg) => {
                  const res = resultsData[reg.id] || { kills: 0, rank: 1, winnings: 0 };
                  const teamRoster = Array.isArray(reg.teammate_details) ? reg.teammate_details : [];

                  return (
                    <div key={reg.id} className="bg-[#0B0E14] p-3.5 rounded-2xl border border-white/5 space-y-2">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2">
                        <div>
                          <span className="text-xs font-black text-white uppercase">
                            {(playerMap[reg.user_id]?.in_game_name || playerMap[reg.user_id]?.full_name || 'Player')}{reg.team_name ? ` — Team: ${reg.team_name}` : ''}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono ml-2">
                            (Slot #{reg.slot_number})
                          </span>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            Leader UID: {playerMap[reg.user_id]?.free_fire_uid || teamRoster[0]?.ff_uid || 'N/A'}
                          </div>
                        </div>

                        {teamRoster.length > 1 && (
                          <span className="text-[9px] bg-white/5 text-slate-400 px-2 py-0.5 rounded">
                            {teamRoster.length} Players
                          </span>
                        )}
                      </div>

                      {teamRoster.length > 1 && (
                        <div className="grid grid-cols-2 gap-1.5 py-1">
                          {teamRoster.map((tm: any, tIdx: number) => (
                            <span key={tIdx} className="text-[10px] text-slate-300 font-mono bg-white/5 px-2 py-1 rounded">
                              {tm.ign} ({tm.ff_uid})
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div>
                          <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Rank (#)</label>
                          <input
                            type="number"
                            value={res.rank}
                            onChange={(e) => setResultsData(prev => {
                              const rk = Number(e.target.value);
                              const ap = autoPrize(selectedTourney, rk, Number(prev[reg.id]?.kills) || 0);
                              return { ...prev, [reg.id]: { ...prev[reg.id], rank: rk, ...(ap !== null ? { winnings: ap } : {}) } };
                            })}
                            className="w-full bg-[#151A23] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Kills</label>
                          <input
                            type="number"
                            value={res.kills}
                            onChange={(e) => setResultsData(prev => {
                              const k = Number(e.target.value);
                              const ap = autoPrize(selectedTourney, Number(prev[reg.id]?.rank) || 0, k);
                              return { ...prev, [reg.id]: { ...prev[reg.id], kills: k, ...(ap !== null ? { winnings: ap } : {}) } };
                            })}
                            className="w-full bg-[#151A23] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Prize Coins (Coins)</label>
                          <input
                            type="number"
                            value={res.winnings}
                            onChange={(e) => setResultsData(prev => ({
                              ...prev,
                              [reg.id]: { ...prev[reg.id], winnings: Number(e.target.value) }
                            }))}
                            className="w-full bg-[#151A23] border border-[#FFB800]/30 rounded-lg px-2 py-1.5 text-xs text-[#FFB800] font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {registeredPlayers.length > 0 && (
              <div className="flex justify-between text-xs font-bold bg-[#0B0E14] border border-white/5 rounded-xl px-3 py-2">
                <span className="text-slate-400">Total to pay: <span className="text-[#FFB800]"><Coin />{totalPayout}</span></span>
                <span className={totalPayout > Number(selectedTourney?.prize_pool || 0) ? 'text-red-400' : 'text-slate-400'}>Pool: <Coin />{selectedTourney?.prize_pool}</span>
              </div>
            )}

            {registeredPlayers.length > 0 && (
              <button
                onClick={handleDistributeWinnings}
                disabled={declaring}
                className="w-full py-3.5 bg-gradient-to-r from-[#FFB800] to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-xl shadow-amber-500/20"
              >
                {declaring ? 'Crediting Player Wallets...' : 'CONFIRM RESULTS & CREDIT PRIZE TO WALLETS'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* MODAL: EDIT COINS */}
      {showCoinModal && selectedPlayer && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleCoinSubmit} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-sm w-full space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="text-sm font-black text-white uppercase">
                Modify Coins: {selectedPlayer.in_game_name}
              </h3>
              <button type="button" onClick={() => setShowCoinModal(false)} className="text-slate-400 hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1 uppercase font-bold">Wallet Category</label>
              <select
                value={coinAdjustment.type}
                onChange={(e) => setCoinAdjustment({ ...coinAdjustment, type: e.target.value })}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="deposit">Deposit Balance</option>
                <option value="winning">Winning Balance (Withdrawable)</option>
                <option value="bonus">Bonus Coins</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1 uppercase font-bold">
                Amount (+ to Add, - to Deduct)
              </label>
              <input
                type="number"
                required
                placeholder="e.g. 100 or -50"
                value={coinAdjustment.amount}
                onChange={(e) => setCoinAdjustment({ ...coinAdjustment, amount: e.target.value })}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1 uppercase font-bold">Reason / Note</label>
              <input
                type="text"
                placeholder="e.g. Tournament winner / Anti-cheat penalty"
                value={coinAdjustment.reason}
                onChange={(e) => setCoinAdjustment({ ...coinAdjustment, reason: e.target.value })}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl transition-all"
            >
              Confirm Adjustment
            </button>
          </form>
        </div>
      )}

      {/* MODAL: CREATE TOURNAMENT */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveTournament} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-black text-white text-base uppercase flex items-center gap-2">
                <Trophy className="text-[#FF4D00]" size={18} /> {editingId ? 'Edit Tournament' : '+ Create New Tournament'}
              </h3>
              <button type="button" onClick={() => { setShowCreateModal(false); setEditingId(null); }} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Tournament Title</label>
                <input
                  type="text"
                  required
                  value={tourneyForm.title}
                  onChange={(e) => setTourneyForm({ ...tourneyForm, title: e.target.value })}
                  placeholder="e.g. Bermuda CS Mega Clash"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Map</label>
                  <select
                    value={tourneyForm.map_name}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, map_name: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="Bermuda">Bermuda</option>
                    <option value="Purgatory">Purgatory</option>
                    <option value="Kalahari">Kalahari</option>
                    <option value="Alpine">Alpine</option>
                    <option value="Nexterra">Nexterra</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Game Mode</label>
                  <select
                    value={tourneyForm.game_mode}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, game_mode: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="Solo">Solo (1 Player)</option>
                    <option value="Duo">Duo (2 Players)</option>
                    <option value="Squad">Squad (4 Players)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Entry Fee (Coins)</label>
                  <input
                    type="number"
                    value={tourneyForm.entry_fee}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, entry_fee: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Prize Pool (Coins)</label>
                  <input
                    type="number"
                    value={tourneyForm.prize_pool}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, prize_pool: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Per Kill (Coins)</label>
                  <input
                    type="number"
                    value={tourneyForm.per_kill_reward}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, per_kill_reward: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="bg-[#0B0E14] border border-white/10 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-slate-300 uppercase">Rank Prizes (Coins) - players will see this</label>
                  <button
                    type="button"
                    onClick={() => {
                      const pool = Number(tourneyForm.prize_pool) || 0;
                      const a = Math.round(pool * 0.6);
                      const b = Math.round(pool * 0.25);
                      setTourneyForm({ ...tourneyForm, rank_prizes: [String(a), String(b), String(Math.max(0, pool - a - b))] });
                    }}
                    className="text-[10px] font-black text-[#FF4D00] uppercase"
                  >
                    Auto split 60/25/15
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {tourneyForm.rank_prizes.map((v, i) => (
                    <div key={i}>
                      <label className="text-[10px] text-slate-400 block mb-1">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏅'} Rank {i + 1}</label>
                      <input
                        type="number"
                        min="0"
                        value={v}
                        placeholder="0"
                        onChange={(e) => {
                          const next = [...tourneyForm.rank_prizes];
                          next[i] = e.target.value;
                          setTourneyForm({ ...tourneyForm, rank_prizes: next });
                        }}
                        className="w-full bg-[#151A23] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  {tourneyForm.rank_prizes.length < 10 ? (
                    <button
                      type="button"
                      onClick={() => setTourneyForm({ ...tourneyForm, rank_prizes: [...tourneyForm.rank_prizes, ''] })}
                      className="text-[10px] font-black text-slate-300 uppercase"
                    >
                      + Add rank
                    </button>
                  ) : <span />}
                  {(() => {
                    const sum = tourneyForm.rank_prizes.reduce((a, b) => a + (Number(b) || 0), 0);
                    const pool = Number(tourneyForm.prize_pool) || 0;
                    return (
                      <span className={`text-[10px] font-bold ${sum > pool ? 'text-red-400' : 'text-slate-400'}`}>
                        Total {sum} / Pool {pool}
                      </span>
                    );
                  })()}
                </div>
                <p className="text-[10px] text-slate-500">Leave all empty to use the default 60/25/15 split.</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Max Slots</label>
                  <input
                    type="number"
                    value={tourneyForm.max_slots}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, max_slots: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Match Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={tourneyForm.match_time}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, match_time: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {editingId && (tourneyForm.status === 'upcoming' || tourneyForm.status === 'live') && (
                <div>
                  <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Stage</label>
                  <select
                    value={tourneyForm.status}
                    onChange={(e) => setTourneyForm({ ...tourneyForm, status: e.target.value })}
                    className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="upcoming">Upcoming (players can join)</option>
                    <option value="live">Live</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">To finish a match use "Declare Results & Pay". To skip it use "Not Holding (Cancel)".</p>
                </div>
              )}

              <button
                type="submit"
                disabled={creating}
                className="w-full py-3 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase rounded-xl transition-all shadow-lg"
              >
                {creating ? 'Saving...' : editingId ? 'Save Changes' : 'Launch Tournament'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
