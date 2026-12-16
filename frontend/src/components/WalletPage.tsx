import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  Clock,
  Coins,
  Copy,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { DepositPaymentSettings, Transaction, UserAccount } from '../types';
import { apiFetch } from '../utils/api';
import { compressImageToDataUrl } from '../utils/imageUpload';

interface WalletPageProps {
  user: UserAccount;
  initialTab?: 'ACCOUNTS' | 'DEPOSIT' | 'WITHDRAW' | 'KYC' | 'LIMITS' | 'HISTORY';
  onOpenSupport?: () => void;
  onUpdated: () => void;
}

type DepositRail = 'UPI' | 'BANK' | 'CRYPTO';
type WithdrawMethod = 'UPI' | 'BANK' | 'CRYPTO';
type CryptoNetwork = 'USDT (TRC20)' | 'USDT (ERC20)' | 'USDT (BEP20)' | 'BTC (Bitcoin)';

const CRYPTO_DEPOSIT_WALLETS: Record<
  CryptoNetwork,
  { address: string; confirmations: string; note: string }
> = {
  'USDT (TRC20)': {
    address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    confirmations: '19 Tron confirmations (~1 min)',
    note: 'Send ONLY USDT on the TRON (TRC20) network.',
  },
  'USDT (ERC20)': {
    address: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    confirmations: '12 Ethereum confirmations (~3 mins)',
    note: 'Send ONLY USDT on the Ethereum (ERC20) network.',
  },
  'USDT (BEP20)': {
    address: '0x55d398326f99059fF775485246999027B3197955',
    confirmations: '15 BSC confirmations (~1 min)',
    note: 'Send ONLY USDT on BNB Smart Chain (BEP20).',
  },
  'BTC (Bitcoin)': {
    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    confirmations: '2 Bitcoin confirmations (~20 mins)',
    note: 'Send ONLY BTC on the Bitcoin mainnet.',
  },
};

export const WalletPage: React.FC<WalletPageProps> = ({
  user,
  initialTab = 'DEPOSIT',
  onOpenSupport,
  onUpdated,
}) => {
  const [tab, setTab] = useState<'ACCOUNTS' | 'DEPOSIT' | 'WITHDRAW' | 'KYC' | 'LIMITS' | 'HISTORY'>(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [paymentSettings, setPaymentSettings] = useState<DepositPaymentSettings | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Multi-step Deposit State
  const [depStep, setDepStep] = useState<'SELECT' | 'PAY_TIMER'>('SELECT');
  const [depRail, setDepRail] = useState<DepositRail>('UPI');
  const [depCryptoNet, setDepCryptoNet] = useState<CryptoNetwork>('USDT (TRC20)');
  const [depCurrency, setDepCurrency] = useState<'INR' | 'USD'>('INR');
  const [depInrAmount, setDepInrAmount] = useState('10000');
  const [depAmount, setDepAmount] = useState(() => (10000 / 85).toFixed(2));
  const [promoCode, setPromoCode] = useState('');
  const [utrRef, setUtrRef] = useState('');
  const [paymentScreenshot, setPaymentScreenshot] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(899); // 14:59
  const [depOrderRef, setDepOrderRef] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // FX-Trade-style Structured Withdrawal State
  const [wdMethod, setWdMethod] = useState<WithdrawMethod>('UPI');
  const [wdAmount, setWdAmount] = useState('100');
  const [wdUpiId, setWdUpiId] = useState('');
  const [wdBankName, setWdBankName] = useState('');
  const [wdAccName, setWdAccName] = useState(user.name);
  const [wdAccNum, setWdAccNum] = useState('');
  const [wdIfsc, setWdIfsc] = useState('');
  const [wdCryptoNet, setWdCryptoNet] = useState<CryptoNetwork>('USDT (TRC20)');
  const [wdCryptoAddr, setWdCryptoAddr] = useState('');

  // KYC & Limits
  const [docType, setDocType] = useState(user.kycDocType || 'Passport');
  const [docNumber, setDocNumber] = useState(user.kycDocNumber || '');
  const [docImage, setDocImage] = useState<string>(user.kycDocImage || '');
  const [lossLimit, setLossLimit] = useState(user.dailyLossLimit ? String(user.dailyLossLimit) : '');
  const [depositLimit, setDepositLimit] = useState(
    user.dailyDepositLimit ? String(user.dailyDepositLimit) : ''
  );

  const loadWalletData = async () => {
    try {
      const [ps, tx] = await Promise.all([
        apiFetch<{ paymentSettings: DepositPaymentSettings }>('/api/wallet/payment-settings'),
        apiFetch<{ transactions: Transaction[] }>('/api/wallet/transactions'),
      ]);
      setPaymentSettings(ps.paymentSettings);
      setTransactions(tx.transactions);
    } catch {}
  };

  useEffect(() => {
    loadWalletData();
  }, []);

  // Live countdown timer when on PAY_TIMER step
  useEffect(() => {
    if (tab !== 'DEPOSIT' || depStep !== 'PAY_TIMER') return;
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [tab, depStep]);

  // Generate QR code only for UPI & Crypto (Bank uses clean Wire/IMPS details without QR)
  useEffect(() => {
    if (depStep !== 'PAY_TIMER' || !paymentSettings) return;
    if (depRail === 'BANK') {
      setQrDataUrl('');
      return;
    }
    const usd = Number(depAmount) || 50;
    const inr = depCurrency === 'INR' ? Math.round(Number(depInrAmount) || usd * 85) : Math.round(usd * 85);
    const cryptoAddr = CRYPTO_DEPOSIT_WALLETS[depCryptoNet].address;
    const payload =
      depRail === 'UPI'
        ? `upi://pay?pa=${encodeURIComponent(paymentSettings.upiId)}&pn=${encodeURIComponent(
            paymentSettings.upiName
          )}&am=${inr}&cu=INR&tn=${encodeURIComponent(depOrderRef)}`
        : depCryptoNet === 'BTC (Bitcoin)'
        ? `bitcoin:${cryptoAddr}?amount=${(usd / 95000).toFixed(6)}`
        : cryptoAddr;

    QRCode.toDataURL(payload, { width: 220, margin: 2 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [depStep, depRail, depCryptoNet, depAmount, depOrderRef, paymentSettings]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const startDepositSession = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const amt = Number(depAmount) || 0;
    const min = paymentSettings?.minDepositUSD ?? 50;
    if (amt < min) {
      setMsg({ type: 'err', text: `Minimum deposit is $${min}.` });
      return;
    }
    if (depRail === 'CRYPTO') {
      if (!user.cryptoEnabled) {
        setMsg({
          type: 'err',
          text: 'Crypto transactions require Support Team activation. Please contact Support to enable Crypto.',
        });
        return;
      }
      if (amt < 1200) {
        setMsg({
          type: 'err',
          text: 'Crypto deposits are only supported for high-value transfers above ₹1,00,000 ($1,200 USD).',
        });
        return;
      }
    }
    setDepOrderRef(`ENM-DEP-${Math.floor(100000 + Math.random() * 900000)}`);
    setTimeLeft(899);
    setDepStep('PAY_TIMER');
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (timeLeft <= 0) {
      setMsg({ type: 'err', text: 'Payment session expired. Please restart deposit.' });
      return;
    }
    try {
      const methodLabel =
        depRail === 'UPI'
          ? 'UPI QR Instant'
          : depRail === 'CRYPTO'
          ? depCryptoNet
          : 'Bank Wire / IMPS';
      await apiFetch('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          amountUSD: Number(depAmount),
          method: methodLabel,
          utrRef: utrRef.trim() || undefined,
          paymentScreenshot: paymentScreenshot || undefined,
          promoCode: promoCode || undefined,
          notes: `Order ${depOrderRef}`,
        }),
      });
      setUtrRef('');
      setPaymentScreenshot('');
      setPromoCode('');
      setDepStep('SELECT');
      setMsg({
        type: 'ok',
        text: `Deposit ${depOrderRef} submitted! Desk Manager will review your screenshot/reference and credit your Live balance.`,
      });
      loadWalletData();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleScreenshotFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setPaymentScreenshot(compressed);
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message || 'Failed to load screenshot.' });
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      let destination = '';
      let methodLabel = '';
      if (wdMethod === 'UPI') {
        if (!wdUpiId.includes('@')) throw new Error('Enter a valid UPI ID (e.g. name@upi).');
        destination = `UPI: ${wdUpiId.trim()}`;
        methodLabel = 'UPI Instant';
      } else if (wdMethod === 'BANK') {
        if (!wdBankName.trim() || !wdAccNum.trim() || !wdIfsc.trim()) {
          throw new Error('Bank Name, Account Number, and IFSC/SWIFT code are required.');
        }
        destination = `${wdBankName.trim()} | ${wdAccName.trim()} | Acc: ${wdAccNum.trim()} | IFSC/SWIFT: ${wdIfsc.trim()}`;
        methodLabel = `Bank (${wdBankName.trim()})`;
      } else {
        const addr = wdCryptoAddr.trim();
        if (wdCryptoNet === 'USDT (TRC20)' && (!addr.startsWith('T') || addr.length < 30)) {
          throw new Error('TRC20 addresses must start with "T" and be at least 30 characters.');
        }
        if (
          (wdCryptoNet === 'USDT (ERC20)' || wdCryptoNet === 'USDT (BEP20)') &&
          (!addr.startsWith('0x') || addr.length < 40)
        ) {
          throw new Error(`${wdCryptoNet} addresses must start with "0x" (42 characters).`);
        }
        if (
          wdCryptoNet === 'BTC (Bitcoin)' &&
          !addr.startsWith('bc1') &&
          !addr.startsWith('1') &&
          !addr.startsWith('3')
        ) {
          throw new Error('Enter a valid Bitcoin (bc1 / 1 / 3) address.');
        }
        destination = `${wdCryptoNet}: ${addr}`;
        methodLabel = wdCryptoNet;
      }

      await apiFetch('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({
          amountUSD: Number(wdAmount),
          method: methodLabel,
          destination,
        }),
      });
      setWdUpiId('');
      setWdBankName('');
      setWdAccNum('');
      setWdIfsc('');
      setWdCryptoAddr('');
      setMsg({
        type: 'ok',
        text: 'Withdrawal request submitted! Funds are locked pending Desk Manager payout.',
      });
      loadWalletData();
      onUpdated();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleModeSwitch = async (mode: 'DEMO' | 'REAL') => {
    setMsg(null);
    await apiFetch('/api/account/mode', { method: 'POST', body: JSON.stringify({ mode }) });
    setMsg({ type: 'ok', text: `Switched active trading account to ${mode}.` });
    onUpdated();
  };

  const handleLeverageChange = async (lev: number) => {
    setMsg(null);
    await apiFetch('/api/account/leverage', { method: 'POST', body: JSON.stringify({ leverage: lev }) });
    setMsg({ type: 'ok', text: `Leverage updated to 1:${lev}.` });
    onUpdated();
  };

  const handleDemoReset = async () => {
    setMsg(null);
    await apiFetch('/api/account/demo-reset', { method: 'POST', body: JSON.stringify({ amount: 10000 }) });
    setMsg({ type: 'ok', text: 'Demo account reset to $10,000.00.' });
    onUpdated();
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/api/kyc/submit', {
        method: 'POST',
        body: JSON.stringify({ docType, docNumber, docImage: docImage || undefined }),
      });
      setMsg({ type: 'ok', text: 'KYC document & photo submitted for Desk verification.' });
      onUpdated();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleKycFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setDocImage(compressed);
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message || 'Failed to load KYC image.' });
    }
  };

  const handleLimitsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    await apiFetch('/api/account/limits', {
      method: 'POST',
      body: JSON.stringify({
        dailyLossLimit: lossLimit ? Number(lossLimit) : null,
        dailyDepositLimit: depositLimit ? Number(depositLimit) : null,
      }),
    });
    setMsg({ type: 'ok', text: 'Responsible trading limits saved.' });
    onUpdated();
  };

  const usdAmt = Number(depAmount) || 0;
  const inrApprox = depCurrency === 'INR' ? Math.round(Number(depInrAmount) || 0) : Math.round(usdAmt * 85);

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f17] p-4 sm:p-6 pb-24 lg:pb-8">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-white">Wallet, Deposit &amp; Withdrawal</h1>
            <p className="text-xs text-slate-400">
              Live Balance: <strong className="text-[#0ecb81]">${user.realBalance.toFixed(2)}</strong> •
              Demo Balance: <strong className="text-blue-300">${user.demoBalance.toFixed(2)}</strong>
            </p>
          </div>
          <div className="text-xs px-3 py-1.5 rounded-xl bg-[#121824] border border-[#1f293a]">
            VIP: <strong className="text-amber-400">{user.vipLevel}</strong> • KYC:{' '}
            <strong className={user.kycStatus === 'VERIFIED' ? 'text-[#0ecb81]' : 'text-amber-400'}>
              {user.kycStatus}
            </strong>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'DEPOSIT', label: 'Deposit (QR / Bank)', icon: ArrowDownLeft },
            { id: 'WITHDRAW', label: 'Withdraw', icon: ArrowUpRight },
            { id: 'ACCOUNTS', label: 'Accounts & Leverage', icon: Sliders },
            { id: 'KYC', label: 'KYC', icon: ShieldCheck },
            { id: 'LIMITS', label: 'Daily Limits', icon: ShieldCheck },
            { id: 'HISTORY', label: 'Transactions', icon: Wallet },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id as any);
                setMsg(null);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                tab === t.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#121824] border border-[#1f293a] text-slate-400 hover:text-white'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {msg && (
          <div
            className={`p-3 rounded-xl text-xs border ${
              msg.type === 'ok'
                ? 'bg-[#0ecb81]/10 border-[#0ecb81]/30 text-[#0ecb81]'
                : 'bg-[#f6465d]/10 border-[#f6465d]/30 text-[#f6465d]'
            }`}
          >
            {msg.text}
          </div>
        )}

        {/* ==================== DEPOSIT (2-STEP WITH QR + TIMER) ==================== */}
        {tab === 'DEPOSIT' && depStep === 'SELECT' && (
          <form
            onSubmit={startDepositSession}
            className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-5 text-xs"
          >
            <div>
              <h2 className="text-sm font-bold text-white">Step 1: Choose Amount &amp; Payment Method</h2>
              <p className="text-slate-400 mt-0.5">
                Select a payment rail to generate a dedicated QR code &amp; 15-minute payment session.
              </p>
            </div>

            {/* Rail Cards */}
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                { id: 'UPI', title: 'UPI QR Instant', sub: 'GPay / PhonePe / Paytm', icon: QrCode },
                { id: 'BANK', title: 'Bank Wire / IMPS', sub: 'Account & IFSC/SWIFT (No QR)', icon: Building2 },
                { id: 'CRYPTO', title: 'Crypto Deposit', sub: 'USDT (TRC20/ERC20/BEP20) & BTC', icon: Coins },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setDepRail(r.id as DepositRail)}
                  className={`p-3.5 rounded-xl border text-left transition flex items-start gap-3 ${
                    depRail === r.id
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-[#0b0f17] border-[#1f293a] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <r.icon className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">{r.title}</div>
                    <div className="text-[11px] text-slate-400">{r.sub}</div>
                  </div>
                </button>
              ))}
            </div>

            {depRail === 'CRYPTO' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-amber-200 space-y-0.5">
                    <div className="font-bold">
                      High-Value Crypto Only (&gt; ₹1,00,000 / $1,200+ USD)
                    </div>
                    <div className="text-[11px] text-amber-200/80">
                      {user.cryptoEnabled
                        ? 'Crypto is ACTIVE on your account. Minimum Crypto deposit is $1,200.'
                        : 'Crypto is NOT activated on your account. Please ask the Support Team to activate Crypto transactions.'}
                    </div>
                  </div>
                  {!user.cryptoEnabled && onOpenSupport && (
                    <button
                      type="button"
                      onClick={onOpenSupport}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold"
                    >
                      Ask Support to Activate →
                    </button>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1.5">Select Crypto Network</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(Object.keys(CRYPTO_DEPOSIT_WALLETS) as CryptoNetwork[]).map((net) => (
                      <button
                        key={net}
                        type="button"
                        onClick={() => setDepCryptoNet(net)}
                        className={`py-2 px-3 rounded-lg border text-[11px] font-semibold transition ${
                          depCryptoNet === net
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-[#0b0f17] border-[#243047] text-slate-300'
                        }`}
                      >
                        {net}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Amount Presets with INR -> USD Auto-Conversion */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label className="font-semibold text-slate-300">
                    Deposit Amount ({depCurrency})
                  </label>
                  <div className="inline-flex rounded-lg bg-[#0b0f17] border border-[#243047] p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setDepCurrency('INR');
                        const inrVal = Math.round((Number(depAmount) || 100) * 85);
                        setDepInrAmount(String(inrVal));
                        setDepAmount((inrVal / 85).toFixed(2));
                      }}
                      className={`px-2.5 py-0.5 rounded-md transition ${
                        depCurrency === 'INR' ? 'bg-[#0ecb81] text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ₹ INR
                    </button>
                    <button
                      type="button"
                      onClick={() => setDepCurrency('USD')}
                      className={`px-2.5 py-0.5 rounded-md transition ${
                        depCurrency === 'USD' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      $ USD
                    </button>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-[#0ecb81]">
                  {depCurrency === 'INR'
                    ? `Auto-converted: $${usdAmt.toFixed(2)} USD (1 USD = ₹85)`
                    : `≈ ₹${inrApprox.toLocaleString('en-IN')} INR (1 USD = ₹85)`}
                </span>
              </div>

              {depCurrency === 'INR' ? (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {['5000', '10000', '25000', '50000', '100000', '250000'].map((inrPreset) => (
                      <button
                        key={inrPreset}
                        type="button"
                        onClick={() => {
                          setDepInrAmount(inrPreset);
                          setDepAmount((Number(inrPreset) / 85).toFixed(2));
                        }}
                        className={`py-2 rounded-lg border font-mono font-bold transition ${
                          depInrAmount === inrPreset
                            ? 'bg-[#0ecb81] border-[#0ecb81] text-slate-950'
                            : 'bg-[#0b0f17] border-[#243047] text-slate-300'
                        }`}
                      >
                        ₹{Number(inrPreset).toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={Math.ceil((paymentSettings?.minDepositUSD ?? 50) * 85)}
                    required
                    value={depInrAmount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDepInrAmount(val);
                      setDepAmount(((Number(val) || 0) / 85).toFixed(2));
                    }}
                    placeholder="Enter amount in INR (₹)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm font-mono text-white"
                  />
                </>
              ) : (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {['50', '100', '250', '500', '1000', '5000'].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setDepAmount(amt);
                          setDepInrAmount(String(Math.round(Number(amt) * 85)));
                        }}
                        className={`py-2 rounded-lg border font-mono font-bold transition ${
                          depAmount === amt
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-[#0b0f17] border-[#243047] text-slate-300'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={paymentSettings?.minDepositUSD ?? 50}
                    required
                    value={depAmount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDepAmount(val);
                      setDepInrAmount(String(Math.round((Number(val) || 0) * 85)));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm font-mono text-white"
                  />
                </>
              )}
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Promo Code (Optional)</label>
              <input
                type="text"
                placeholder="Enter promo code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="w-full sm:w-72 px-3 py-2 rounded-xl bg-[#0b0f17] border border-[#243047] text-white uppercase"
              />
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0ecb81] hover:bg-[#0bb874] text-slate-950 font-bold flex items-center justify-center gap-2"
            >
              {depRail === 'BANK'
                ? 'Proceed to Bank Transfer Details'
                : depRail === 'CRYPTO'
                ? `Proceed to ${depCryptoNet} Deposit`
                : 'Proceed to UPI QR Payment'}{' '}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {tab === 'DEPOSIT' && depStep === 'PAY_TIMER' && paymentSettings && (
          <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-5 text-xs">
            {/* Timer Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1f293a]">
              <button
                type="button"
                onClick={() => setDepStep('SELECT')}
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white font-semibold"
              >
                <ArrowLeft className="w-4 h-4" /> Change Amount / Method
              </button>
              <div className="flex items-center gap-2">
                <span className="font-mono text-slate-400">{depOrderRef}</span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono font-bold ${
                    timeLeft > 120
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" /> {formatTimer(timeLeft)}
                </span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 items-start">
              {/* Left: Payment Instructions (QR for UPI/Crypto, Clean Bank Card for Bank) */}
              <div className="p-4 rounded-2xl bg-[#0b0f17] border border-[#1f293a] flex flex-col items-center text-center space-y-3">
                <div className="text-sm font-bold text-white">
                  Pay ${usdAmt.toFixed(2)}{' '}
                  {depRail === 'UPI'
                    ? `(₹${inrApprox.toLocaleString()})`
                    : depRail === 'CRYPTO'
                    ? depCryptoNet === 'BTC (Bitcoin)'
                      ? `(≈ ${(usdAmt / 95000).toFixed(6)} BTC)`
                      : `(${usdAmt.toFixed(2)} USDT)`
                    : ''}
                </div>
                {depRail !== 'BANK' && qrDataUrl && (
                  <div className="p-2.5 bg-white rounded-xl">
                    <img src={qrDataUrl} alt="Payment QR" className="w-44 h-44" />
                  </div>
                )}

                {depRail === 'UPI' && (
                  <div className="w-full p-2.5 rounded-xl bg-[#121824] border border-[#1f293a] flex items-center justify-between">
                    <div className="text-left">
                      <div className="text-[10px] text-slate-400">UPI ID</div>
                      <div className="font-mono text-blue-300 font-semibold">{paymentSettings.upiId}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText('upi', paymentSettings.upiId)}
                      className="px-2.5 py-1 rounded bg-[#1b2436] text-slate-200 flex items-center gap-1"
                    >
                      {copiedField === 'upi' ? <Check className="w-3 h-3 text-[#0ecb81]" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                )}

                {depRail === 'BANK' && (
                  <div className="w-full space-y-2.5 text-left p-4 rounded-xl bg-[#121824] border border-[#1f293a]">
                    <div className="text-xs font-bold text-blue-300">Bank Wire / IMPS / NEFT Details</div>
                    <div><span className="text-slate-400">Bank:</span> {paymentSettings.bankName}</div>
                    <div><span className="text-slate-400">Holder:</span> {paymentSettings.accountHolderName}</div>
                    <div className="flex items-center justify-between">
                      <span><span className="text-slate-400">Account:</span> <strong className="font-mono text-white">{paymentSettings.accountNumber}</strong></span>
                      <button type="button" onClick={() => copyText('acc', paymentSettings.accountNumber)} className="text-blue-400">
                        {copiedField === 'acc' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span><span className="text-slate-400">IFSC/SWIFT:</span> <strong className="font-mono text-white">{paymentSettings.ifscOrSwift}</strong></span>
                      <button type="button" onClick={() => copyText('ifsc', paymentSettings.ifscOrSwift)} className="text-blue-400">
                        {copiedField === 'ifsc' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-[#1f293a] text-[11px] text-slate-400 whitespace-pre-line">
                      {paymentSettings.instructions}
                    </div>
                  </div>
                )}

                {depRail === 'CRYPTO' && (
                  <div className="w-full space-y-2">
                    <div className="w-full p-2.5 rounded-xl bg-[#121824] border border-[#1f293a] flex items-center justify-between">
                      <div className="text-left truncate mr-2">
                        <div className="text-[10px] text-slate-400">{depCryptoNet} Address</div>
                        <div className="font-mono text-blue-300 truncate">
                          {CRYPTO_DEPOSIT_WALLETS[depCryptoNet].address}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText('crypto', CRYPTO_DEPOSIT_WALLETS[depCryptoNet].address)}
                        className="px-2.5 py-1 rounded bg-[#1b2436] text-slate-200 shrink-0"
                      >
                        {copiedField === 'crypto' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 text-left">
                      <div>{CRYPTO_DEPOSIT_WALLETS[depCryptoNet].note}</div>
                      <div className="text-slate-400 mt-0.5">
                        Confirmations: {CRYPTO_DEPOSIT_WALLETS[depCryptoNet].confirmations}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Payment Screenshot Upload + Optional UTR Submission */}
              <form onSubmit={handleDepositSubmit} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-slate-300 space-y-1">
                  <div className="font-bold text-white">Upload Payment Screenshot Before Timer Ends</div>
                  <p className="text-[11px] text-slate-400">
                    {depRail === 'CRYPTO'
                      ? `Send exact amount on ${depCryptoNet}, upload the confirmation screenshot below, and optionally paste your TXID.`
                      : depRail === 'BANK'
                      ? 'Transfer via IMPS/NEFT/Wire to the account on the left, then upload your payment screenshot (UTR optional).'
                      : 'Scan the UPI QR on the left, then upload your payment screenshot (UTR optional).'}
                  </p>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">
                    Upload Payment Screenshot (PNG / JPG)
                  </label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleScreenshotFile}
                    className="w-full text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:text-xs file:font-semibold"
                  />
                  {paymentScreenshot && (
                    <div className="mt-2 p-2 rounded-xl bg-[#0b0f17] border border-[#1f293a]">
                      <img
                        src={paymentScreenshot}
                        alt="Payment Proof Preview"
                        className="max-h-36 rounded-lg mx-auto"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    {depRail === 'CRYPTO'
                      ? 'Blockchain TXID / Hash (Optional)'
                      : 'UTR / Reference Number (Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder={depRail === 'CRYPTO' ? 'Optional TXID hash' : 'Optional 12-digit UTR'}
                    value={utrRef}
                    onChange={(e) => setUtrRef(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm font-mono text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={timeLeft <= 0}
                  className="w-full py-3 rounded-xl bg-[#0ecb81] hover:bg-[#0bb874] disabled:opacity-40 text-slate-950 font-bold text-sm"
                >
                  I Have Paid — Submit for Desk Approval
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ==================== WITHDRAW (FX TRADE STRUCTURED FLOW) ==================== */}
        {tab === 'WITHDRAW' && (
          <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-5 text-xs">
            {user.kycStatus !== 'VERIFIED' && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-200">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    <strong>KYC Required:</strong> Your account KYC is currently <strong>{user.kycStatus}</strong>. Complete KYC before requesting a withdrawal.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('KYC')}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold"
                >
                  Verify KYC →
                </button>
              </div>
            )}

            <div className="grid sm:grid-cols-3 gap-3">
              {[
                { id: 'UPI', label: 'UPI Instant', icon: Smartphone },
                { id: 'BANK', label: 'Bank Transfer (IMPS/Wire)', icon: Building2 },
                { id: 'CRYPTO', label: 'USDT Crypto', icon: Coins },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setWdMethod(m.id as WithdrawMethod)}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 font-semibold transition ${
                    wdMethod === m.id
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-[#0b0f17] border-[#1f293a] text-slate-400 hover:text-white'
                  }`}
                >
                  <m.icon className="w-4 h-4 text-blue-400" />
                  {m.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleWithdraw} className="grid md:grid-cols-2 gap-5">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <label className="font-semibold text-slate-300">Withdrawal Amount (USD)</label>
                  <button
                    type="button"
                    onClick={() => setWdAmount(String(Math.floor(user.realBalance)))}
                    className="text-blue-400 font-semibold"
                  >
                    Max: ${user.realBalance.toFixed(2)}
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {['50', '100', '250', '500'].map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setWdAmount(a)}
                      className={`py-1.5 rounded-lg border font-mono ${
                        wdAmount === a
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-[#0b0f17] border-[#243047] text-slate-300'
                      }`}
                    >
                      ${a}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={10}
                  required
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm font-mono text-white"
                />

                <div className="p-3 rounded-xl bg-[#0b0f17] border border-[#1f293a] space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Processing Fee:</span>
                    <span className="text-[#0ecb81] font-semibold">$0.00 (Free)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">You Receive:</span>
                    <span className="text-white font-bold font-mono">${(Number(wdAmount) || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {wdMethod === 'UPI' && (
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Beneficiary UPI ID *</label>
                    <input
                      type="text"
                      required
                      placeholder="yourname@okicici"
                      value={wdUpiId}
                      onChange={(e) => setWdUpiId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-white"
                    />
                  </div>
                )}

                {wdMethod === 'BANK' && (
                  <>
                    <div>
                      <label className="block text-slate-300 mb-1">Bank Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. HDFC Bank / Chase / HSBC"
                        value={wdBankName}
                        onChange={(e) => setWdBankName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0b0f17] border border-[#243047] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">Account Holder Name *</label>
                      <input
                        type="text"
                        required
                        value={wdAccName}
                        onChange={(e) => setWdAccName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0b0f17] border border-[#243047] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">Bank Account Number *</label>
                      <input
                        type="text"
                        required
                        value={wdAccNum}
                        onChange={(e) => setWdAccNum(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0b0f17] border border-[#243047] text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">IFSC / SWIFT Code *</label>
                      <input
                        type="text"
                        required
                        value={wdIfsc}
                        onChange={(e) => setWdIfsc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0b0f17] border border-[#243047] text-white font-mono uppercase"
                      />
                    </div>
                  </>
                )}

                {wdMethod === 'CRYPTO' && (
                  <>
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-1.5">
                      <div className="font-bold">
                        Crypto Withdrawal Rule: &gt; ₹1,00,000 ($1,200+ USD) Only
                      </div>
                      <div className="text-[11px]">
                        {user.cryptoEnabled
                          ? 'Crypto is ACTIVE on your account. Minimum withdrawal via Crypto is $1,200.'
                          : 'Crypto is NOT activated on your account. Contact Support Team to enable Crypto.'}
                      </div>
                      {!user.cryptoEnabled && onOpenSupport && (
                        <button
                          type="button"
                          onClick={onOpenSupport}
                          className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold text-[11px]"
                        >
                          Ask Support to Activate →
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">Network</label>
                      <select
                        value={wdCryptoNet}
                        onChange={(e) => setWdCryptoNet(e.target.value as CryptoNetwork)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0b0f17] border border-[#243047] text-white"
                      >
                        <option value="USDT (TRC20)">USDT (TRC20)</option>
                        <option value="USDT (ERC20)">USDT (ERC20)</option>
                        <option value="USDT (BEP20)">USDT (BEP20)</option>
                        <option value="BTC (Bitcoin)">BTC (Bitcoin)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 mb-1">
                        {wdCryptoNet} Wallet Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={wdCryptoAddr}
                        onChange={(e) => setWdCryptoAddr(e.target.value)}
                        placeholder={
                          wdCryptoNet === 'USDT (TRC20)'
                            ? 'Starts with T...'
                            : wdCryptoNet === 'BTC (Bitcoin)'
                            ? 'Starts with bc1 / 1 / 3...'
                            : 'Starts with 0x...'
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#0b0f17] border border-[#243047] text-white font-mono"
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm"
                >
                  Request Withdrawal
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ==================== ACCOUNTS & LEVERAGE ==================== */}
        {tab === 'ACCOUNTS' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div
                className={`p-5 rounded-2xl border ${
                  user.activeMode === 'DEMO'
                    ? 'bg-blue-500/10 border-blue-500'
                    : 'bg-[#121824] border-[#1f293a]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-blue-400">DEMO ACCOUNT (Virtual)</span>
                  {user.activeMode === 'DEMO' && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-blue-600 text-white font-semibold">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="text-2xl font-mono font-bold text-white mb-4">
                  ${user.demoBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div className="flex gap-2">
                  {user.activeMode !== 'DEMO' && (
                    <button
                      onClick={() => handleModeSwitch('DEMO')}
                      className="px-3.5 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white"
                    >
                      Switch to Demo
                    </button>
                  )}
                  <button
                    onClick={handleDemoReset}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1a2234] text-xs font-medium text-slate-200"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reset to $10,000
                  </button>
                </div>
              </div>

              <div
                className={`p-5 rounded-2xl border ${
                  user.activeMode === 'REAL'
                    ? 'bg-[#0ecb81]/10 border-[#0ecb81]'
                    : 'bg-[#121824] border-[#1f293a]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#0ecb81]">LIVE ACCOUNT (Real)</span>
                  {user.activeMode === 'REAL' && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#0ecb81] text-slate-950 font-bold">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="text-2xl font-mono font-bold text-white mb-4">
                  ${user.realBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                {user.activeMode !== 'REAL' && (
                  <button
                    onClick={() => handleModeSwitch('REAL')}
                    className="px-3.5 py-2 rounded-lg bg-[#0ecb81] text-xs font-bold text-slate-950"
                  >
                    Switch to Live
                  </button>
                )}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#121824] border border-[#1f293a]">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Account Leverage</h3>
                  <p className="text-xs text-slate-400">Lower margin per trade at higher leverage.</p>
                </div>
                <span className="text-base font-bold text-blue-400">1:{user.leverage}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[10, 20, 30, 50, 100, 200, 500, 1000, 2000, 5000].map((lev) => (
                  <button
                    key={lev}
                    onClick={() => handleLeverageChange(lev)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                      user.leverage === lev
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-[#0b0f17] border-[#243047] text-slate-300'
                    }`}
                  >
                    1:{lev}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== KYC & LIMITS & HISTORY ==================== */}
        {tab === 'KYC' && (
          <form
            onSubmit={handleKycSubmit}
            className="max-w-lg bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-3.5 text-xs"
          >
            <div>
              Current KYC Status: <strong className="text-white">{user.kycStatus}</strong>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Document Type</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
              >
                <option>Passport</option>
                <option>National ID</option>
                <option>Driving License</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Document Number *</label>
              <input
                type="text"
                required
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="Document Number"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Upload ID / Passport Photo (PNG/JPG)</label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleKycFile}
                className="w-full text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:text-xs file:font-semibold"
              />
              {docImage && (
                <div className="mt-2 p-2 rounded-xl bg-[#0b0f17] border border-[#1f293a]">
                  <img src={docImage} alt="KYC Preview" className="max-h-40 rounded-lg mx-auto" />
                </div>
              )}
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">
              Submit KYC &amp; Photo
            </button>
          </form>
        )}

        {tab === 'LIMITS' && (
          <form
            onSubmit={handleLimitsSave}
            className="max-w-lg bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-white">Responsible Trading Limits</h3>
            <div>
              <label className="block text-slate-400 mb-1">Daily Max Loss Limit (USD)</label>
              <input
                type="number"
                min={0}
                placeholder="Disabled if empty"
                value={lossLimit}
                onChange={(e) => setLossLimit(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Daily Max Deposit Limit (USD)</label>
              <input
                type="number"
                min={0}
                placeholder="Disabled if empty"
                value={depositLimit}
                onChange={(e) => setDepositLimit(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0ecb81] text-slate-950 font-bold">
              Save Limits
            </button>
          </form>
        )}

        {tab === 'HISTORY' && (
          <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-slate-400 border-b border-[#1f293a]">
                <tr>
                  <th className="py-2">ID</th>
                  <th className="py-2">Type</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Method / Ref</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2233]">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 font-mono text-slate-400">{tx.id}</td>
                    <td className="py-2.5 font-semibold text-white">{tx.type}</td>
                    <td className="py-2.5 font-mono">${tx.amountUSD.toFixed(2)}</td>
                    <td className="py-2.5 text-slate-300">
                      {tx.method} {tx.utrRef ? `• ${tx.utrRef}` : ''}
                    </td>
                    <td className="py-2.5 font-semibold">{tx.status}</td>
                    <td className="py-2.5 text-right text-slate-400">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
