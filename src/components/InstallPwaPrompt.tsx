"use client";
import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export function InstallPwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 lg:bottom-6 lg:right-6 lg:left-auto lg:w-96 z-50 p-4 bg-[#151A23] border border-[#FF4D00]/40 rounded-2xl shadow-2xl flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF4D00] to-[#FFB800] flex items-center justify-center font-black text-black text-lg">
          FA
        </div>
        <div>
          <h4 className="text-sm font-bold text-white">Install Fire Arena App</h4>
          <p className="text-xs text-slate-400">Add to home screen for 1-tap room alerts</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={handleInstall} className="px-3 py-1.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl flex items-center gap-1 shadow-lg shadow-[#FF4D00]/25">
          <Download size={13} /> Install
        </button>
        <button onClick={() => setShowPrompt(false)} className="p-1.5 text-slate-400 hover:text-white">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
