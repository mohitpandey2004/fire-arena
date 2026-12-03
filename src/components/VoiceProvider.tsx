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

  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const [room, setRoom] = useState<VoiceRoomInfo | null>(null);
  const [members, setMembers] = useState<VoiceMember[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unread, setUnread] = useState(0);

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
        audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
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
        .on(RoomEvent.Disconnected, (reason) => {
          if (reason === DisconnectReason.PARTICIPANT_REMOVED) {
            setNotice('Host ne aapko room se hata diya.');
          } else if (reason === DisconnectReason.ROOM_DELETED) {
            setNotice('Host ne room band kar diya.');
          }
          cleanup();
        });

      await lk.connect(data.url, data.token);
      try {
        await lk.startAudio();
      } catch {
        // browser may need another tap; speaker will start on next interaction
      }
      await lk.localParticipant.setMicrophoneEnabled(true);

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
        }
      } catch {
        // ignore
      }
    },
    [cleanup, refreshMembers]
  );

  const joinRoom = useCallback(
    async (code: string) => {
      if (roomRef.current) return;
      setError('');
      setNotice('');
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
    const r = roomRef.current;
    if (r) await r.disconnect();
    cleanup();
  }, [cleanup]);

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
