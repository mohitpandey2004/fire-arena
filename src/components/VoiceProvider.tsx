"use client";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Room } from 'livekit-client';
import { supabase } from '@/lib/supabaseClient';

export type VoiceMember = {
  identity: string;
  name: string;
  isSpeaking: boolean;
  isMuted: boolean;
  isHost: boolean;
  isMe: boolean;
};

type VoiceRoomInfo = { id: string; name: string; code: string; host_id: string; max_participants?: number };

export type AudioDev = { id: string; label: string };

export type ChatMessage = { id: string; from: string; name: string; text: string; ts: number; mine: boolean };

type VoiceCtx = {
  status: 'idle' | 'connecting' | 'connected';
  room: VoiceRoomInfo | null;
  members: VoiceMember[];
  isHost: boolean;
  micOn: boolean;
  error: string;
  notice: string;
  messages: ChatMessage[];
  unread: number;
  sendChat: (text: string) => Promise<void>;
  markChatRead: () => void;
  mics: AudioDev[];
  outputs: AudioDev[];
  activeMic: string;
  activeOutput: string;
  headsetLabel: string;
  canSelectOutput: boolean;
  selectMic: (id: string) => Promise<void>;
  selectOutput: (id: string) => Promise<void>;
  setMaxParticipants: (n: number) => Promise<void>;
  createRoom: (name: string, max?: number) => Promise<void>;
  joinRoom: (code: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  endRoom: () => Promise<void>;
  toggleMic: () => Promise<void>;
  kick: (identity: string) => Promise<void>;
  muteMember: (identity: string) => Promise<void>;
  clearMessages: () => void;
};

const Ctx = createContext<VoiceCtx | null>(null);

export function useVoice() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useVoice must be used inside VoiceProvider');
  return v;
}

const HEADSET_RE = /bluetooth|headset|headphone|earphone|earbud|airpods|buds|wired|hands-free|handsfree|usb|jabra|boat|noise/i;

// A very faint looping sound. It keeps the browser treating this tab as "playing audio",
// so Android does not freeze the call a few minutes after the app is minimized.
function makeKeepAliveAudio(): HTMLAudioElement | null {
  try {
    const rate = 8000;
    const secs = 5;
    const n = rate * secs;
    const buf = new ArrayBuffer(44 + n * 2);
    const v = new DataView(buf);
    const w = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin((2 * Math.PI * 40 * i) / rate) * 12), true);
    const el = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
    el.loop = true;
    el.volume = 1;
    (el as any).playsInline = true;
    return el;
  } catch {
    return null;
  }
}

async function callVoiceFunction(body: any) {
  const { data, error } = await supabase.functions.invoke('voice-token', { body });
  if (error) {
    let msg = error.message || 'Voice server error';
    try {
      const ctx: any = (error as any).context;
      if (ctx && typeof ctx.json === 'function') {
        const j = await ctx.json();
        if (j?.error) msg = j.error;
      }
    } catch {
      // keep default message
    }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const roomRef = useRef<Room | null>(null);
  const audioEls = useRef<Map<string, HTMLMediaElement>>(new Map());
  const hostIdRef = useRef<string>('');
  const keepAliveRef = useRef<HTMLAudioElement | null>(null);
  const manualLeaveRef = useRef(false);
  const lastCodeRef = useRef('');
  const retryRef = useRef(0);
  const rejoinRef = useRef<((code: string) => Promise<void>) | null>(null);
  const leaveRef = useRef<(() => Promise<void>) | null>(null);

  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const [room, setRoom] = useState<VoiceRoomInfo | null>(null);
  const [members, setMembers] = useState<VoiceMember[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [mics, setMics] = useState<AudioDev[]>([]);
  const [outputs, setOutputs] = useState<AudioDev[]>([]);
  const [activeMic, setActiveMic] = useState('');
  const [activeOutput, setActiveOutput] = useState('');
  const canSelectOutput = typeof window !== 'undefined' && typeof (HTMLMediaElement.prototype as any).setSinkId === 'function';

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const ins = list.filter((d) => d.kind === 'audioinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || `Mic ${i + 1}` }));
      const outs = list.filter((d) => d.kind === 'audiooutput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || `Speaker ${i + 1}` }));
      setMics(ins);
      setOutputs(outs);
      const r = roomRef.current;
      if (r) {
        setActiveMic(r.getActiveDevice('audioinput') || '');
        setActiveOutput(r.getActiveDevice('audiooutput') || '');
      }
    } catch {
      // device list not available
    }
  }, []);

  const refreshMembers = useCallback(() => {
    const r = roomRef.current;
    if (!r) {
      setMembers([]);
      return;
    }
    const list: VoiceMember[] = [];
    const push = (p: any, isMe: boolean) => {
      list.push({
        identity: p.identity,
        name: p.name || 'Player',
        isSpeaking: !!p.isSpeaking,
        isMuted: !p.isMicrophoneEnabled,
        isHost: p.identity === hostIdRef.current,
        isMe,
      });
    };
    push(r.localParticipant, true);
    r.remoteParticipants.forEach((p) => push(p, false));
    list.sort((a, b) => Number(b.isHost) - Number(a.isHost) || Number(b.isMe) - Number(a.isMe));
    setMembers(list);
    setMicOn(r.localParticipant.isMicrophoneEnabled);
  }, []);

  const cleanup = useCallback(() => {
    audioEls.current.forEach((el) => {
      try {
        el.remove();
      } catch {
        // ignore
      }
    });
    audioEls.current.clear();
    try {
      keepAliveRef.current?.pause();
      keepAliveRef.current = null;
    } catch {
      // ignore
    }
    roomRef.current = null;
    setStatus('idle');
    setRoom(null);
    setMembers([]);
    setIsHost(false);
    setMessages([]);
    setUnread(0);
    try {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      }
    } catch {
      // ignore
    }
  }, []);

  const connectWith = useCallback(
    async (data: { token: string; url: string; room: VoiceRoomInfo; is_host: boolean }) => {
      // load the voice library only when someone actually joins a room (keeps the rest of the app fast)
      const { Room: LkRoom, RoomEvent, Track, DisconnectReason } = await import('livekit-client');
      const lk = new LkRoom({
        adaptiveStream: false,
        dynacast: true,
        audioCaptureDefaults: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          voiceIsolation: true,
        } as any,
        publishDefaults: { dtx: true, red: true, audioPreset: { maxBitrate: 32000 } },
      });
      roomRef.current = lk;
      hostIdRef.current = data.room.host_id;

      lk.on(RoomEvent.ParticipantConnected, refreshMembers)
        .on(RoomEvent.ParticipantDisconnected, refreshMembers)
        .on(RoomEvent.ActiveSpeakersChanged, refreshMembers)
        .on(RoomEvent.TrackMuted, refreshMembers)
        .on(RoomEvent.TrackUnmuted, refreshMembers)
        .on(RoomEvent.LocalTrackPublished, refreshMembers)
        .on(RoomEvent.LocalTrackUnpublished, refreshMembers)
        .on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
          if (track.kind === Track.Kind.Audio) {
            const el = track.attach();
            el.style.display = 'none';
            document.body.appendChild(el);
            audioEls.current.set(`${participant.identity}-${track.sid}`, el);
          }
          refreshMembers();
        })
        .on(RoomEvent.TrackUnsubscribed, (track, _pub, participant) => {
          track.detach().forEach((el) => el.remove());
          audioEls.current.delete(`${participant.identity}-${track.sid}`);
        })
        .on(RoomEvent.DataReceived, (payload: Uint8Array, participant: any, _kind: any, topic?: string) => {
          if (topic === 'cap') {
            try {
              const n = Number(JSON.parse(new TextDecoder().decode(payload))?.max);
              if (participant?.identity === hostIdRef.current && n >= 2 && n <= 20) {
                setRoom((r) => (r ? { ...r, max_participants: n } : r));
              }
            } catch {
              // ignore
            }
            return;
          }
          if (topic !== 'chat') return;
          try {
            const text = String(JSON.parse(new TextDecoder().decode(payload))?.t || '').slice(0, 300);
            if (!text) return;
            setMessages((prev) =>
              [...prev, { id: `${Date.now()}-${Math.random()}`, from: participant?.identity || '', name: participant?.name || 'Player', text, ts: Date.now(), mine: false }].slice(-100)
            );
            setUnread((n) => n + 1);
          } catch {
            // ignore bad message
          }
        })
        .on(RoomEvent.MediaDevicesChanged, refreshDevices)
        .on(RoomEvent.ActiveDeviceChanged, refreshDevices)
        .on(RoomEvent.Disconnected, (reason) => {
          const removed = reason === DisconnectReason.PARTICIPANT_REMOVED;
          const ended = reason === DisconnectReason.ROOM_DELETED;
          if (removed) setNotice('Host ne aapko room se hata diya.');
          else if (ended) setNotice('Host ne room band kar diya.');
          cleanup();
          // connection dropped by itself (app minimized, network change): join back automatically
          if (!removed && !ended && !manualLeaveRef.current && lastCodeRef.current && retryRef.current < 6) {
            retryRef.current += 1;
            setNotice('Connection toot gaya, dobara jud raha hai…');
            const code = lastCodeRef.current;
            setTimeout(() => {
              if (!manualLeaveRef.current && !roomRef.current) rejoinRef.current?.(code);
            }, Math.min(1500 * retryRef.current, 8000));
          }
        });

      await lk.connect(data.url, data.token);
      try {
        await lk.startAudio();
      } catch {
        // browser may need another tap; speaker will start on next interaction
      }
      await lk.localParticipant.setMicrophoneEnabled(true);

      // keep the call alive in background
      try {
        if (!keepAliveRef.current) keepAliveRef.current = makeKeepAliveAudio();
        keepAliveRef.current?.play().catch(() => {});
      } catch {
        // ignore
      }
      retryRef.current = 0;
      refreshDevices();

      setRoom(data.room);
      setIsHost(!!data.is_host);
      setStatus('connected');
      refreshMembers();

      // Helps Android keep the call alive when the app is minimized
      try {
        if ('mediaSession' in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: `Voice: ${data.room.name}`,
            artist: 'Fire Arena',
          });
          navigator.mediaSession.playbackState = 'playing';
          const noop = () => { keepAliveRef.current?.play().catch(() => {}); };
          navigator.mediaSession.setActionHandler('play', noop);
          navigator.mediaSession.setActionHandler('pause', noop);
          try { navigator.mediaSession.setActionHandler('hangup' as any, () => { leaveRef.current?.(); }); } catch { /* not supported */ }
        }
      } catch {
        // ignore
      }
    },
    [cleanup, refreshMembers, refreshDevices]
  );

  const joinRoom = useCallback(
    async (code: string) => {
      if (roomRef.current) return;
      setError('');
      manualLeaveRef.current = false;
      lastCodeRef.current = code;
      setStatus('connecting');
      try {
        const data = await callVoiceFunction({ action: 'join', code });
        await connectWith(data);
      } catch (e: any) {
        cleanup();
        const m = String(e?.message || e);
        setError(m.includes('Permission') || m.includes('NotAllowed') ? 'Mic ki permission do (browser me Allow dabao).' : m);
      }
    },
    [cleanup, connectWith]
  );
  rejoinRef.current = joinRoom;

  const createRoom = useCallback(
    async (name: string, max: number = 10) => {
      if (roomRef.current) return;
      setError('');
      setNotice('');
      const { data, error: rpcErr } = await supabase.rpc('create_voice_room', { p_name: name, p_max: max });
      if (rpcErr) {
        setError(rpcErr.message);
        return;
      }
      if (!data?.success) {
        setError(data?.error || 'Room nahi ban paya.');
        return;
      }
      await joinRoom(data.code);
    },
    [joinRoom]
  );

  const leaveRoom = useCallback(async () => {
    manualLeaveRef.current = true;
    lastCodeRef.current = '';
    const r = roomRef.current;
    if (r) await r.disconnect();
    cleanup();
  }, [cleanup]);

  leaveRef.current = leaveRoom;

  const selectMic = useCallback(async (id: string) => {
    const r = roomRef.current;
    if (!r) return;
    try {
      await r.switchActiveDevice('audioinput', id);
      setActiveMic(id);
    } catch {
      setError('Ye mic chalu nahi ho paya.');
    }
  }, []);

  const selectOutput = useCallback(async (id: string) => {
    const r = roomRef.current;
    if (!r) return;
    try {
      await r.switchActiveDevice('audiooutput', id);
      setActiveOutput(id);
    } catch {
      setError('Ye speaker chalu nahi ho paya.');
    }
  }, []);

  const endRoom = useCallback(async () => {
    if (!room) return;
    try {
      await callVoiceFunction({ action: 'end', room_id: room.id });
    } catch (e: any) {
      setError(String(e?.message || e));
    }
    await leaveRoom();
  }, [room, leaveRoom]);

  const sendChat = useCallback(async (text: string) => {
    const r = roomRef.current;
    const t = text.trim().slice(0, 300);
    if (!r || !t) return;
    try {
      await r.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ t })), { reliable: true, topic: 'chat' });
      setMessages((prev) =>
        [...prev, { id: `${Date.now()}-${Math.random()}`, from: r.localParticipant.identity, name: r.localParticipant.name || 'Aap', text: t, ts: Date.now(), mine: true }].slice(-100)
      );
    } catch {
      setError('Message nahi gaya, dubara try karo.');
    }
  }, []);

  const markChatRead = useCallback(() => setUnread(0), []);

  const setMaxParticipants = useCallback(
    async (n: number) => {
      const r = roomRef.current;
      if (!room || !r) return;
      if (n < r.remoteParticipants.size + 1) {
        setError(`Abhi room me ${r.remoteParticipants.size + 1} log hain, isse kam limit nahi ho sakti.`);
        return;
      }
      const { data, error: e } = await supabase.rpc('set_voice_room_max', { p_room_id: room.id, p_max: n });
      if (e || !data?.success) {
        setError(e?.message || data?.error || 'Limit set nahi hui.');
        return;
      }
      setRoom({ ...room, max_participants: n });
      setNotice(`Room limit ${n} log set ho gayi.`);
      try {
        await r.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ max: n })), { reliable: true, topic: 'cap' });
      } catch {
        // others will see the new limit on next join
      }
    },
    [room]
  );

  const toggleMic = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    await r.localParticipant.setMicrophoneEnabled(!r.localParticipant.isMicrophoneEnabled);
    refreshMembers();
  }, [refreshMembers]);

  const kick = useCallback(
    async (identity: string) => {
      if (!room) return;
      try {
        await callVoiceFunction({ action: 'kick', room_id: room.id, identity });
        setNotice('Player ko hata diya gaya.');
      } catch (e: any) {
        setError(String(e?.message || e));
      }
    },
    [room]
  );

  const muteMember = useCallback(
    async (identity: string) => {
      if (!room) return;
      try {
        await callVoiceFunction({ action: 'mute', room_id: room.id, identity });
      } catch (e: any) {
        setError(String(e?.message || e));
      }
    },
    [room]
  );

  // when the app comes back to the front: wake the audio again; keep device list fresh
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const r = roomRef.current;
      if (r) {
        r.startAudio().catch(() => {});
        keepAliveRef.current?.play().catch(() => {});
      }
    };
    const onDev = () => { if (roomRef.current) refreshDevices(); };
    document.addEventListener('visibilitychange', onVisible);
    try { navigator.mediaDevices?.addEventListener('devicechange', onDev); } catch { /* ignore */ }
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      try { navigator.mediaDevices?.removeEventListener('devicechange', onDev); } catch { /* ignore */ }
    };
  }, [refreshDevices]);

  const headsetLabel = (() => {
    const outHit = outputs.find((d) => HEADSET_RE.test(d.label));
    if (outHit) return outHit.label;
    const cur = mics.find((d) => d.id === activeMic) || mics.find((d) => HEADSET_RE.test(d.label));
    return cur && HEADSET_RE.test(cur.label) ? cur.label : '';
  })();

  // leave cleanly when the tab is closed
  useEffect(() => {
    const onUnload = () => {
      roomRef.current?.disconnect();
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  return (
    <Ctx.Provider
      value={{
        status,
        room,
        members,
        isHost,
        micOn,
        error,
        notice,
        messages,
        unread,
        sendChat,
        markChatRead,
        mics,
        outputs,
        activeMic,
        activeOutput,
        headsetLabel,
        canSelectOutput,
        selectMic,
        selectOutput,
        setMaxParticipants,
        createRoom,
        joinRoom,
        leaveRoom,
        endRoom,
        toggleMic,
        kick,
        muteMember,
        clearMessages: () => {
          setError('');
          setNotice('');
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
