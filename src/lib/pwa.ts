'use client';
import { useEffect, useState } from 'react';

let deferred: any = null;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
let started = false;

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('beforeinstallprompt', (e: any) => {
    e.preventDefault();
    deferred = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    try { localStorage.setItem('fa_pwa_installed', '1'); } catch {}
    notify();
  });
}
start();

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
}

export function usePwa() {
  const [, force] = useState(0);
  useEffect(() => {
    start();
    const f = () => force((n) => n + 1);
    subs.add(f);
    if (isStandalone()) {
      try { localStorage.setItem('fa_pwa_installed', '1'); } catch {}
    }
    f();
    return () => { subs.delete(f); };
  }, []);

  let installedBefore = false;
  try { installedBefore = typeof window !== 'undefined' && localStorage.getItem('fa_pwa_installed') === '1'; } catch {}

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  return {
    standalone: isStandalone(),
    canPrompt: !!deferred,
    installedBefore,
    isIOS: /iphone|ipad|ipod/i.test(ua),
    async install(): Promise<boolean> {
      if (!deferred) return false;
      deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      notify();
      return outcome === 'accepted';
    },
  };
}

