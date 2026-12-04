import { supabase } from '@/lib/supabaseClient';

const VAPID_PUBLIC = 'BL8iu8__kMQGPDXnQuH54qVazXnX-T1ZTOxD95bBDa7nnTgxqPVNYtBr1CWYp1FjO0iUws4W7pRgpCOAnogq6KU';

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export function isIos() {
  return typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
}

// 'unsupported' | 'denied' | 'default' | 'granted'
export function pushPermission(): string {
  if (!pushSupported()) return 'unsupported';
  return Notification.permission;
}

export async function isSubscribed(): Promise<boolean> {
  try {
    if (!pushSupported()) return false;
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    return !!sub;
  } catch {
    return false;
  }
}

// Ask permission, subscribe and save the subscription for this account.
export async function enablePush(): Promise<{ ok: boolean; message: string }> {
  try {
    if (!pushSupported()) {
      return { ok: false, message: isIos() && !isStandalone()
        ? 'On iPhone, first tap Share > Add to Home Screen, then open the app from there.'
        : 'This browser does not support phone notifications.' };
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { ok: false, message: 'Please login first.' };

    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return { ok: false, message: 'Notifications are blocked. Allow them in your browser settings.' };

    const reg = (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js'));
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
      });
    }
    const j: any = sub.toJSON();
    const { error } = await supabase.from('push_subscriptions').upsert(
      { user_id: session.user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth },
      { onConflict: 'endpoint' }
    );
    if (error) throw error;
    return { ok: true, message: 'Phone notifications are ON.' };
  } catch (e: any) {
    return { ok: false, message: e?.message || 'Could not turn on notifications.' };
  }
}

export async function disablePush() {
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      await sub.unsubscribe();
    }
  } catch {}
}
