"use client";
import { Coin } from '@/components/Coin';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { Trophy, Clock, Users, ShieldAlert, Youtube, CheckCircle2, UserPlus, X, AlertCircle } from 'lucide-react';

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tournamentId = params?.id as string;

  const [tournament, setTournament] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'rules' | 'prizes' | 'players' | 'stream'>('rules');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [modalError, setModalError] = useState('');
  const [teamName, setTeamName] = useState('');
  const [userProfile, setUserProfile] = useState<{ in_game_name?: string; free_fire_uid?: string } | null>(null);

  const [players, setPlayers] = useState([
    { ign: '', ff_uid: '', label: 'Player 1 (Leader / You)' },
    { ign: '', ff_uid: '', label: 'Player 2 (Teammate)' },
    { ign: '', ff_uid: '', label: 'Player 3 (Teammate)' },
    { ign: '', ff_uid: '', label: 'Player 4 (Teammate)' },
  ]);

  useEffect(() => {
    async function loadData() {
      // 1. Current user profile for auto-fill
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setMyId(session.user.id);
        const { data: prof } = await supabase
          .from('profiles')
          .select('in_game_name, free_fire_uid')
          .eq('id', session.user.id)
          .single();
        if (prof) {
          setUserProfile(prof);
          setPlayers((prev) => [
            { ...prev[0], ign: prof.in_game_name || '', ff_uid: prof.free_fire_uid || '' },
            prev[1],
            prev[2],
            prev[3],
          ]);
        }
      }

      // 2. Tournament details
      const { data: t } = await supabase
        .from('tournaments')
        .select('*')
        .eq('id', tournamentId)
        .single();
      if (t) setTournament(t);

      // 3. Registered participants
      const { data: regs } = await supabase
        .from('tournament_registrations')
        .select('*, profiles(in_game_name, free_fire_uid)')
        .eq('tournament_id', tournamentId)
        .order('slot_number', { ascending: true });
      if (regs) setParticipants(regs);

      setLoading(false);
    }
    loadData();
  }, [tournamentId]);

  const getRequiredCount = () => {
    const mode = (tournament?.game_mode || 'Solo').toLowerCase();
    if (mode === 'squad') return 4;
    if (mode === 'duo') return 2;
    return 1;
  };

  const handleOpenJoin = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/auth');
      return;
    }
    setModalError('');
    setShowJoinModal(true);
  };

  const handlePlayerChange = (index: number, field: 'ign' | 'ff_uid', value: string) => {
    setPlayers((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const executeJoin = async () => {
    setModalError('');
    const requiredCount = getRequiredCount();

    if (requiredCount > 1 && !teamName.trim()) {
      setModalError('Kripya Team Name enter karein (e.g. Team Venom).');
      return;
    }

    for (let i = 0; i < requiredCount; i++) {
      const p = players[i];
      if (!p.ign.trim()) {
        setModalError(`Player ${i + 1} ka In-Game Name (IGN) enter karein.`);
        return;
      }
      if (!p.ff_uid.trim()) {
        setModalError(`Player ${i + 1} ka Free Fire UID enter karein.`);
        return;
      }
    }

    const activePlayers = players.slice(0, requiredCount).map((p, idx) => ({
      slot: idx + 1,
      ign: p.ign.trim(),
      ff_uid: p.ff_uid.trim(),
      role: idx === 0 ? 'Leader' : 'Member',
    }));

    setJoining(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/auth');
        return;
      }

      const { data, error } = await supabase.rpc('join_tournament_atomic', {
        p_tournament_id: tournamentId,
        p_user_id: session.user.id,
        p_team_name: requiredCount > 1 ? teamName.trim() : null,
        p_teammate_details: activePlayers,
      });

      if (error) throw error;
      if (data && !data.success) {
        throw new Error(data.error);
      }

      alert(`Badhaai ho! Aapka registration safal raha (+${requiredCount} Slots Booked).`);
      setShowJoinModal(false);
      router.push('/my-matches');
    } catch (err: any) {
      setModalError(err.message || 'Registration failed');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Tournament Details...</div>;
  if (!tournament) return <div className="text-center py-12 text-red-400">Tournament not found.</div>;

  const requiredCount = getRequiredCount();
  const slotsLeft = tournament.max_slots - (tournament.joined_slots || 0);
  const isFull = (tournament.joined_slots || 0) >= tournament.max_slots;
  const isLive = tournament.status === 'live';
  const isEnded = tournament.status === 'completed' || tournament.status === 'cancelled';
  const notEnoughSlots = slotsLeft < requiredCount;
  const alreadyJoined = !!myId && participants.some((p: any) => p.user_id === myId);
  const isClosed = tournament.status === 'upcoming' && new Date(tournament.match_time).getTime() <= Date.now();

  // Dynamic Prize Calculation from actual tournament prize pool
  const prizePool = Number(tournament.prize_pool) || 0;
  const rank1Prize = Math.round(prizePool * 0.60);
  const rank2Prize = Math.round(prizePool * 0.25);
  const rank3Prize = Math.max(0, prizePool - rank1Prize - rank2Prize);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#FF4D00] px-2 py-0.5 rounded bg-[#FF4D00]/10 border border-[#FF4D00]/20">
                {tournament.map_name} • {tournament.game_mode} ({requiredCount} {requiredCount > 1 ? 'Players/Team' : 'Player'})
              </span>
              {isLive && (
                <span className="text-[10px] font-black uppercase tracking-wider text-red-400 px-2 py-0.5 rounded bg-red-500/10 border border-red-500/20 animate-pulse">
                  🔴 LIVE NOW
                </span>
              )}
            </div>
            <h1 className="text-2xl font-black text-white mt-2">{tournament.title}</h1>
            {tournament.match_code && <p className="text-[11px] font-black text-slate-400 mt-1">Match ID: <span className="text-[#FF4D00]">{tournament.match_code}</span> <span className="font-normal">(problem aaye to support ko ye ID batao)</span></p>}
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <Clock size={13} className="text-[#FFB800]" /> Match Time: {new Date(tournament.match_time).toLocaleString()}
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 uppercase block">Prize Pool</span>
            <span className="text-3xl font-black text-[#FFB800]"><Coin />{tournament.prize_pool}</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 bg-[#0B0E14] p-3 rounded-2xl border border-white/5 mt-6 text-center">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Entry Fee</span>
            <span className="text-sm font-black text-white">{Number(tournament.entry_fee) === 0 ? 'FREE' : `${tournament.entry_fee} Coins`}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Per Kill</span>
            <span className="text-sm font-black text-[#00E676]"><Coin />{tournament.per_kill_reward}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Slots</span>
            <span className="text-sm font-black text-[#FF4D00]">{tournament.joined_slots || 0}/{tournament.max_slots}</span>
          </div>
        </div>

        {tournament.status === 'cancelled' && (
          <div className="mt-4 bg-red-500/5 border border-red-500/20 rounded-xl p-3 text-xs text-red-300">
            <span className="font-black uppercase text-[10px] block text-red-400 mb-0.5">Why this match was not held</span>
            {tournament.cancel_reason || 'Admin did not hold this match.'}
            <span className="block text-[10px] text-slate-500 mt-1">Entry fees were refunded to your wallet.</span>
          </div>
        )}

        {/* Join / Status Button */}
        <div className="mt-6">
          {isLive ? (
            <button
              onClick={() => setActiveTab('stream')}
              className="w-full py-4 bg-gradient-to-r from-red-600 to-rose-700 hover:brightness-110 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-red-600/30 transition-all flex items-center justify-center gap-2"
            >
              🔴 MATCH IS LIVE • WATCH STREAM (REGISTRATION CLOSED)
            </button>
          ) : alreadyJoined ? (
            <button
              disabled
              className="w-full py-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-black text-sm uppercase tracking-wider rounded-2xl cursor-not-allowed"
            >
              ✅ JOINED • Room ID will appear in My Matches
            </button>
          ) : isEnded ? (
            <button
              disabled
              className="w-full py-4 bg-slate-800 text-slate-500 font-black text-sm uppercase tracking-wider rounded-2xl cursor-not-allowed"
            >
              {tournament.status === 'cancelled' ? 'MATCH NOT HELD' : 'MATCH COMPLETED'}
            </button>
          ) : isClosed ? (
            <button
              disabled
              className="w-full py-4 bg-slate-800 text-slate-400 font-black text-sm uppercase tracking-wider rounded-2xl cursor-not-allowed"
            >
              CLOSED • MATCH TIME PASSED
            </button>
          ) : isFull ? (
            <button
              disabled
              className="w-full py-4 bg-slate-800 text-slate-500 font-black text-sm uppercase tracking-wider rounded-2xl cursor-not-allowed"
            >
              MATCH SLOTS FULL ({tournament.joined_slots}/{tournament.max_slots})
            </button>
          ) : notEnoughSlots ? (
            <button
              disabled
              className="w-full py-4 bg-slate-800 text-amber-500 font-black text-sm uppercase tracking-wider rounded-2xl cursor-not-allowed"
            >
              ONLY {slotsLeft} SLOTS LEFT (NEEDS {requiredCount})
            </button>
          ) : (
            <button
              onClick={handleOpenJoin}
              disabled={joining}
              className="w-full py-4 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-[#FF4D00]/30 transition-all flex items-center justify-center gap-2"
            >
              {joining ? 'Processing...' : `JOIN MATCH (${requiredCount} ${requiredCount === 4 ? 'SQUAD' : requiredCount === 2 ? 'DUO' : 'SOLO'} SLOTS)`}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
        {[
          { id: 'rules', label: 'Overview & Rules' },
          { id: 'prizes', label: 'Prize Distribution' },
          { id: 'players', label: `Joined Teams / Players (${participants.length})` },
          { id: 'stream', label: 'Watch Live' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === tab.id
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-[#151A23] text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      {activeTab === 'rules' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6 space-y-3 text-sm text-slate-300 leading-relaxed">
          <h3 className="font-bold text-white text-base">Match Regulations</h3>
          <p>• Mobile phones only. Emulators, iPads, triggers, and third-party script injectors are strictly prohibited and result in a permanent Free Fire UID blacklist.</p>
          <p>• Room ID and Password will be unlocked 15 minutes before match start in the <strong>My Matches</strong> section.</p>
          <p>• All players must join the custom room within 10 minutes of room unlock. Late entry is not entertained.</p>
          <p>• In Duo/Squad matches, all teammates must match the registered Free Fire UIDs.</p>
        </div>
      )}

      {/* DYNAMIC PRIZE DISTRIBUTION */}
      {activeTab === 'prizes' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-3">
            <h3 className="font-bold text-white text-base">Rank & Bounty Breakdown</h3>
            <span className="text-xs font-mono text-[#FFB800] bg-[#FFB800]/10 px-2 py-0.5 rounded font-bold">
              Total Pool: <Coin />{prizePool}
            </span>
          </div>

          <div className="divide-y divide-white/5 text-sm">
            {Array.isArray(tournament.prize_distribution) && tournament.prize_distribution.length > 0 ? (
              (tournament.prize_distribution as number[]).map((amt, i) => Number(amt) > 0 && (
                <div key={i} className="flex justify-between py-2.5 items-center">
                  <span className="text-slate-300 flex items-center gap-2">
                    <span className="text-base">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏅'}</span>
                    Rank #{i + 1}{i === 0 ? ' (Booyah Champion)' : i === 1 ? ' (Runner Up)' : ''}
                  </span>
                  <span className={i === 0 ? 'font-black text-[#FFB800] text-base' : 'font-bold text-white'}><Coin />{Number(amt)}</span>
                </div>
              ))
            ) : (
              <>
            <div className="flex justify-between py-2.5 items-center">
              <span className="text-slate-300 flex items-center gap-2">
                <span className="text-base">🥇</span> Rank #1 (Booyah Champion)
              </span>
              <span className="font-black text-[#FFB800] text-base"><Coin />{rank1Prize}</span>
            </div>
            {rank2Prize > 0 && (
              <div className="flex justify-between py-2.5 items-center">
                <span className="text-slate-300 flex items-center gap-2">
                  <span className="text-base">🥈</span> Rank #2 (Runner Up)
                </span>
                <span className="font-bold text-white"><Coin />{rank2Prize}</span>
              </div>
            )}
            {rank3Prize > 0 && (
              <div className="flex justify-between py-2.5 items-center">
                <span className="text-slate-300 flex items-center gap-2">
                  <span className="text-base">🥉</span> Rank #3
                </span>
                <span className="font-bold text-white"><Coin />{rank3Prize}</span>
              </div>
            )}
              </>
            )}
            <div className="flex justify-between py-2.5 items-center">
              <span className="text-slate-300 flex items-center gap-2">
                <span className="text-base">🎯</span> Per Kill Bounty Reward
              </span>
              <span className="font-bold text-[#00E676]"><Coin />{tournament.per_kill_reward} per kill</span>
            </div>
          </div>
        </div>
      )}

      {/* Joined Players / Teams Tab */}
      {activeTab === 'players' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6">
          {participants.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">No teams registered yet. Be the first to join!</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {participants.map((p, idx) => {
                const teamRoster = Array.isArray(p.teammate_details) ? p.teammate_details : [];
                return (
                  <div key={p.id} className="bg-[#0B0E14] p-4 rounded-2xl border border-white/5 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-[#FF4D00] font-black">#{idx + 1}</span>
                        <h4 className="text-xs font-black text-white uppercase">{p.team_name ? p.team_name : (p.profiles?.in_game_name || 'Player')}</h4>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded">
                        Slot #{p.slot_number}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {/* Leader */}
                      <div className="flex justify-between items-center text-xs bg-[#151A23] px-2.5 py-1.5 rounded-lg border border-white/5">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D00]"></span>
                          {p.profiles?.in_game_name || teamRoster[0]?.ign || 'Leader'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          UID: {p.profiles?.free_fire_uid || teamRoster[0]?.ff_uid || 'N/A'}
                        </span>
                      </div>

                      {/* Teammates */}
                      {teamRoster.slice(1).map((tm: any, tIdx: number) => (
                        <div key={tIdx} className="flex justify-between items-center text-xs bg-[#151A23]/60 px-2.5 py-1.5 rounded-lg border border-white/5">
                          <span className="text-slate-300 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00E676]"></span>
                            {tm.ign}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">UID: {tm.ff_uid}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'stream' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6 text-center space-y-4">
          <h3 className="font-bold text-white text-base flex items-center justify-center gap-2">
            <Youtube size={20} className="text-red-500" /> Official Tournament Live Stream
          </h3>
          {tournament.youtube_live_url ? (
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/10">
              <iframe
                src={tournament.youtube_live_url.replace('watch?v=', 'embed/')}
                title="Live Stream"
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-8">Live stream link will appear when the custom room goes live.</p>
          )}
        </div>
      )}

      {/* Dynamic Squad / Duo / Solo Registration Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#151A23] border border-white/15 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl relative my-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-[#FF4D00] tracking-wider">
                  {tournament.game_mode} Registration
                </span>
                <h3 className="text-base font-black text-white uppercase mt-0.5">
                  Enter Player Details ({requiredCount} {requiredCount > 1 ? 'Players' : 'Player'})
                </h3>
              </div>
              <button
                onClick={() => setShowJoinModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg bg-white/5"
              >
                <X size={18} />
              </button>
            </div>

            {/* Slots Booked Badge */}
            <div className="bg-[#0B0E14] p-3 rounded-2xl border border-white/5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Slots that will be booked:</span>
              <span className="font-black text-[#FF4D00] bg-[#FF4D00]/10 border border-[#FF4D00]/20 px-2.5 py-1 rounded-xl">
                +{requiredCount} Slots ({tournament.joined_slots || 0} ➔ {(tournament.joined_slots || 0) + requiredCount}/{tournament.max_slots})
              </span>
            </div>

            {modalError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Team Name input for Duo / Squad */}
            {requiredCount > 1 && (
              <div>
                <label className="text-xs text-slate-300 font-bold block mb-1">
                  Team Name <span className="text-[#FF4D00]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Team Venom, GodLike, Total Gaming"
                  className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]"
                />
              </div>
            )}

            {/* Player Inputs */}
            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {players.slice(0, requiredCount).map((p, idx) => (
                <div key={idx} className="space-y-2 bg-[#0B0E14] p-3.5 rounded-2xl border border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-white uppercase font-black flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${idx === 0 ? 'bg-[#FF4D00]' : 'bg-[#00E676]'}`}></span>
                      {idx === 0 ? 'Player 1 (Team Leader / You)' : `Player ${idx + 1} (Teammate)`}
                    </span>
                    {idx === 0 && (
                      <span className="text-[9px] uppercase font-bold text-[#FF4D00] bg-[#FF4D00]/10 px-2 py-0.5 rounded">
                        Leader
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Free Fire IGN (Game Name)</label>
                      <input
                        type="text"
                        placeholder="e.g. Raistar_07"
                        value={p.ign}
                        onChange={(e) => handlePlayerChange(idx, 'ign', e.target.value)}
                        className="w-full bg-[#151A23] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Free Fire UID (Numbers)</label>
                      <input
                        type="text"
                        placeholder="e.g. 1984729104"
                        value={p.ff_uid}
                        onChange={(e) => handlePlayerChange(idx, 'ff_uid', e.target.value)}
                        className="w-full bg-[#151A23] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#FF4D00]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Confirm Button */}
            <div className="pt-2">
              <button
                onClick={executeJoin}
                disabled={joining}
                className="w-full py-3.5 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#FF4D00]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {joining ? 'Registering Team...' : `CONFIRM REGISTRATION & BOOK ${requiredCount} SLOTS`}
              </button>
              <p className="text-[10px] text-slate-500 text-center mt-2">
                Make sure all Free Fire UIDs are 100% correct. Room details will unlock in My Matches.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
