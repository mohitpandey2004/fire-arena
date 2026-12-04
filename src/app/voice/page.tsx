"use client";
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, MicOff, PhoneOff, Copy, Check, Share2, Crown, UserX, VolumeX, Headphones, Plus, LogIn, Send, MessageCircle, Users, Bluetooth, Smartphone } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useVoice } from '@/components/VoiceProvider';

export default function VoicePage() {
  const router = useRouter();
  const v = useVoice();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [roomName, setRoomName] = useState('');
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState('');
  const chatEnd = useRef<HTMLDivElement>(null);
  const inRoom = v.status === 'connected' && !!v.room;

  useEffect(() => {
    if (inRoom) {
      v.markChatRead();
      chatEnd.current?.scrollIntoView({ block: 'nearest' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.messages.length, inRoom]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setLoggedIn(!!session));
  }, []);

  const copyCode = () => {
    if (!v.room) return;
    navigator.clipboard.writeText(v.room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareCode = async () => {
    if (!v.room) return;
    const text = `Fire Arena voice room: ${v.room.name}\nCode: ${v.room.code}\nApp: https://fire-arena-alpha.vercel.app/voice`;
    try {
      if (navigator.share) await navigator.share({ text });
      else copyCode();
    } catch {
      // cancelled
    }
  };

  if (loggedIn === false) {
    return (
      <div className="max-w-md mx-auto bg-[#151A23] border border-white/10 rounded-3xl p-6 text-center space-y-3">
        <Headphones className="mx-auto text-[#FF4D00]" />
        <p className="text-sm text-slate-300">Voice room use karne ke liye pehle login karo.</p>
        <button onClick={() => router.push('/auth')} className="px-5 py-2.5 bg-[#FF4D00] text-black font-black text-xs uppercase rounded-xl">
          Login
        </button>
      </div>
    );
  }

  // ---------- inside a room ----------
  if (v.status === 'connected' && v.room) {
    return (
      <div className="max-w-md mx-auto space-y-4">
        <div className="bg-[#151A23] border border-[#00E676]/30 rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase text-[#00E676]">🎧 Voice Room</span>
              <h1 className="text-lg font-black text-white truncate">{v.room.name}</h1>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Code</span>
              <span className="font-mono font-black text-[#FFB800] tracking-widest text-lg">{v.room.code}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={copyCode} className="flex-1 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5">
              {copied ? <Check size={13} className="text-[#00E676]" /> : <Copy size={13} />} Code copy
            </button>
            <button onClick={shareCode} className="flex-1 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5">
              <Share2 size={13} /> Share karo
            </button>
          </div>
        </div>

        {v.isHost && (
          <div className="bg-[#151A23] border border-[#FFB800]/30 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black uppercase text-white">Room me kitne log?</div>
              <div className="text-[10px] text-slate-400">Itne se zyada log join nahi kar paayenge.</div>
            </div>
            <select
              value={v.room.max_participants || 10}
              onChange={(e) => v.setMaxParticipants(Number(e.target.value))}
              className="bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm font-black text-[#FFB800]"
            >
              {[2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        )}

        <div className="bg-[#151A23] border border-white/10 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase text-slate-400">
            {v.headsetLabel ? <Bluetooth size={14} className="text-[#00E676]" /> : <Smartphone size={14} />} Audio device
          </div>
          <div className={`text-xs font-bold ${v.headsetLabel ? 'text-[#00E676]' : 'text-slate-300'}`}>
            {v.headsetLabel ? `🎧 Connected: ${v.headsetLabel}` : '📱 Phone ka speaker aur mic'}
          </div>
          {v.mics.length > 1 && (
            <label className="block text-[10px] text-slate-400 uppercase font-bold">
              Mic
              <select
                value={v.activeMic}
                onChange={(e) => v.selectMic(e.target.value)}
                className="mt-1 w-full bg-[#0B0E14] border border-white/10 rounded-xl px-2 py-2 text-xs text-white normal-case"
              >
                {v.mics.map((d) => (<option key={d.id} value={d.id}>{d.label}</option>))}
              </select>
            </label>
          )}
          {v.canSelectOutput && v.outputs.length > 1 && (
            <label className="block text-[10px] text-slate-400 uppercase font-bold">
              Speaker
              <select
                value={v.activeOutput}
                onChange={(e) => v.selectOutput(e.target.value)}
                className="mt-1 w-full bg-[#0B0E14] border border-white/10 rounded-xl px-2 py-2 text-xs text-white normal-case"
              >
                {v.outputs.map((d) => (<option key={d.id} value={d.id}>{d.label}</option>))}
              </select>
            </label>
          )}
          <p className="text-[10px] text-slate-500">Echo se bachne ke liye earphone/bluetooth lagao. Noise cancel aur echo cancel on hain.</p>
        </div>

        {(v.error || v.notice) && (
          <div
            onClick={v.clearMessages}
            className={`rounded-xl p-3 text-xs ${v.error ? 'bg-red-500/10 border border-red-500/30 text-red-300' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'}`}
          >
            {v.error || v.notice}
          </div>
        )}

        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-4 space-y-2">
          <h2 className="text-xs font-black uppercase text-slate-400 flex items-center gap-1.5"><Users size={13} /> Room me ({v.members.length}{v.room.max_participants ? `/${v.room.max_participants}` : ''})</h2>
          {v.members.map((m) => (
            <div
              key={m.identity}
              className={`flex items-center gap-3 bg-[#0B0E14] rounded-2xl p-3 border ${m.isSpeaking ? 'border-[#00E676]' : 'border-white/5'}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm ${m.isSpeaking ? 'bg-[#00E676] text-black' : 'bg-[#151A23] text-slate-300'}`}>
                {(m.name || 'P').charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                  {m.name}
                  {m.isMe && <span className="text-[9px] text-slate-400">(aap)</span>}
                  {m.isHost && <Crown size={13} className="text-[#FFB800]" />}
                </div>
                <div className="text-[10px] text-slate-500">{m.isMuted ? 'Mute' : m.isSpeaking ? 'Bol raha hai…' : 'Sun raha hai'}</div>
              </div>
              {m.isMuted ? <MicOff size={15} className="text-red-400" /> : <Mic size={15} className="text-[#00E676]" />}
              {v.isHost && !m.isMe && (
                <div className="flex gap-1.5">
                  <button onClick={() => v.muteMember(m.identity)} className="w-8 h-8 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center" aria-label="Mute">
                    <VolumeX size={14} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`${m.name} ko room se hatana hai?`)) v.kick(m.identity);
                    }}
                    className="w-8 h-8 rounded-full bg-red-500/15 text-red-400 flex items-center justify-center"
                    aria-label="Kick"
                  >
                    <UserX size={14} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="bg-[#151A23] border border-white/10 rounded-3xl p-4 space-y-2">
          <h2 className="text-xs font-black uppercase text-slate-400 flex items-center gap-1.5"><MessageCircle size={13} /> Live Chat</h2>
          <div className="h-48 overflow-y-auto space-y-1.5 pr-1">
            {v.messages.length === 0 && <p className="text-[11px] text-slate-500 text-center pt-16">Abhi koi message nahi. Pehla message bhejo.</p>}
            {v.messages.map((m) => (
              <div key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-3 py-1.5 text-xs ${m.mine ? 'bg-[#FF4D00] text-black' : 'bg-[#0B0E14] text-white border border-white/5'}`}>
                  {!m.mine && <div className="text-[9px] font-black text-[#FFB800] mb-0.5">{m.name}</div>}
                  <span className="break-words">{m.text}</span>
                </div>
              </div>
            ))}
            <div ref={chatEnd} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatText.trim()) return;
              v.sendChat(chatText);
              setChatText('');
            }}
            className="flex gap-2"
          >
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value.slice(0, 300))}
              placeholder="Message likho…"
              className="flex-1 bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="w-10 h-10 rounded-xl bg-[#FF4D00] text-black flex items-center justify-center" aria-label="Send">
              <Send size={16} />
            </button>
          </form>
          <p className="text-[9px] text-slate-600">Chat save nahi hoti. Room band hote hi sab gayab.</p>
        </div>

        <div className="flex items-center justify-center gap-4">
          <button
            onClick={v.toggleMic}
            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg ${v.micOn ? 'bg-[#00E676] text-black' : 'bg-red-500 text-white'}`}
            aria-label="Mic on/off"
          >
            {v.micOn ? <Mic size={26} /> : <MicOff size={26} />}
          </button>
          <button onClick={() => { if (!v.isHost) v.leaveRoom(); else if (confirm('Room band karke sabko hata dena hai? Room ka sara data delete ho jayega.')) v.endRoom(); }} className="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg" aria-label="Leave">
            <PhoneOff size={26} />
          </button>
        </div>
        <p className="text-[10px] text-slate-500 text-center">
          Dusre page par jaane ya app minimize karne par bhi awaaz chalu rahegi (phone ke hisaab se). Mic ki permission Allow rakhna.
        </p>
      </div>
    );
  }

  // ---------- lobby ----------
  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Headphones className="text-[#FF4D00]" />
        <h1 className="text-xl font-black italic text-white uppercase tracking-wider">Voice Room</h1>
      </div>

      {v.notice && (
        <div onClick={v.clearMessages} className="rounded-xl p-3 text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300">{v.notice}</div>
      )}
      {v.error && (
        <div onClick={v.clearMessages} className="rounded-xl p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-300">{v.error}</div>
      )}

      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-5 space-y-3">
        <h2 className="text-sm font-black uppercase text-white flex items-center gap-1.5"><LogIn size={15} className="text-[#FF4D00]" /> Code se join karo</h2>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
          placeholder="ROOM CODE"
          className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-3 text-center font-mono text-lg tracking-[0.3em] text-white"
        />
        <button
          disabled={v.status === 'connecting' || code.length < 4}
          onClick={() => v.joinRoom(code)}
          className="w-full py-3 bg-[#FF4D00] disabled:opacity-40 text-black font-black text-xs uppercase tracking-wider rounded-xl"
        >
          {v.status === 'connecting' ? 'Connect ho raha hai…' : 'Join Room'}
        </button>
      </div>

      <div className="bg-[#151A23] border border-white/10 rounded-3xl p-5 space-y-3">
        <h2 className="text-sm font-black uppercase text-white flex items-center gap-1.5"><Plus size={15} className="text-[#00E676]" /> Naya room banao</h2>
        <input
          value={roomName}
          onChange={(e) => setRoomName(e.target.value.slice(0, 30))}
          placeholder="Room ka naam (jaise Squad Practice)"
          className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
        />
        <button
          disabled={v.status === 'connecting' || !roomName.trim()}
          onClick={() => v.createRoom(roomName.trim())}
          className="w-full py-3 bg-[#00E676] disabled:opacity-40 text-black font-black text-xs uppercase tracking-wider rounded-xl"
        >
          {v.status === 'connecting' ? 'Ban raha hai…' : 'Room banao'}
        </button>
        <p className="text-[10px] text-slate-500">Room banate hi aap host ban jaoge. Room ke andar aap limit chun sakte ho ki kitne log aa sakte hain. Host kisi ko mute ya kick kar sakta hai.</p>
      </div>
    </div>
  );
}
