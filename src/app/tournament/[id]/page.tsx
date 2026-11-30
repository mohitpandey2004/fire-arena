"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { Trophy, Clock, Users, ShieldAlert, Youtube, CheckCircle2, UserPlus, X } from 'lucide-react';

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tournamentId = params?.id as string;

  const [tournament, setTournament] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'rules' | 'prizes' | 'players' | 'stream'>('rules');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [showSquadModal, setShowSquadModal] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teammates, setTeammates] = useState([
    { ign: '', ff_uid: '' },
    { ign: '', ff_uid: '' },
    { ign: '', ff_uid: '' },
  ]);

  useEffect(() => {
    async function loadTournament() {
      const { data: t } = await supabase
        .from('tournaments')
        .select('*')
        .eq('id', tournamentId)
        .single();
      if (t) setTournament(t);

      const { data: regs } = await supabase
        .from('tournament_registrations')
        .select('*, profiles(in_game_name, free_fire_uid)')
        .eq('tournament_id', tournamentId)
        .order('slot_number', { ascending: true });
      if (regs) setParticipants(regs);

      setLoading(false);
    }
    loadTournament();
  }, [tournamentId]);

  const handleJoin = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/auth');
      return;
    }

    if (tournament?.game_mode === 'Squad' || tournament?.game_mode === 'Duo') {
      setShowSquadModal(true);
      return;
    }

    executeJoin([]);
  };

  const executeJoin = async (teammatePayload: any[]) => {
    setJoining(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { data, error } = await supabase.rpc('join_tournament_atomic', {
        p_tournament_id: tournamentId,
        p_user_id: session?.user.id,
        p_team_name: teamName || null,
        p_teammate_details: teammatePayload,
      });

      if (error) throw error;
      if (data && !data.success) {
        throw new Error(data.error);
      }

      alert('Successfully registered for tournament!');
      setShowSquadModal(false);
      router.push('/my-matches');
    } catch (err: any) {
      alert(err.message || 'Failed to join tournament');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading Tournament Details...</div>;
  if (!tournament) return <div className="text-center py-12 text-red-400">Tournament not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FF4D00] px-2 py-0.5 rounded bg-[#FF4D00]/10 border border-[#FF4D00]/20">
              {tournament.map_name} • {tournament.game_mode}
            </span>
            <h1 className="text-2xl font-black text-white mt-2">{tournament.title}</h1>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <Clock size={13} className="text-[#FFB800]" /> Match Time: {new Date(tournament.match_time).toLocaleString()}
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 uppercase block">Prize Pool</span>
            <span className="text-3xl font-black text-[#FFB800]">₹{tournament.prize_pool}</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 bg-[#0B0E14] p-3 rounded-2xl border border-white/5 mt-6 text-center">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Entry Fee</span>
            <span className="text-sm font-black text-white">{Number(tournament.entry_fee) === 0 ? 'FREE' : `₹${tournament.entry_fee}`}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Per Kill</span>
            <span className="text-sm font-black text-[#00E676]">₹{tournament.per_kill_reward}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase">Slots</span>
            <span className="text-sm font-black text-[#FF4D00]">{tournament.joined_slots}/{tournament.max_slots}</span>
          </div>
        </div>

        {/* Join Button */}
        <div className="mt-6">
          <button
            onClick={handleJoin}
            disabled={joining || tournament.joined_slots >= tournament.max_slots}
            className="w-full py-4 bg-gradient-to-r from-[#FF4D00] to-[#FF7700] hover:brightness-110 text-black font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-[#FF4D00]/30 transition-all flex items-center justify-center gap-2"
          >
            {joining ? 'Processing...' : tournament.joined_slots >= tournament.max_slots ? 'MATCH SLOTS FULL' : 'CONFIRM & JOIN MATCH'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2">
        {[
          { id: 'rules', label: 'Overview & Rules' },
          { id: 'prizes', label: 'Prize Distribution' },
          { id: 'players', label: `Joined Players (${participants.length})` },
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

      {activeTab === 'prizes' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6 space-y-3">
          <h3 className="font-bold text-white text-base mb-2">Rank Breakdown</h3>
          <div className="divide-y divide-white/5 text-sm">
            <div className="flex justify-between py-2"><span className="text-slate-300">Rank #1 (Booyah)</span><span className="font-bold text-[#FFB800]">₹1,200</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-300">Rank #2</span><span className="font-bold text-white">₹600</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-300">Rank #3</span><span className="font-bold text-white">₹300</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-300">Per Kill Bounty</span><span className="font-bold text-[#00E676]">₹{tournament.per_kill_reward} per kill</span></div>
          </div>
        </div>
      )}

      {activeTab === 'players' && (
        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {participants.map((p, idx) => (
              <div key={p.id} className="bg-[#0B0E14] p-3 rounded-xl border border-white/5 flex items-center gap-3">
                <span className="text-xs font-mono text-[#FF4D00] font-black">#{idx + 1}</span>
                <div>
                  <h4 className="text-xs font-bold text-white">{p.profiles?.in_game_name || 'Player'}</h4>
                  <p className="text-[10px] text-slate-500 font-mono">UID: {p.profiles?.free_fire_uid}</p>
                </div>
              </div>
            ))}
          </div>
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

      {/* Squad / Duo Teammates Modal */}
      {showSquadModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#151A23] border border-white/10 rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-white uppercase">Enter Teammate Details</h3>
              <button onClick={() => setShowSquadModal(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>

            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Team Name</label>
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Team Venom"
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            {teammates.slice(0, tournament.game_mode === 'Duo' ? 1 : 3).map((tm, idx) => (
              <div key={idx} className="space-y-1 bg-[#0B0E14] p-3 rounded-xl border border-white/5">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Teammate #{idx + 2}</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="IGN"
                    value={tm.ign}
                    onChange={(e) => {
                      const updated = [...teammates];
                      updated[idx].ign = e.target.value;
                      setTeammates(updated);
                    }}
                    className="bg-[#151A23] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Free Fire UID"
                    value={tm.ff_uid}
                    onChange={(e) => {
                      const updated = [...teammates];
                      updated[idx].ff_uid = e.target.value;
                      setTeammates(updated);
                    }}
                    className="bg-[#151A23] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            ))}

            <button
              onClick={() => executeJoin(teammates.filter(t => t.ign))}
              disabled={joining}
              className="w-full py-3 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
            >
              {joining ? 'Validating...' : 'CONFIRM SQUAD REGISTRATION'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
