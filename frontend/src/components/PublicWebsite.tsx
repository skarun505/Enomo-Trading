import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Globe,
  Layers,
  Lock,
  Menu,
  Scale,
  ShieldCheck,
  Smartphone,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { ForexInstrument, TickQuote } from '../types';
import { EnomoLogo } from './EnomoLogo';

type PublicPage =
  | 'HOME'
  | 'TRADING'
  | 'PLATFORMS'
  | 'LEARN'
  | 'ABOUT'
  | 'PRIVACY'
  | 'REFUND'
  | 'TERMS'
  | 'RISK'
  | 'AML'
  | 'COOKIES';

function getInitialPublicPage(): PublicPage {
  const p = window.location.pathname.toLowerCase();
  if (p.includes('privacy')) return 'PRIVACY';
  if (p.includes('refund')) return 'REFUND';
  if (p.includes('terms')) return 'TERMS';
  if (p.includes('risk')) return 'RISK';
  if (p.includes('aml') || p.includes('kyc')) return 'AML';
  if (p.includes('cookie')) return 'COOKIES';
  return 'HOME';
}

const PAGE_PATHS: Record<PublicPage, string> = {
  HOME: '/',
  TRADING: '/trading',
  PLATFORMS: '/platforms',
  LEARN: '/learn',
  ABOUT: '/about',
  PRIVACY: '/privacy-policy',
  REFUND: '/refund-policy',
  TERMS: '/terms',
  RISK: '/risk-disclosure',
  AML: '/aml-kyc',
  COOKIES: '/cookies',
};

interface PublicWebsiteProps {
  instruments: ForexInstrument[];
  quotes: Record<string, TickQuote>;
  onOpenAuth: (mode: 'LOGIN' | 'REGISTER') => void;
}

const FAQS = [
  {
    q: 'How is Enomo Spot Forex different from Binary Options?',
    a: 'Binary options lock you into fixed 1-minute or 5-minute all-or-nothing bets. In Spot Forex, you buy or sell real currency pairs starting from 0.01 micro lots, hold your position for seconds, hours, or days, and your profit or loss scales smoothly pip by pip—protected by Stop Loss (SL) and Take Profit (TP) orders.',
  },
  {
    q: 'I am completely new to Forex. Will I understand this platform?',
    a: 'Yes. Every order ticket includes a plain-English Risk & Reward Preview that shows your exact pip value ($/pip), Required Margin, maximum dollar loss if Stop Loss hits, and target profit before you click Buy or Sell. You also get a built-in Forex Guide and a free $10,000 Demo Account.',
  },
  {
    q: 'What is the minimum trade size and deposit?',
    a: 'You can trade as small as 0.01 Micro Lots (1,000 currency units, ~$0.10 per pip on EUR/USD). Live accounts start from $50, while Demo accounts are 100% free with $10,000 virtual funds that can be reset anytime.',
  },
  {
    q: 'How do Leverage and Margin work?',
    a: 'Leverage (from 1:10 up to 1:200) lets you control a larger position with a smaller collateral deposit called Margin. For example, at 1:100 leverage, a 0.01 lot EUR/USD position ($1,000 notional) requires only ~$10.85 in Used Margin.',
  },
  {
    q: 'How does Enomo Forex protect my account from excessive losses?',
    a: 'You can set a Stop Loss on every trade, enable optional Daily Max Loss Limits in your Wallet, and rely on automatic Margin Call warnings (at 80% Margin Level) plus Margin Stop-Out protection (at 50%).',
  },
  {
    q: 'How do deposits, withdrawals, and KYC verification work?',
    a: 'Inside your Trader’s Room (Wallet), you can submit KYC details and request deposits or withdrawals via Bank Wire, IMPS, UPI, or USDT. Our Desk Manager team verifies and settles requests with full audit logging.',
  },
];

const GLOSSARY = [
  { term: 'Bid Price', def: 'The price at which the market (and you) can SELL the base currency.' },
  { term: 'Ask Price', def: 'The price at which the market (and you) can BUY the base currency.' },
  { term: 'Spread', def: 'The difference between Ask and Bid prices, measured in pips. Lower spread = lower trading cost.' },
  { term: 'Pip', def: 'The standard unit of price movement (0.0001 for most pairs; 0.01 for JPY pairs; 0.1 for Gold).' },
  { term: 'Lot', def: 'Standardized trade size: 1.00 Standard = 100,000 units, 0.10 Mini = 10,000 units, 0.01 Micro = 1,000 units.' },
  { term: 'Margin', def: 'The collateral locked from your balance to keep an open leveraged position running.' },
  { term: 'Equity', def: 'Your real-time account value: Settled Balance + Floating (open) Profit/Loss.' },
  { term: 'Free Margin', def: 'Equity minus Used Margin—the funds available to open new positions.' },
  { term: 'Stop Loss (SL)', def: 'An automatic protective order that closes your trade at a pre-set price to cap losses.' },
  { term: 'Take Profit (TP)', def: 'An automatic order that closes your trade once your profit target is reached.' },
];

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  instruments,
  quotes,
  onOpenAuth,
}) => {
  const [page, setPage] = useState<PublicPage>(getInitialPublicPage);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const navItems: { id: PublicPage; label: string }[] = [
    { id: 'HOME', label: 'Home' },
    { id: 'TRADING', label: 'Trading & Specs' },
    { id: 'PLATFORMS', label: 'Platforms' },
    { id: 'LEARN', label: 'Learn Forex' },
    { id: 'ABOUT', label: 'About & Legal' },
  ];

  const navigate = (p: PublicPage) => {
    setPage(p);
    setMobileMenu(false);
    try {
      window.history.pushState({}, '', PAGE_PATHS[p]);
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#0b0f17]/95 backdrop-blur border-b border-[#1f293a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={() => navigate('HOME')} className="text-left">
            <EnomoLogo size={36} subtitle="Institutional Spot FX & CFDs" />
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  page === item.id
                    ? 'bg-[#172030] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              onClick={() => onOpenAuth('LOGIN')}
              className="px-4 py-2 rounded-lg border border-[#2a364d] hover:border-slate-500 text-xs font-semibold text-white transition"
            >
              Member Login
            </button>
            <button
              onClick={() => onOpenAuth('REGISTER')}
              className="px-4 py-2 rounded-lg bg-[#0ecb81] hover:bg-[#0bb874] text-xs font-bold text-slate-950 transition"
            >
              Open Account
            </button>
          </div>

          <button
            onClick={() => setMobileMenu((v) => !v)}
            className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-[#172030]"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden border-t border-[#1f293a] bg-[#101622] px-4 py-3 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                  page === item.id ? 'bg-blue-600/20 text-white' : 'text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1f293a]">
              <button
                onClick={() => onOpenAuth('LOGIN')}
                className="py-2.5 rounded-lg border border-[#2a364d] text-xs font-semibold text-white"
              >
                Member Login
              </button>
              <button
                onClick={() => onOpenAuth('REGISTER')}
                className="py-2.5 rounded-lg bg-[#0ecb81] text-xs font-bold text-slate-950"
              >
                Open Account
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Live FX Ticker Bar */}
      <div className="bg-[#101622] border-b border-[#1f293a] py-2 px-4 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center gap-6 text-xs whitespace-nowrap">
          {instruments.map((inst) => {
            const q = quotes[inst.symbol];
            return (
              <div key={inst.symbol} className="flex items-center gap-2 font-mono tabular-nums">
                <span className="font-bold text-white">{inst.symbol}</span>
                <span className="text-slate-300">{q ? q.bid.toFixed(inst.digits) : '—'}</span>
                {q && (
                  <span className={q.changePct24h >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}>
                    {q.changePct24h >= 0 ? '+' : ''}
                    {q.changePct24h.toFixed(2)}%
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {page === 'HOME' && (
          <div>
            {/* 1. Hero Section */}
            <section className="bg-gradient-to-b from-[#111827] to-[#0b0f17] border-b border-[#1f293a] py-14 px-4 sm:px-6">
              <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-xs font-semibold text-blue-300">
                    <Award className="w-3.5 h-3.5" /> Real Spot Forex &amp; Precious Metals • Not Binary Options
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.12]">
                    Trade Global Currencies with Institutional Precision &amp; Complete Clarity.
                  </h1>
                  <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
                    Whether you are placing your first 0.01 micro-lot trade or managing multiple
                    positions, Enomo Forex gives you live Bid/Ask spreads, pre-trade dollar risk
                    previews, Stop Loss &amp; Take Profit protection, and full P&amp;L analytics.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => onOpenAuth('REGISTER')}
                      className="px-6 py-3.5 rounded-xl bg-[#0ecb81] hover:bg-[#0bb874] text-sm font-bold text-slate-950 flex items-center gap-2 transition"
                    >
                      Open Free $10,000 Demo <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => navigate('LEARN')}
                      className="px-6 py-3.5 rounded-xl bg-[#161e2e] hover:bg-[#1e293d] border border-[#28354d] text-sm font-semibold text-white transition"
                    >
                      Learn How Forex Works
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-[#1f293a] text-xs">
                    <div>
                      <div className="font-bold text-white text-sm">From 0.8 Pips</div>
                      <div className="text-slate-400">Low Major Spreads</div>
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">0.01 Micro Lots</div>
                      <div className="text-slate-400">~$0.10 / pip risk</div>
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">Up to 1:5000</div>
                      <div className="text-slate-400">Flexible Leverage</div>
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">$0 Fees</div>
                      <div className="text-slate-400">Standard &amp; Pro Tiers</div>
                    </div>
                  </div>
                </div>

                {/* Live Quotes Card */}
                <div className="lg:col-span-5 bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#1f293a]">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-white">
                        Live Market Watch
                      </div>
                      <div className="text-[11px] text-slate-400">Streaming Bid / Ask Quotes</div>
                    </div>
                    <button
                      onClick={() => navigate('TRADING')}
                      className="text-xs text-blue-400 hover:underline font-semibold"
                    >
                      All Specs →
                    </button>
                  </div>
                  <div className="divide-y divide-[#1a2233]">
                    {instruments.slice(0, 6).map((inst) => {
                      const q = quotes[inst.symbol];
                      return (
                        <div
                          key={inst.symbol}
                          className="py-2.5 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">{inst.symbol}</div>
                            <div className="text-[11px] text-slate-400">{inst.name}</div>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <div className="font-semibold text-white">
                              <span className="text-[#f6465d]">
                                {q ? q.bid.toFixed(inst.digits) : '—'}
                              </span>
                              <span className="text-slate-600 mx-1">/</span>
                              <span className="text-[#0ecb81]">
                                {q ? q.ask.toFixed(inst.digits) : '—'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Spread: {q ? `${q.spreadPips} pips` : '—'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. How Spot Forex Works (Beginner-Friendly Plain English) */}
            <section className="py-16 px-4 sm:px-6 max-w-7xl mx-auto space-y-10">
              <div className="max-w-3xl">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0ecb81]">
                  Easy to Understand
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  How Spot Forex Trading Works in Plain English
                </h2>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                  You don’t need years of Wall Street experience to understand Spot FX. You simply
                  trade the exchange rate between two currencies—profiting when your chosen
                  direction moves in your favor.
                </p>
              </div>

              <div className="grid lg:grid-cols-3 gap-5">
                {[
                  {
                    step: '1',
                    title: 'Pick a Currency Pair (e.g. EUR/USD)',
                    desc: 'If you think the Euro will strengthen against the US Dollar, you click BUY. If you think it will weaken, you click SELL.',
                  },
                  {
                    step: '2',
                    title: 'Choose Your Lot Size (Start at 0.01)',
                    desc: 'A 0.01 Micro Lot means each 1-pip move is worth roughly $0.10. A 0.10 Mini Lot is ~$1.00/pip. You always control your exact risk.',
                  },
                  {
                    step: '3',
                    title: 'Set Stop Loss & Take Profit',
                    desc: 'Before clicking Buy or Sell, our Order Ticket shows your exact dollar risk and profit target—and closes automatically at your chosen levels.',
                  },
                ].map((card) => (
                  <div
                    key={card.step}
                    className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-2.5"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-400 font-bold text-sm flex items-center justify-center">
                      {card.step}
                    </div>
                    <h3 className="text-base font-bold text-white">{card.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
                  </div>
                ))}
              </div>

              {/* Worked Numerical Example */}
              <div className="p-6 rounded-2xl bg-[#111927] border border-blue-500/30 grid md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-400">
                    Real Trade Example
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    Buying 0.10 Mini Lots of EUR/USD at 1.0840
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    With 1:100 leverage, this trade locks <strong>$108.40</strong> in Used Margin.
                    You set a <strong>Stop Loss at 1.0820</strong> (-20 pips = -$20.00 max risk) and
                    a <strong>Take Profit at 1.0880</strong> (+40 pips = +$40.00 target). If EUR/USD
                    rises to 1.0880, your trade closes automatically for a <strong>+$40.00 profit</strong>.
                  </p>
                </div>
                <div className="bg-[#0b0f17] border border-[#1f293a] rounded-xl p-4 space-y-2 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Position Size:</span>
                    <span className="text-white font-bold">0.10 Lot ($1/pip)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Used Margin:</span>
                    <span className="text-white font-bold">$108.40</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Max Risk (SL):</span>
                    <span className="text-[#f6465d] font-bold">-$20.00 (-20 pips)</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-[#1f293a]">
                    <span className="text-slate-400">Target (TP):</span>
                    <span className="text-[#0ecb81] font-bold">+$40.00 (+40 pips)</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Markets We Offer */}
            <section className="bg-[#0e131d] border-y border-[#1f293a] py-16 px-4 sm:px-6">
              <div className="max-w-7xl mx-auto space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white">Global Markets You Can Trade</h2>
                    <p className="text-sm text-slate-400 mt-1">
                      Deep liquidity across Major FX pairs, European crosses, and Spot Gold.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('TRADING')}
                    className="text-xs font-semibold text-blue-400 hover:underline"
                  >
                    View All Contract Specifications →
                  </button>
                </div>

                <div className="grid md:grid-cols-3 gap-5">
                  {[
                    {
                      icon: Globe,
                      title: 'Major Currency Pairs',
                      pairs: 'EUR/USD, GBP/USD, USD/JPY, USD/CHF, AUD/USD, USD/CAD',
                      desc: 'The world’s most actively traded currency pairs featuring our tightest spreads (from 0.8 pips) and up to 1:100 leverage.',
                    },
                    {
                      icon: Coins,
                      title: 'Minor Currency Crosses',
                      pairs: 'EUR/GBP & European Crosses',
                      desc: 'Trade direct relationships between major non-USD economies with clean technical price action during London & EU hours.',
                    },
                    {
                      icon: Award,
                      title: 'Precious Metals (Spot Gold)',
                      pairs: 'XAU/USD (100 oz / Standard Lot)',
                      desc: 'Hedge inflation or trade global macro volatility on Spot Gold with 0.01 micro-lot access (1 oz minimum).',
                    },
                  ].map((m) => (
                    <div key={m.title} className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3">
                      <m.icon className="w-6 h-6 text-[#0ecb81]" />
                      <h3 className="text-base font-bold text-white">{m.title}</h3>
                      <div className="text-xs font-mono text-blue-300">{m.pairs}</div>
                      <p className="text-xs text-slate-400 leading-relaxed">{m.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 4. 6 Institutional Pillars */}
            <section className="py-16 px-4 sm:px-6 max-w-7xl mx-auto space-y-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Why Traders Choose Enomo Forex</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Professional trading infrastructure designed to eliminate guesswork.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[
                  {
                    icon: Zap,
                    title: 'Market & Pending Order Suite',
                    desc: 'Execute instantly at Bid/Ask or automate entries with Buy/Sell Limit and Buy/Sell Stop pending orders.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Pre-Trade Risk Preview',
                    desc: 'Know your exact margin requirement, pip value, and Stop Loss / Take Profit dollar outcomes before placing any order.',
                  },
                  {
                    icon: Layers,
                    title: 'Partial Close & Inline SL/TP',
                    desc: 'Take 50% profit off the table with one click and edit Stop Loss or Take Profit directly from Open Positions.',
                  },
                  {
                    icon: BarChart3,
                    title: 'P&L Analytics & CSV Reports',
                    desc: 'Review Win Rate, Profit Factor, pair-by-pair P&L, and export filtered trade statements anytime.',
                  },
                  {
                    icon: Lock,
                    title: 'Daily Loss & Margin Safeguards',
                    desc: 'Set personal Daily Max Loss / Deposit limits, backed by 80% Margin Call alerts and 50% Stop-Out protection.',
                  },
                  {
                    icon: Smartphone,
                    title: 'Desktop & Mobile Terminal',
                    desc: 'Seamless experience across wide desktop monitors and mobile screens with dedicated bottom navigation.',
                  },
                ].map((p) => (
                  <div key={p.title} className="p-5 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-2">
                    <p.icon className="w-5 h-5 text-blue-400" />
                    <h3 className="text-sm font-bold text-white">{p.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{p.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. Account Tiers Comparison Table */}
            <section className="bg-[#0e131d] border-y border-[#1f293a] py-16 px-4 sm:px-6">
              <div className="max-w-7xl mx-auto space-y-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white">Compare Trading Account Tiers</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Start on a $10,000 Demo or open a Live account—tiers upgrade automatically as your equity grows.
                  </p>
                </div>
                <div className="bg-[#121824] border border-[#1f293a] rounded-2xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0b0f17] text-slate-300 border-b border-[#1f293a]">
                      <tr>
                        <th className="px-5 py-4">Account Feature</th>
                        <th className="px-5 py-4">Standard</th>
                        <th className="px-5 py-4 text-blue-400">Pro (Recommended)</th>
                        <th className="px-5 py-4 text-amber-400">VIP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1a2233]">
                      {[
                        ['Minimum Deposit', '$50', '$1,200+', '$6,000+'],
                        ['Minimum Trade Volume', '0.01 Micro Lot', '0.01 Micro Lot', '0.01 Micro Lot'],
                        ['Typical EUR/USD Spread', 'From 1.0 pips', 'From 0.8 pips', 'Institutional'],
                        ['Commission per Lot', '$0', '$0', 'Custom Desk'],
                        ['Adjustable Leverage', '1:10 to 1:5000', '1:10 to 1:5000', '1:10 to 1:5000'],
                        ['Margin Call / Stop-Out', '80% / 50%', '80% / 50%', '80% / 50%'],
                        ['Demo Practice Account', '$10,000 Resettable', '$10,000 Resettable', '$10,000 Resettable'],
                        ['Desk & Support Access', '24/7 Helpdesk', '24/7 Priority Cashier', '24/7 Dedicated Desk'],
                      ].map((row) => (
                        <tr key={row[0]}>
                          <td className="px-5 py-3.5 font-semibold text-white">{row[0]}</td>
                          <td className="px-5 py-3.5 text-slate-300">{row[1]}</td>
                          <td className="px-5 py-3.5 text-slate-200 font-medium">{row[2]}</td>
                          <td className="px-5 py-3.5 text-slate-200 font-medium">{row[3]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* 6. FAQs & Final CTA */}
            <section className="py-16 px-4 sm:px-6 max-w-5xl mx-auto space-y-6">
              <div className="text-center">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Frequently Asked Questions</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Clear answers about Spot Forex mechanics, accounts, and risk protection.
                </p>
              </div>
              <div className="space-y-2.5">
                {FAQS.map((faq, idx) => (
                  <div key={faq.q} className="bg-[#121824] border border-[#1f293a] rounded-xl overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between text-xs sm:text-sm font-semibold text-white"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <div className="px-5 pb-4 text-xs text-slate-300 leading-relaxed border-t border-[#1a2233] pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-10 p-8 rounded-2xl bg-gradient-to-r from-blue-600/20 to-[#0ecb81]/15 border border-blue-500/30 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-white">Ready to Start Practicing Risk-Free?</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Open your $10,000 Demo Account in seconds and explore the live terminal.
                  </p>
                </div>
                <button
                  onClick={() => onOpenAuth('REGISTER')}
                  className="px-6 py-3 rounded-xl bg-[#0ecb81] hover:bg-[#0bb874] text-sm font-bold text-slate-950 flex items-center gap-2"
                >
                  Create Free Account <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          </div>
        )}

        {page === 'TRADING' && (
          <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 space-y-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0ecb81]">
                Market Specifications
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Trading Instruments &amp; Contract Specifications
              </h1>
              <p className="text-sm text-slate-400 mt-1 max-w-3xl">
                Live Bid/Ask quotes, spreads, pip sizes, contract sizes, leverage limits, and
                overnight swap schedules across all {instruments.length} supported Spot FX and
                Precious Metals instruments.
              </p>
            </div>

            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0e131d] text-slate-400 border-b border-[#1f293a]">
                  <tr>
                    <th className="px-4 py-3.5">Symbol</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Bid / Ask</th>
                    <th className="px-4 py-3.5">Spread</th>
                    <th className="px-4 py-3.5">Pip Size</th>
                    <th className="px-4 py-3.5">Contract Size</th>
                    <th className="px-4 py-3.5">Max Leverage</th>
                    <th className="px-4 py-3.5">Swap (Long / Short)</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2233]">
                  {instruments.map((inst) => {
                    const q = quotes[inst.symbol];
                    return (
                      <tr key={inst.symbol} className="hover:bg-[#161e2e]">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-white">{inst.symbol}</div>
                          <div className="text-[11px] text-slate-400">{inst.name}</div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-300">{inst.category}</td>
                        <td className="px-4 py-3.5 font-mono tabular-nums text-white">
                          {q ? `${q.bid.toFixed(inst.digits)} / ${q.ask.toFixed(inst.digits)}` : '—'}
                        </td>
                        <td className="px-4 py-3.5 font-mono">{q ? `${q.spreadPips}p` : '—'}</td>
                        <td className="px-4 py-3.5 font-mono">{inst.pipSize}</td>
                        <td className="px-4 py-3.5 font-mono">{inst.contractSize.toLocaleString()}</td>
                        <td className="px-4 py-3.5">1:{inst.leverageMax}</td>
                        <td className="px-4 py-3.5 font-mono text-slate-300">
                          {inst.swapLong} / {inst.swapShort}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={() => onOpenAuth('LOGIN')}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] font-semibold text-white"
                          >
                            Trade
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {[
                {
                  icon: Scale,
                  title: 'Transparent Spread Pricing',
                  body: 'All Standard and Pro accounts feature $0 commission with spread-only pricing. Spreads tighten during peak London & New York overlap.',
                },
                {
                  icon: Clock,
                  title: 'Overnight Rollover (Swap) & Triple-Swap',
                  body: 'Positions held past 22:00 UTC incur or earn overnight interest (Long/Short swap). Wednesdays carry 3x rollover to account for weekend bank settlement.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Margin Call (80%) & Stop-Out (50%)',
                  body: 'Margin Call alerts trigger at 80% Margin Level. If Equity drops to 50% of Used Margin, the largest losing trade is automatically closed to protect remaining capital.',
                },
              ].map((c) => (
                <div key={c.title} className="p-5 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-2">
                  <c.icon className="w-5 h-5 text-blue-400" />
                  <h3 className="text-sm font-bold text-white">{c.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{c.body}</p>
                </div>
              ))}
            </div>

            {/* Margin & Order Execution Formulas */}
            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3">
                <h3 className="text-base font-bold text-white">How Margin &amp; Pip Value Are Calculated</h3>
                <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
                  <p>
                    <strong className="text-white">Required Margin:</strong>{' '}
                    <span className="font-mono text-blue-300">(Lots × Contract Size × Price) ÷ Leverage</span>.
                    For 0.10 lot EUR/USD at 1.0850 with 1:100 leverage: (10,000 × 1.0850) ÷ 100 = <strong>$108.50</strong>.
                  </p>
                  <p>
                    <strong className="text-white">Pip Value:</strong>{' '}
                    For USD-quoted pairs (EUR/USD, GBP/USD), 1.00 Standard Lot = $10/pip, 0.10 Mini = $1/pip, and 0.01 Micro = $0.10/pip.
                  </p>
                </div>
              </div>
              <div className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3">
                <h3 className="text-base font-bold text-white">Supported Order Execution Types</h3>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  <li><strong className="text-[#0ecb81]">Market Order:</strong> Instant fill at live Bid (Sell) or Ask (Buy).</li>
                  <li><strong className="text-blue-400">Buy / Sell Limit:</strong> Pending entry at a better price (buy lower / sell higher).</li>
                  <li><strong className="text-amber-400">Buy / Sell Stop:</strong> Pending breakout entry when price crosses a trigger level.</li>
                  <li><strong className="text-white">Stop Loss &amp; Take Profit:</strong> Automated tick-level exits + 50% Partial Close.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {page === 'PLATFORMS' && (
          <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 space-y-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                Trading Technology
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Enomo WebTerminal, Mobile App &amp; Trader&apos;s Room
              </h1>
              <p className="text-sm text-slate-400 mt-1 max-w-3xl">
                Trade seamlessly from any desktop or mobile browser with zero downloads, real-time
                WebSocket pricing, and unified portfolio &amp; wallet management.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {[
                {
                  icon: BarChart3,
                  title: 'Enomo WebTerminal',
                  body: 'Clean candlestick charts across 6 timeframes (1m to 1D), SMA(20) trend overlay, visual Entry/SL/TP lines, and instant Market or Pending Limit/Stop orders.',
                },
                {
                  icon: Smartphone,
                  title: 'Mobile-First Web App',
                  body: 'Dedicated bottom tab navigation (Markets, Trade, P&L, Wallet, Account) and mobile Chart / Order / Positions switcher for effortless on-the-go trading.',
                },
                {
                  icon: Target,
                  title: 'Pre-Trade Risk & Pip Preview',
                  body: 'Every order ticket calculates Required Margin, Pip Value ($/pip), Stop-Loss risk, Take-Profit target, and Risk:Reward ratio in real time before execution.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3"
                >
                  <item.icon className="w-6 h-6 text-blue-400" />
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3">
                <h3 className="text-base font-bold text-white">Trader&apos;s Room &amp; Reporting Suite</h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0ecb81] shrink-0 mt-0.5" />
                    <span><strong>Instant Demo / Live Switching:</strong> Practice with $10,000 virtual funds or switch to Live trading from your Wallet.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0ecb81] shrink-0 mt-0.5" />
                    <span><strong>P&amp;L &amp; CSV Trade Reports:</strong> Filter closed trades by symbol, side, or exit reason and export CSV statements.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0ecb81] shrink-0 mt-0.5" />
                    <span><strong>Currency Converter:</strong> View balances and P&amp;L in USD, EUR, or INR anytime.</span>
                  </li>
                </ul>
              </div>
              <div className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3">
                <h3 className="text-base font-bold text-white">Platform Infrastructure &amp; Reliability</h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <Zap className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span><strong>Sub-Second WebSocket Feed:</strong> Continuous Bid/Ask tick streaming and live candle updates.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span><strong>Idempotency &amp; Rate Limiting:</strong> Prevents duplicate orders/deposits on network retries.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span><strong>Desk Manager &amp; Support Helpdesk:</strong> Built-in ticket system and manual cashier oversight.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {page === 'LEARN' && (
          <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 space-y-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0ecb81]">
                Beginner to Pro Academy
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2 mt-1">
                <BookOpen className="w-6 h-6 text-blue-400" /> Forex Education Center
              </h1>
              <p className="text-sm text-slate-400 mt-1 max-w-3xl">
                Everything a beginner needs to understand Spot Forex trading, risk management,
                session timing, and terminology.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  t: '1. Bid, Ask & Spread',
                  d: 'Bid is the sell price; Ask is the buy price. The difference is the Spread (e.g., 1.0844 / 1.0845 = 1.0 pip spread).',
                },
                {
                  t: '2. Pips & Lot Sizes',
                  d: '0.01 Micro Lot = 1,000 units (~$0.10/pip). 0.10 Mini Lot = 10,000 units (~$1/pip). 1.00 Standard Lot = 100,000 units (~$10/pip).',
                },
                {
                  t: '3. Balance vs. Equity vs. Margin',
                  d: 'Balance = closed trades. Equity = Balance + live Floating P&L. Free Margin = Equity - Used Margin.',
                },
                {
                  t: '4. Stop Loss (SL) & Take Profit (TP)',
                  d: 'SL automatically caps losses if price moves against you; TP locks in profits when your target is reached.',
                },
                {
                  t: '5. Risk-to-Reward Ratio (1:2)',
                  d: 'Risking $20 to target $40 means even if you win only 40% of your trades, your strategy remains profitable over time.',
                },
                {
                  t: '6. Market vs. Pending Orders',
                  d: 'Use Market orders for instant entry now, or Limit/Stop orders to enter automatically when price reaches a key support/resistance level.',
                },
              ].map((c) => (
                <div key={c.t} className="p-5 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-1.5">
                  <h3 className="text-sm font-bold text-white">{c.t}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{c.d}</p>
                </div>
              ))}
            </div>

            {/* Glossary */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white">Essential Forex Glossary</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {GLOSSARY.map((g) => (
                  <div key={g.term} className="p-4 rounded-xl bg-[#121824] border border-[#1f293a]">
                    <div className="text-xs font-bold text-[#0ecb81]">{g.term}</div>
                    <div className="text-xs text-slate-300 mt-1 leading-relaxed">{g.def}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Trading Sessions */}
            <div className="p-5 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0ecb81]" /> Global Forex Trading Sessions (UTC)
              </h3>
              <p className="text-xs text-slate-400">
                Peak liquidity and tightest spreads occur during the <strong>London–New York overlap (13:00–17:00 UTC)</strong>.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                {[
                  { name: 'Sydney', hours: '22:00 – 07:00 UTC', note: 'AUD & NZD pairs active' },
                  { name: 'Tokyo', hours: '00:00 – 09:00 UTC', note: 'USD/JPY & Asian crosses' },
                  { name: 'London', hours: '08:00 – 17:00 UTC', note: 'Highest FX volume' },
                  { name: 'New York', hours: '13:00 – 22:00 UTC', note: 'USD & Gold volatility' },
                ].map((s) => (
                  <div key={s.name} className="p-3 rounded-xl bg-[#0b0f17] border border-[#1f293a]">
                    <div className="font-bold text-white">{s.name}</div>
                    <div className="text-slate-300 mt-0.5 font-mono">{s.hours}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{s.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {page === 'ABOUT' && (
          <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 space-y-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                Trust, Security &amp; Governance
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2 mt-1">
                <Globe className="w-6 h-6 text-blue-400" /> About Enomo Forex, Certifications &amp; Legal
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Our operational standards, security certifications alignment, client protection policies, and risk disclosures.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-3 text-xs text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-white">Who We Are</h2>
              <p>
                <strong className="text-white">Enomo Forex Trading</strong> was built to bridge the gap
                between complex institutional currency terminals and everyday traders. We provide
                real Spot Forex &amp; Precious Metals mechanics—Bid/Ask spreads, micro-lot sizing,
                margin monitoring, and SL/TP automation—with plain-English transparency.
              </p>
            </div>

            {/* Certifications & Security Standards */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white">Security &amp; Compliance Standards</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    badge: 'ISO/IEC 27001 ALIGNED',
                    title: 'Information Security Controls',
                    desc: 'Salted scrypt credential hashing, HMAC-SHA256 stateless session tokens, Helmet HTTP headers, and rate-limited auth endpoints.',
                  },
                  {
                    badge: 'AML / KYC FRAMEWORK',
                    title: 'Identity & Transaction Screening',
                    desc: 'Mandatory Passport / National ID verification before real withdrawals, with manual Desk Manager approval and full review trails.',
                  },
                  {
                    badge: 'SEGREGATED ACCOUNTS',
                    title: 'Client Fund Protection Policy',
                    desc: 'Client Live deposits are tracked in a double-entry ledger separate from operational accounts with immutable transaction IDs.',
                  },
                  {
                    badge: 'NEGATIVE BALANCE GUARD',
                    title: '80% / 50% Margin Stop-Out',
                    desc: 'Automated tick-level Margin Call warnings and Stop-Out liquidation protect accounts from falling into negative equity.',
                  },
                  {
                    badge: 'BEST EXECUTION AUDIT',
                    title: 'Immutable Desk Audit Logs',
                    desc: 'Every cashier approval, KYC decision, balance adjustment, and dealing-desk intervention is timestamped and logged.',
                  },
                  {
                    badge: 'RESPONSIBLE TRADING',
                    title: 'Daily Loss & Deposit Limits',
                    desc: 'Traders can enforce personal daily max loss and deposit caps directly from their Wallet at any time.',
                  },
                ].map((cert) => (
                  <div key={cert.title} className="p-5 rounded-2xl bg-[#121824] border border-[#1f293a] space-y-2">
                    <span className="inline-block px-2 py-0.5 rounded bg-blue-500/15 border border-blue-500/30 text-[10px] font-bold text-blue-300">
                      {cert.badge}
                    </span>
                    <h3 className="text-sm font-bold text-white">{cert.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{cert.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#121824] border border-amber-500/30 space-y-3 text-xs text-slate-300 leading-relaxed">
              <h2 className="text-sm font-bold text-amber-300">Risk Disclosure &amp; Terms of Use</h2>
              <p>
                Trading leveraged Spot Forex and CFDs carries a high level of risk and may not be
                suitable for all investors. Leverage can work both for and against you. Before
                deciding to trade, carefully consider your investment objectives, experience level,
                and risk appetite. Never risk capital you cannot afford to lose.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {[
                  { id: 'PRIVACY', label: 'Privacy Policy' },
                  { id: 'REFUND', label: 'Refund Policy' },
                  { id: 'TERMS', label: 'Terms & Conditions' },
                  { id: 'RISK', label: 'Risk Disclosure' },
                  { id: 'AML', label: 'AML / KYC Policy' },
                  { id: 'COOKIES', label: 'Cookie Policy' },
                ].map((pol) => (
                  <button
                    key={pol.id}
                    onClick={() => navigate(pol.id as PublicPage)}
                    className="px-3 py-1.5 rounded-lg bg-[#0b0f17] border border-[#243047] hover:border-blue-500 text-blue-300 font-semibold"
                  >
                    {pol.label} →
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {(['PRIVACY', 'REFUND', 'TERMS', 'RISK', 'AML', 'COOKIES'] as PublicPage[]).includes(page) && (
          <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap gap-1.5 bg-[#121824] p-1.5 rounded-xl border border-[#1f293a]">
              {[
                { id: 'PRIVACY', label: 'Privacy Policy' },
                { id: 'REFUND', label: 'Refund Policy' },
                { id: 'TERMS', label: 'Terms & Conditions' },
                { id: 'RISK', label: 'Risk Disclosure' },
                { id: 'AML', label: 'AML / KYC Policy' },
                { id: 'COOKIES', label: 'Cookie Policy' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => navigate(t.id as PublicPage)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    page === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-6 sm:p-8 space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {page === 'PRIVACY' && (
                <>
                  <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
                  <p>
                    Enomo Forex Trading respects your privacy and protects personal, KYC, and
                    financial data using salted scrypt password hashing, HMAC-SHA256 session tokens,
                    and encrypted transport (HTTPS/TLS).
                  </p>
                  <p>
                    We collect only the information required to operate your Demo/Live trading
                    accounts, verify identity (KYC/AML), process deposits and withdrawals, and
                    maintain immutable regulatory audit logs. We never sell client data to third
                    parties.
                  </p>
                </>
              )}

              {page === 'REFUND' && (
                <>
                  <h1 className="text-2xl font-bold text-white">Refund &amp; Cancellation Policy</h1>
                  <p>
                    <strong className="text-white">1. Deposit Cancellations &amp; Failed Transfers:</strong>{' '}
                    If a deposit request is submitted by mistake or rejected by the Desk Cashier due
                    to mismatched payment proof, no Live funds are credited and any verified excess
                    or duplicate bank/UPI transfer is refunded to the original source account within
                    3–5 business days.
                  </p>
                  <p>
                    <strong className="text-white">2. Withdrawals of Unused Margin:</strong>{' '}
                    Clients may withdraw available Free Margin from their Live account at any time
                    via Bank Wire, UPI, or approved high-value Crypto (`&gt; ₹1,00,000` / `$1,200+`)
                    after KYC verification.
                  </p>
                  <p>
                    <strong className="text-white">3. Market Losses:</strong> Realized losses
                    resulting from executed Spot Forex / CFD trades are non-refundable, as trades
                    are settled against live market pricing.
                  </p>
                </>
              )}

              {page === 'TERMS' && (
                <>
                  <h1 className="text-2xl font-bold text-white">Terms &amp; Conditions</h1>
                  <p>
                    By opening a Demo or Live account with Enomo Forex Trading, you agree to
                    maintain accurate registration and KYC information and to comply with margin
                    requirements (80% Margin Call, 50% automatic Stop-Out).
                  </p>
                  <p>
                    Crypto deposits and withdrawals are restricted exclusively to high-value
                    transactions above ₹1,00,000 (`$1,200+ USD`) and require prior Support Team
                    activation.
                  </p>
                </>
              )}

              {page === 'RISK' && (
                <>
                  <h1 className="text-2xl font-bold text-white">Risk Disclosure</h1>
                  <p className="text-amber-300 font-semibold">
                    Trading Spot Forex and CFDs on margin (including up to 1:5000 leverage) carries
                    a high level of risk and may not be suitable for all investors.
                  </p>
                  <p>
                    High leverage magnifies both gains and losses. Always practice on the $10,000
                    Demo Account, keep lot sizes conservative (`0.01`–`0.10`), and use Stop Loss
                    protection on every position.
                  </p>
                </>
              )}

              {page === 'AML' && (
                <>
                  <h1 className="text-2xl font-bold text-white">AML &amp; KYC Compliance Policy</h1>
                  <p>
                    Enomo Forex Trading enforces strict Anti-Money Laundering (AML) and Know Your
                    Customer (KYC) controls. All Live account withdrawals require government-issued
                    photo ID verification (`Passport`, `National ID`, or `Driving License`) and
                    Desk Manager approval.
                  </p>
                  <p>
                    Third-party deposits and unverified payment proofs are rejected with full audit
                    logging.
                  </p>
                </>
              )}

              {page === 'COOKIES' && (
                <>
                  <h1 className="text-2xl font-bold text-white">Cookie &amp; Storage Policy</h1>
                  <p>
                    We use essential browser storage (`localStorage`) strictly for your signed
                    authentication session token and display currency preferences. We do not use
                    intrusive third-party advertising trackers.
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Rich Multi-Column Institutional Footer */}
      <footer className="border-t border-[#1f293a] bg-[#0d121c] py-12 px-4 sm:px-6 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-8 border-b border-[#1a2233]">
            <div className="lg:col-span-2 space-y-3">
              <EnomoLogo size={32} subtitle="Institutional Spot FX & CFDs" />
              <p className="leading-relaxed max-w-sm">
                Enomo Forex Trading delivers transparent Spot FX and Precious Metals execution with
                pre-trade risk previews, Demo &amp; Live accounts, and dedicated Desk oversight.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {['ISO 27001-Aligned', 'AML / KYC Verified', '50% Stop-Out Guard', 'Scrypt + HMAC'].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 rounded bg-[#141c2b] border border-[#222f46] text-[10px] font-semibold text-slate-300"
                    >
                      {tag}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-white">Markets &amp; Trading</div>
              <button onClick={() => navigate('TRADING')} className="block hover:text-white">
                Contract Specifications
              </button>
              <button onClick={() => navigate('TRADING')} className="block hover:text-white">
                Live Spreads &amp; Swaps
              </button>
              <button onClick={() => navigate('PLATFORMS')} className="block hover:text-white">
                Web &amp; Mobile Platforms
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-white">Policies &amp; Legal</div>
              <button onClick={() => navigate('PRIVACY')} className="block hover:text-white">
                Privacy Policy (/privacy-policy)
              </button>
              <button onClick={() => navigate('REFUND')} className="block hover:text-white">
                Refund Policy (/refund-policy)
              </button>
              <button onClick={() => navigate('TERMS')} className="block hover:text-white">
                Terms &amp; Conditions (/terms)
              </button>
              <button onClick={() => navigate('RISK')} className="block hover:text-white">
                Risk Disclosure (/risk-disclosure)
              </button>
              <button onClick={() => navigate('AML')} className="block hover:text-white">
                AML &amp; KYC Policy (/aml-kyc)
              </button>
              <button onClick={() => navigate('COOKIES')} className="block hover:text-white">
                Cookie Policy (/cookies)
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-white">Client Portals &amp; Funding</div>
              <button onClick={() => onOpenAuth('REGISTER')} className="block text-[#0ecb81] font-semibold">
                Open $10,000 Demo Account
              </button>
              <button onClick={() => onOpenAuth('LOGIN')} className="block hover:text-white">
                Trader Sign In
              </button>
              <div className="pt-2 text-[11px] text-slate-500">
                Supported Rails: Bank Wire • IMPS • UPI • USDT (TRC20)
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-500">
            <p className="max-w-4xl leading-relaxed">
              <strong className="text-slate-400">Risk Warning:</strong> Spot Forex and CFD trading
              involves significant risk of loss and is not suitable for all investors. Past
              performance is not indicative of future results. Practice on our $10,000 Demo Account
              and always use Stop Loss protection.
            </p>
            <div className="shrink-0 text-slate-400 font-medium">
              © {new Date().getFullYear()} Enomo Forex
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
