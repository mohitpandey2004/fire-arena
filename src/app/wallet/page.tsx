"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getMe } from '@/lib/userData';
import { useRouter } from 'next/navigation';
import {
  Wallet, ArrowDownCircle, ArrowUpCircle, ShieldCheck, Copy,
  CheckCircle2, AlertCircle, QrCode, ExternalLink, Coins
} from 'lucide-react';

const Coin = ({ s = 16 }: { s?: number }) => <Coins size={s} className="inline-block align-[-2px] mr-0.5" />;

export default function WalletPage() {
  const router = useRouter();
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'balances' | 'add' | 'withdraw'>('balances');
  const [amount, setAmount] = useState('50');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('200');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  // Dynamic Admin UPI & QR from Supabase Platform Settings
  const [adminUpi, setAdminUpi] = useState('8102584930@pthdfc');
  const [customQrUrl, setCustomQrUrl] = useState<string | null>(null);

  const loadWalletData = async (force = false) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/auth');
        return;
      }

      const [settingsRes, me, txRes] = await Promise.all([
        supabase.from('platform_settings').select('*').limit(1).maybeSingle(),
        getMe(force),
        supabase.from('transactions').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(15),
      ]);

      const settings: any = settingsRes.data;
      if (settings) {
        const fetchedUpi = settings.admin_upi || settings.upi_id;
        if (fetchedUpi && fetchedUpi.trim()) {
          setAdminUpi(fetchedUpi.trim());
        }
        const fetchedQr = settings.admin_qr_url || settings.qr_code_url;
        if (fetchedQr && fetchedQr.trim().length > 5 && !fetchedQr.includes('your-qr.png')) {
          setCustomQrUrl(fetchedQr.trim());
        }
      }
      if (me?.profile) setProfile(me.profile);
      if (me?.wallet) setWallet(me.wallet);
      if (txRes.data) setTransactions(txRes.data);
    } catch (err) {
      console.error('Wallet load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWalletData();
  }, []);

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(adminUpi);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- 1. Deposit Submission (Anti-Fraud Unique UTR) ---
  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (utrNumber.trim().length !== 12) {
      alert('Please enter a valid 12-digit UPI UTR number.');
      return;
    }
    if (!Number.isFinite(Number(amount)) || Number(amount) < 10) {
      alert('Minimum deposit amount is 10 Coins.');
      return;
    }
    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.from('deposits').insert({
        user_id: session?.user.id,
        amount: Number(amount),
        utr_number: utrNumber.trim(),
        screenshot_url: screenshotUrl || null,
        status: 'pending',
      });

      if (error) {
        if (error.code === '23505') {
          throw new Error('This 12-digit UTR has already been submitted! Duplicate UTRs are strictly blocked by the anti-fraud system.');
        }
        throw error;
      }

      alert('Deposit submitted successfully! Admin will verify and credit your Deposit Coins within 5 minutes.');
      setUtrNumber('');
      setActiveTab('balances');
      loadWalletData(true);
      window.dispatchEvent(new Event('fa-wallet-change'));
    } catch (err: any) {
      alert(err.message || 'Deposit submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  // --- 2. Secure Withdrawal Flow ---
  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const withdrawNum = Number(withdrawAmount);
    if (withdrawNum < 50) {
      alert('Minimum withdrawal amount is 50 Coins.');
      return;
    }
    const currentWinning = Number(wallet?.winning_balance) || 0;
    if (withdrawNum > currentWinning) {
      alert(`Insufficient Winning Coins balance! Available: ${currentWinning.toFixed(2)} Coins.`);
      return;
    }
    if (!profile?.upi_id || profile.upi_id === 'Not Set') {
      alert('Please set your UPI ID in your Profile before requesting a withdrawal.');
      router.push('/profile');
      return;
    }

    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      // Immediate deduction from winning_balance
      const newWinning = currentWinning - withdrawNum;
      const { error: wallError } = await supabase
        .from('wallets')
        .update({ winning_balance: newWinning })
        .eq('user_id', session.user.id);

      if (wallError) throw wallError;

      // Insert pending withdrawal record
      const { error: withError } = await supabase.from('withdrawals').insert({
        user_id: session.user.id,
        amount: withdrawNum,
        upi_id: profile.upi_id,
        is_vip_priority: profile.is_vip || false,
        status: 'pending',
      });

      if (withError) throw withError;

      // Record transaction
      await supabase.from('transactions').insert({
        user_id: session.user.id,
        type: 'withdrawal',
        wallet_type: 'winning',
        amount: withdrawNum,
        status: 'pending',
        description: `Withdrawal to ${profile.upi_id} (Processing)`,
      });

      alert(`Withdrawal request of ${withdrawNum} Coins submitted! Payout will be sent to your UPI ID: ${profile.upi_id}.`);
      setActiveTab('balances');
      loadWalletData(true);
      window.dispatchEvent(new Event('fa-wallet-change'));
    } catch (err: any) {
      alert(err.message || 'Withdrawal failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#FF4D00] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 text-xs font-mono uppercase tracking-widest">Accessing Secure Vault...</p>
        </div>
      </div>
    );
  }

  const totalBalance = (Number(wallet?.deposit_balance) || 0) + (Number(wallet?.winning_balance) || 0) + (Number(wallet?.bonus_balance) || 0);
  const upiPayUrl = `upi://pay?pa=${adminUpi}&pn=Mohit%20Pandey&am=${Number(amount || 0).toFixed(2)}&cu=INR`;
  const generatedQrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiPayUrl)}`;
  const finalQrUrl = customQrUrl || generatedQrCodeUrl;

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      {/* 3-Balance Overview Card */}
      <div className="bg-gradient-to-br from-[#151A23] to-[#0B0E14] border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <div className="flex justify-between items-start mb-6">
          <div>
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Total Available Balance</span>
            <span className="text-3xl font-black whitespace-nowrap text-white mt-1 block"><Coin s={22} />{totalBalance.toFixed(2)}</span>
            
          </div>
          <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
            <Wallet className="text-[#FFB800]" size={28} />
          </div>
        </div>

        {/* 3 Balances Grid */}
        <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/10">
          <div className="bg-[#0B0E14]/80 p-3 rounded-2xl border border-white/5">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Deposit Coins</span>
            <span className="text-sm font-black whitespace-nowrap text-white mt-0.5 block"><Coin />{Number(wallet?.deposit_balance || 0).toFixed(2)}</span>
            <span className="text-[9px] text-slate-500 block mt-1">Match Joins Only</span>
          </div>
          <div className="bg-[#0B0E14]/80 p-3 rounded-2xl border border-[#00E676]/30">
            <span className="text-[10px] text-[#00E676] uppercase font-bold block">Winning Coins</span>
            <span className="text-sm font-black whitespace-nowrap text-[#00E676] mt-0.5 block"><Coin />{Number(wallet?.winning_balance || 0).toFixed(2)}</span>
            <span className="text-[9px] text-green-400/80 block mt-1">100% Withdrawable</span>
          </div>
          <div className="bg-[#0B0E14]/80 p-3 rounded-2xl border border-[#FFB800]/30">
            <span className="text-[10px] text-[#FFB800] uppercase font-bold block">Bonus Coins</span>
            <span className="text-sm font-black whitespace-nowrap text-[#FFB800] mt-0.5 block"><Coin />{Number(wallet?.bonus_balance || 0).toFixed(2)}</span>
            <span className="text-[9px] text-amber-400/80 block mt-1">Usable in Matches</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            onClick={() => setActiveTab('add')}
            className={`py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
              activeTab === 'add'
                ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/25'
                : 'bg-white/5 text-white hover:bg-white/10'
            }`}
          >
            <ArrowDownCircle size={16} /> Add Coins
          </button>
          <button
            onClick={() => setActiveTab('withdraw')}
            className={`py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
              activeTab === 'withdraw'
                ? 'bg-[#00E676] text-black shadow-lg shadow-[#00E676]/25'
                : 'bg-white/5 text-white hover:bg-white/10'
            }`}
          >
            <ArrowUpCircle size={16} /> Withdraw Winnings
          </button>
        </div>
      </div>

      {/* --- ADD COINS (Dynamic UPI QR Code + Anti-Fraud UTR) --- */}
      {activeTab === 'add' && (
        <form onSubmit={handleDepositSubmit} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <QrCode size={18} className="text-[#FF4D00]" /> Step 1: Scan & Get Coins with Any UPI App
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('balances')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Back to Wallet
            </button>
          </div>

          {/* Quick Amount Chips */}
          <div className="space-y-2">
            <span className="text-xs text-slate-300 font-bold block">Select Deposit Amount</span>
            <div className="grid grid-cols-5 gap-2">
              {['10', '50', '100', '200', '500'].map((amt) => (
                <button
                  type="button"
                  key={amt}
                  onClick={() => setAmount(amt)}
                  className={`py-2 rounded-xl text-xs font-black transition-all ${
                    amount === amt ? 'bg-[#FF4D00] text-black shadow-lg shadow-[#FF4D00]/30' : 'bg-[#0B0E14] text-slate-300 border border-white/5 hover:border-white/20'
                  }`}
                >
                  <Coin />{amt}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">Ya apna amount (Min 10 Coins)</span>
              <input
                type="number"
                min="10"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white font-bold"
              />
            </div>
            {Number(amount) < 10 && (
              <p className="text-[11px] text-red-400">Minimum deposit 10 Coins hai.</p>
            )}
          </div>

          {/* Dynamic UPI QR Code Card */}
          <div className="bg-[#0B0E14] p-5 rounded-2xl border border-white/10 text-center space-y-3">
            <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">
              Scan with GPay, PhonePe, Paytm or BHIM
            </span>
            <div className="inline-block p-3 bg-white rounded-2xl shadow-xl max-w-full">
              <img
                src={finalQrUrl}
                alt="Dynamic UPI QR Code"
                className="max-w-[220px] max-h-[280px] w-auto h-auto rounded-lg object-contain mx-auto"
              />
            </div>
            <div className="text-sm font-black text-white">Amount: <span className="text-[#00E676]"><Coin />{amount}</span></div>

            {/* Mobile 1-Tap UPI Pay Link */}
            <div>
              <a
                href={upiPayUrl}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#FFB800] hover:bg-[#FFA500] text-black font-black text-xs uppercase rounded-xl transition-all shadow-lg hover:scale-105 active:scale-95"
              >
                <ExternalLink size={14} /> Open UPI App to Add {amount} Coins
              </a>
              <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                Button se payment fail ho to: UPI ID niche se Copy karo, apne UPI app me jaake {amount} manually bhejo, phir UTR daalo. Ya QR ka screenshot lekar app me "Scan from gallery" use karo.
              </p>
            </div>

            {/* Copyable Dynamic UPI ID */}
            <div className="pt-2 flex items-center justify-center gap-2 text-xs">
              <span className="text-slate-400">UPI ID:</span>
              <span className="font-mono font-bold text-white tracking-wide">{adminUpi}</span>
              <button
                type="button"
                onClick={handleCopyUPI}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-[#FFB800] flex items-center gap-1 transition-all"
              >
                {copied ? <CheckCircle2 size={12} className="text-[#00E676]" /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Step 2: Submit 12-Digit UTR */}
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Step 2: Submit 12-Digit UTR / Transaction ID</h3>
            <p className="text-xs text-slate-400">
              After successful UPI payment, copy the 12-digit UTR / Ref No from your payment receipt and paste below.
            </p>
            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">12-Digit UPI UTR Number</label>
              <input
                type="text"
                required
                maxLength={12}
                minLength={12}
                placeholder="e.g. 408271829102"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono tracking-widest focus:border-[#FF4D00] outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Payment Screenshot URL (Optional)</label>
              <input
                type="url"
                placeholder="https://..."
                value={screenshotUrl}
                onChange={(e) => setScreenshotUrl(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-xs text-white font-mono focus:border-[#FF4D00] outline-none"
              />
            </div>
          </div>

          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-[11px] text-red-300 flex items-start gap-2">
            <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400" />
            <span>Anti-Fraud Notice: Duplicate UTR submissions are permanently logged and blocked. Submitting fake UTRs leads to immediate account ban.</span>
          </div>

          <button
            type="submit"
            disabled={submitting || utrNumber.length !== 12 || Number(amount) < 10}
            className="w-full py-3.5 bg-[#FF4D00] hover:bg-[#FF5500] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#FF4D00]/25 disabled:opacity-50 hover:scale-[1.01]"
          >
            {submitting ? 'Verifying...' : 'Submit Deposit for Verification'}
          </button>
        </form>
      )}

      {/* --- WITHDRAW WINNINGS FLOW --- */}
      {activeTab === 'withdraw' && (
        <form onSubmit={handleWithdrawSubmit} className="bg-[#151A23] border border-white/10 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ArrowUpCircle size={18} className="text-[#00E676]" /> Withdraw Winning Coins
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('balances')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Back to Wallet
            </button>
          </div>

          <div className="bg-[#0B0E14] p-4 rounded-2xl border border-[#00E676]/20">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Withdrawable Winning Coins</span>
            <span className="text-2xl font-black whitespace-nowrap text-[#00E676] mt-1 block"><Coin s={20} />{Number(wallet?.winning_balance || 0).toFixed(2)}</span>
            <span className="text-[10px] text-slate-500 mt-1 block">Transferred directly to your saved UPI ID</span>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-300 block mb-1 uppercase">Withdrawal Amount (Min 50 Coins)</label>
            <input
              type="number"
              min="50"
              max={Number(wallet?.winning_balance || 0)}
              required
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono focus:border-[#00E676] outline-none"
            />
          </div>

          <div className="bg-[#0B0E14] p-4 rounded-2xl border border-white/5 space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Destination UPI ID</span>
            <div className="font-mono text-sm font-bold text-white">{profile?.upi_id || 'No UPI ID saved in profile'}</div>
            {(!profile?.upi_id || profile.upi_id === 'Not Set') && (
              <button
                type="button"
                onClick={() => router.push('/profile')}
                className="text-xs text-[#FF4D00] underline font-bold mt-1"
              >
                Go to Profile to set your UPI ID
              </button>
            )}
          </div>

          {profile?.is_vip && (
            <div className="p-3 bg-[#FFB800]/10 border border-[#FFB800]/30 rounded-xl text-xs text-[#FFB800] font-bold flex items-center gap-2">
              <span>⚡ VIP Priority Withdrawal Enabled: Your payout is prioritized at the top of the queue.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || Number(withdrawAmount) < 50 || Number(withdrawAmount) > Number(wallet?.winning_balance || 0)}
            className="w-full py-3.5 bg-[#00E676] hover:bg-[#00c868] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#00E676]/25 disabled:opacity-50"
          >
            {submitting ? 'Processing...' : `Request Payout of ${withdrawAmount} Coins`}
          </button>
        </form>
      )}

      {/* --- RECENT TRANSACTIONS LEDGER --- */}
      <div className="bg-[#151A23] border border-white/5 rounded-3xl p-6 space-y-4">
        <h3 className="text-xs font-black text-white uppercase tracking-wider">Transaction Ledger</h3>
        <div className="space-y-2">
          {transactions.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">No transactions recorded yet.</div>
          ) : (
            transactions.map((tx) => (
              <div key={tx.id} className="p-3 bg-[#0B0E14] rounded-2xl border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white capitalize">{tx.description || tx.type.replace('_', ' ')}</div>
                  <div className="text-[10px] text-slate-500">{new Date(tx.created_at).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className={`font-black ${
                    tx.type === 'deposit' || tx.type === 'match_winning' || tx.type === 'refund' || tx.type === 'pvp_winning' || tx.type === 'spin_reward'
                      ? 'text-[#00E676]'
                      : 'text-red-400'
                  }`}>
                    {tx.type === 'deposit' || tx.type === 'match_winning' || tx.type === 'refund' || tx.type === 'pvp_winning' || tx.type === 'spin_reward' ? '+' : '-'}<Coin s={12} />{tx.amount}
                  </div>
                  <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                    tx.status === 'completed' || tx.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                    tx.status === 'pending' ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {tx.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
