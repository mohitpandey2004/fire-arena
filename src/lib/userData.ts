import { supabase } from '@/lib/supabaseClient';

// One shared fetch of "my profile + my wallet" so Header, theme and pages don't each ask the server again.
const PROFILE_COLS =
  'id,email,full_name,in_game_name,free_fire_uid,upi_id,avatar_url,bio,role,is_vip,vip_tier,vip_expires_at,theme_pref,referral_code,referred_by,matches_played,total_kills,total_wins,last_spin_at';

export type Me = { userId: string; email: string; profile: any; wallet: any } | null;

let cache: { at: number; userId: string; data: Me } | null = null;
let inflight: Promise<Me> | null = null;
const TTL = 10000; // 10 seconds

export function clearMe() {
  cache = null;
  inflight = null;
}

export function getMe(force = false): Promise<Me> {
  if (!force && cache && Date.now() - cache.at < TTL) return Promise.resolve(cache.data);
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { cache = null; return null; }
      const uid = session.user.id;
      const [p, w] = await Promise.all([
        supabase.from('profiles').select(PROFILE_COLS).eq('id', uid).maybeSingle(),
        supabase.from('wallets').select('deposit_balance,winning_balance,bonus_balance').eq('user_id', uid).maybeSingle(),
      ]);
      const data: Me = { userId: uid, email: session.user.email || '', profile: p.data, wallet: w.data };
      cache = { at: Date.now(), userId: uid, data };
      return data;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

