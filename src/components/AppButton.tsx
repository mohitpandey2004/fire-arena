"use client";
import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePwa } from '@/lib/pwa';

export function AppButton() {
  const pwa = usePwa();
  const [tip, setTip] = useState(false);

  // Already inside the installed app: nothing to show
  if (pwa.standalone) return null;

  const onClick = async () => {
    if (pwa.canPrompt) {
      await pwa.install();
    } else {
      setTip(true);
    }
  };

  const openMode = !pwa.canPrompt && pwa.installedBefore;

  return (
    <>
      <button
        onClick={onClick}
        aria-label={openMode ? 'Open app' : 'Install app'}
        className="h-8 sm:h-9 px-2 sm:px-3 rounded-full bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-[11px] uppercase tracking-wider flex items-center gap-1 shadow-md shadow-[#FF4D00]/30"
      >
        <Download size={14} />
        <span className="hidden sm:inline">{openMode ? 'Open App' : 'App'}</span>
      </button>

      {tip && (
        <div className="fixed inset-0 z-[100] bg-black/70 flex items-end sm:items-center justify-center p-4" onClick={() => setTip(false)}>
          <div className="w-full max-w-sm bg-[#151A23] border border-[#FF4D00]/40 rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-black text-white text-base">{openMode ? 'Open Fire Arena App' : 'Install Fire Arena App'}</h3>
              <button onClick={() => setTip(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>
            {openMode ? (
              <p className="text-sm text-slate-300">App already installed hai. Phone ki home screen ya app list se <b className="text-white">Fire Arena</b> icon kholo. App me room alerts aur fast open milega.</p>
            ) : pwa.isIOS ? (
              <ol className="text-sm text-slate-300 space-y-1.5 list-decimal pl-5">
                <li>Safari me ye site kholo</li>
                <li>Neeche <b className="text-white">Share</b> button dabao</li>
                <li><b className="text-white">Add to Home Screen</b> chuno</li>
              </ol>
            ) : (
              <ol className="text-sm text-slate-300 space-y-1.5 list-decimal pl-5">
                <li>Chrome ke upar <b className="text-white">3 dots (⋮)</b> dabao</li>
                <li><b className="text-white">Install app</b> ya <b className="text-white">Add to Home screen</b> chuno</li>
                <li>Install dabao, bas ho gaya</li>
              </ol>
            )}
            <button onClick={() => setTip(false)} className="mt-4 w-full py-2.5 rounded-xl bg-[#FF4D00] text-black font-black text-sm">OK</button>
          </div>
        </div>
      )}
    </>
  );
}

