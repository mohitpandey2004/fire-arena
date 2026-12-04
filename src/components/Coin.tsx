import React from 'react';
import { Coins } from 'lucide-react';

// Coin icon shown in place of the rupee sign.
export function Coin({ s = 14 }: { s?: number }) {
  return <Coins size={s} className="inline-block align-[-2px] mr-0.5" />;
}

