import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Download,
  FileText,
  Globe,
  History,
  LogOut,
  MessageSquare,
  Shield,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import { AccountMetrics, UserAccount } from '../types';
import { DisplayCurrency, formatDisplayAmount } from './CurrencySwitcherModal';

interface UserProfilePageProps {
  user: UserAccount;
  metrics: AccountMetrics;
  currency: DisplayCurrency;
  onNavigate: (tab: any, walletSubTab?: 'ACCOUNTS' | 'DEPOSIT' | 'WITHDRAW' | 'KYC' | 'LIMITS' | 'HISTORY') => void;
  onOpenCurrency: () => void;
  onOpenLegal: () => void;
  onOpenLearn: () => void;
  onLogout: () => void;
}

export const UserProfilePage: React.FC<UserProfilePageProps> = ({
  user,
  metrics,
  currency,
  onNavigate,
  onOpenCurrency,
  onOpenLegal,
  onOpenLearn,
  onLogout,
}) => {
  const isDesk = user.role === 'MANAGER' || user.role === 'ADMIN';
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [installMsg, setInstallMsg] = useState<string | null>(null);
  const [refCopied, setRefCopied] = useState(false);

  const referralCode = `ENOM-${user.id.slice(-6).toUpperCase()}`;
  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${referralCode}`
      : `https://enomoforex.com/?ref=${referralCode}`;

  const copyReferral = () => {
    navigator.clipboard?.writeText(referralLink).catch(() => {});
    setRefCopied(true);
    setTimeout(() => setRefCopied(false), 2000);
  };

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallWebApp = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      setInstallMsg('To install: tap your browser menu (⋮ or Share) → "Add to Home Screen" / "Install App".');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f17] p-4 sm:p-6 pb-24 lg:pb-8">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Groww-Style Profile Header Card */}
        <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">{user.name}</h1>
              <p className="text-xs text-slate-400">{user.email}</p>
              <div className="flex items-center gap-2 mt-1 text-[10px]">
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-semibold">
                  {user.vipLevel}
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 font-semibold">
                  {user.activeMode} ACCOUNT
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    user.kycStatus === 'VERIFIED'
                      ? 'bg-[#0ecb81]/15 text-[#0ecb81]'
                      : 'bg-slate-700/50 text-slate-300'
                  }`}
                >
                  KYC: {user.kycStatus}
                </span>
              </div>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-[11px] text-slate-400">Account Equity</div>
            <div className="text-lg font-mono font-bold text-white">
              {formatDisplayAmount(metrics.equity, currency)}
            </div>
          </div>
        </div>

        {/* Dedicated Quick Action Buttons: Deposit, Withdraw, KYC, Transactions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            onClick={() => onNavigate('WALLET', 'DEPOSIT')}
            className="p-3.5 rounded-2xl bg-[#121824] hover:bg-[#171f2e] border border-[#1f293a] flex items-center gap-2.5 text-left transition"
          >
            <div className="w-8 h-8 rounded-xl bg-[#0ecb81]/15 text-[#0ecb81] flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Deposit</div>
              <div className="text-[10px] text-slate-400">QR / Bank / Crypto</div>
            </div>
          </button>

          <button
            onClick={() => onNavigate('WALLET', 'WITHDRAW')}
            className="p-3.5 rounded-2xl bg-[#121824] hover:bg-[#171f2e] border border-[#1f293a] flex items-center gap-2.5 text-left transition"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Withdrawal</div>
              <div className="text-[10px] text-slate-400">Bank / UPI / Crypto</div>
            </div>
          </button>

          <button
            onClick={() => onNavigate('WALLET', 'KYC')}
            className="p-3.5 rounded-2xl bg-[#121824] hover:bg-[#171f2e] border border-[#1f293a] flex items-center gap-2.5 text-left transition"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">KYC</div>
              <div className="text-[10px] text-slate-400">{user.kycStatus}</div>
            </div>
          </button>

          <button
            onClick={() => onNavigate('WALLET', 'HISTORY')}
            className="p-3.5 rounded-2xl bg-[#121824] hover:bg-[#171f2e] border border-[#1f293a] flex items-center gap-2.5 text-left transition"
          >
            <div className="w-8 h-8 rounded-xl bg-slate-700/40 text-slate-300 flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Transactions</div>
              <div className="text-[10px] text-slate-400">Ledger &amp; Status</div>
            </div>
          </button>
        </div>

        {/* Referral / IB Partner Card */}
        <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-white">Refer &amp; Earn (IB Partner Program)</div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Share your partner link to invite traders. Code:{' '}
              <strong className="font-mono text-blue-400">{referralCode}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={referralLink}
              className="px-2.5 py-1.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-[11px] font-mono text-slate-300 w-52 sm:w-64"
            />
            <button
              type="button"
              onClick={copyReferral}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
            >
              {refCopied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

        {/* Menu List */}
        <div className="bg-[#121824] border border-[#1f293a] rounded-2xl divide-y divide-[#1a2233] overflow-hidden">
          <button
            onClick={() => onNavigate('WALLET')}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#171f2e] transition"
          >
            <div className="flex items-center gap-3">
              <Wallet className="w-4 h-4 text-blue-400" />
              <div>
                <div className="text-xs font-semibold text-white">Wallet, Deposit &amp; KYC</div>
                <div className="text-[11px] text-slate-400">Switch Demo/Live, Leverage 1:{user.leverage}, Daily Limits</div>
              </div>
            </div>
            <span className="text-xs text-slate-500">→</span>
          </button>

          <button
            onClick={onOpenCurrency}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#171f2e] transition"
          >
            <div className="flex items-center gap-3">
              <Globe className="w-4 h-4 text-[#0ecb81]" />
              <div>
                <div className="text-xs font-semibold text-white">Display Currency</div>
                <div className="text-[11px] text-slate-400">Currently showing in {currency}</div>
              </div>
            </div>
            <span className="text-xs text-blue-400 font-semibold">{currency}</span>
          </button>

          <button
            onClick={onOpenLearn}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#171f2e] transition"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="w-4 h-4 text-blue-400" />
              <div>
                <div className="text-xs font-semibold text-white">Learn Forex Guide</div>
                <div className="text-[11px] text-slate-400">Pips, Lots, Margin, Spread &amp; SL/TP explained</div>
              </div>
            </div>
            <span className="text-xs text-slate-500">→</span>
          </button>

          <button
            onClick={() => onNavigate('SUPPORT')}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#171f2e] transition"
          >
            <div className="flex items-center gap-3">
              <MessageSquare className="w-4 h-4 text-slate-300" />
              <div>
                <div className="text-xs font-semibold text-white">Support Helpdesk</div>
                <div className="text-[11px] text-slate-400">Open tickets &amp; talk to Brokerage Desk</div>
              </div>
            </div>
            <span className="text-xs text-slate-500">→</span>
          </button>

          <button
            onClick={onOpenLegal}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#171f2e] transition"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-4 h-4 text-slate-400" />
              <div>
                <div className="text-xs font-semibold text-white">Risk Disclosure &amp; Legal</div>
                <div className="text-[11px] text-slate-400">Terms, Privacy &amp; Margin Rules</div>
              </div>
            </div>
            <span className="text-xs text-slate-500">→</span>
          </button>

          <button
            onClick={handleInstallWebApp}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#171f2e] transition"
          >
            <div className="flex items-center gap-3">
              <Download className="w-4 h-4 text-[#0ecb81]" />
              <div>
                <div className="text-xs font-semibold text-white">Install Enomo Web App</div>
                <div className="text-[11px] text-slate-400">Add standalone app to Desktop or Mobile Home Screen</div>
              </div>
            </div>
            <span className="text-xs text-[#0ecb81] font-semibold">Install</span>
          </button>

          {installMsg && (
            <div className="px-5 py-2.5 text-[11px] text-blue-300 bg-blue-500/10">
              {installMsg}
            </div>
          )}

          {isDesk && (
            <button
              onClick={() => onNavigate('DESK')}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#171f2e] transition"
            >
              <div className="flex items-center gap-3">
                <Shield className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-xs font-semibold text-amber-300">{user.role} Desk Portal</div>
                  <div className="text-[11px] text-slate-400">Cashier approvals, KYC, Exposure &amp; Risk</div>
                </div>
              </div>
              <span className="text-xs text-amber-400 font-semibold">Open →</span>
            </button>
          )}
        </div>

        <button
          onClick={onLogout}
          className="w-full py-3 rounded-2xl bg-[#121824] hover:bg-rose-500/15 border border-[#1f293a] hover:border-rose-500/40 text-xs font-bold text-rose-400 flex items-center justify-center gap-2 transition"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-2">
          <ShieldCheck className="w-3.5 h-3.5" /> Protected by Enomo SecurityFirewall
        </div>
      </div>
    </div>
  );
};
