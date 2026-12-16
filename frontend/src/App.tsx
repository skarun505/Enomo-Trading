import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CandlestickChart,
  Globe,
  HelpCircle,
  LogOut,
  Search,
  Shield,
  User,
  Wallet,
} from 'lucide-react';
import { EnomoLogo } from './components/EnomoLogo';
import {
  AccountMetrics,
  ClosedTrade,
  ForexInstrument,
  PendingOrder,
  Position,
  TickQuote,
  Timeframe,
  UserAccount,
} from './types';
import { apiFetch, getStoredToken, setStoredToken } from './utils/api';
import { PublicWebsite } from './components/PublicWebsite';
import { LoginPage } from './components/LoginPage';
import { ForexChart } from './components/ForexChart';
import { OrderTicket } from './components/OrderTicket';
import { PositionsPanel } from './components/PositionsPanel';
import { MarketsPage } from './components/MarketsPage';
import { ProfitLossPage } from './components/ProfitLossPage';
import { WalletPage } from './components/WalletPage';
import { SupportPage } from './components/SupportPage';
import { UserProfilePage } from './components/UserProfilePage';
import { DeskPortal } from './components/DeskPortal';
import { LearnForexModal } from './components/LearnForexModal';
import {
  CurrencySwitcherModal,
  DisplayCurrency,
  formatDisplayAmount,
} from './components/CurrencySwitcherModal';
import { LegalPagesModal } from './components/LegalPagesModal';

type AppTab = 'MARKETS' | 'TRADE' | 'PNL' | 'WALLET' | 'SUPPORT' | 'ACCOUNT' | 'DESK';

const EMPTY_METRICS: AccountMetrics = {
  balance: 0,
  equity: 0,
  usedMargin: 0,
  freeMargin: 0,
  marginLevelPct: 0,
  floatingPnl: 0,
  isMarginCall: false,
  isStopOut: false,
};

export function App() {
  const path = window.location.pathname.toLowerCase();
  const portalType: 'TRADER' | 'MANAGER' | 'ADMIN' = path.startsWith('/admin')
    ? 'ADMIN'
    : path.startsWith('/manager')
    ? 'MANAGER'
    : 'TRADER';

  const [user, setUser] = useState<UserAccount | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authView, setAuthView] = useState<'WEBSITE' | 'LOGIN' | 'REGISTER'>(
    portalType !== 'TRADER' || path.startsWith('/login')
      ? 'LOGIN'
      : path.startsWith('/register')
      ? 'REGISTER'
      : 'WEBSITE'
  );

  const [instruments, setInstruments] = useState<ForexInstrument[]>([]);
  const [quotes, setQuotes] = useState<Record<string, TickQuote>>({});
  const [activeSymbol, setActiveSymbol] = useState('EUR/USD');
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [pairSearch, setPairSearch] = useState('');

  const [metrics, setMetrics] = useState<AccountMetrics>(EMPTY_METRICS);
  const [positions, setPositions] = useState<Position[]>([]);
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [closedTrades, setClosedTrades] = useState<ClosedTrade[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>(
    portalType === 'TRADER' ? 'TRADE' : 'DESK'
  );
  const [walletSubTab, setWalletSubTab] = useState<'ACCOUNTS' | 'DEPOSIT' | 'WITHDRAW' | 'KYC' | 'LIMITS' | 'HISTORY'>('DEPOSIT');
  const [mobileTradePane, setMobileTradePane] = useState<'CHART' | 'ORDER' | 'POSITIONS'>('ORDER');

  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>('USD');
  const [showCurrency, setShowCurrency] = useState(false);
  const [showLegal, setShowLegal] = useState(false);
  const [showLearn, setShowLearn] = useState(false);

  // Check existing session
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    apiFetch<{ user: UserAccount }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setStoredToken(null))
      .finally(() => setAuthChecked(true));
  }, []);

  const loadInstrumentsAndQuotes = useCallback(async () => {
    try {
      const [instRes, quoteRes] = await Promise.all([
        apiFetch<{ instruments: ForexInstrument[] }>('/api/market/instruments'),
        apiFetch<{ quotes: TickQuote[] }>('/api/market/quotes'),
      ]);
      setInstruments(instRes.instruments);
      const map: Record<string, TickQuote> = {};
      for (const q of quoteRes.quotes) map[q.symbol] = q;
      setQuotes(map);
    } catch {}
  }, []);

  const loadAccountState = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{
        user: UserAccount;
        metrics: AccountMetrics;
        positions: Position[];
        pendingOrders: PendingOrder[];
        closedTrades: ClosedTrade[];
      }>('/api/account/state');
      setUser(res.user);
      setMetrics(res.metrics);
      setPositions(res.positions);
      setPendingOrders(res.pendingOrders);
      setClosedTrades(res.closedTrades);
    } catch (err: any) {
      if (String(err?.message || '').toLowerCase().includes('unauthorized')) {
        setStoredToken(null);
        setUser(null);
      }
    }
  }, [user?.id]);

  // Connect WebSocket with auto-reconnect + REST quotes fallback
  useEffect(() => {
    loadInstrumentsAndQuotes();
    let ws: WebSocket | null = null;
    let reconnectTimer: any = null;
    let disposed = false;

    const connectWs = () => {
      if (disposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'snapshot' || msg.type === 'ticks') {
            if (msg.instruments) setInstruments(msg.instruments);
            if (Array.isArray(msg.quotes)) {
              const map: Record<string, TickQuote> = {};
              for (const q of msg.quotes) map[q.symbol] = q;
              setQuotes(map);
            }
          }
        } catch {}
      };
      ws.onclose = () => {
        if (!disposed) {
          reconnectTimer = setTimeout(connectWs, 3000);
        }
      };
    };

    connectWs();
    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [loadInstrumentsAndQuotes]);

  // Poll account state when logged in
  useEffect(() => {
    if (!user) return;
    loadAccountState();
    const id = setInterval(loadAccountState, 1200);
    return () => clearInterval(id);
  }, [user?.id, loadAccountState]);

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setStoredToken(null);
    setUser(null);
    setAuthView('WEBSITE');
    setActiveTab('TRADE');
  };

  const activeInstrument = useMemo(
    () => instruments.find((i) => i.symbol === activeSymbol) ?? instruments[0],
    [instruments, activeSymbol]
  );

  const filteredInstruments = useMemo(
    () =>
      instruments.filter(
        (i) =>
          i.symbol.toLowerCase().includes(pairSearch.toLowerCase()) ||
          i.name.toLowerCase().includes(pairSearch.toLowerCase())
      ),
    [instruments, pairSearch]
  );

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0b0f17] flex items-center justify-center text-slate-400 text-sm">
        Loading Enomo Forex...
      </div>
    );
  }

  if (!user) {
    if (portalType === 'TRADER' && authView === 'WEBSITE') {
      return (
        <PublicWebsite
          instruments={instruments}
          quotes={quotes}
          onOpenAuth={(mode) => setAuthView(mode)}
        />
      );
    }
    return (
      <LoginPage
        initialMode={authView === 'REGISTER' && portalType === 'TRADER' ? 'REGISTER' : 'LOGIN'}
        portalType={portalType}
        onBackToSite={portalType === 'TRADER' ? () => setAuthView('WEBSITE') : undefined}
        onSuccess={(u) => {
          setUser(u);
          if (portalType !== 'TRADER') setActiveTab('DESK');
        }}
      />
    );
  }

  const isDeskStaff = user.role === 'MANAGER' || user.role === 'ADMIN';
  const isPureDeskPortal = portalType !== 'TRADER' && isDeskStaff;

  if (isPureDeskPortal) {
    return (
      <div className="h-screen flex flex-col bg-[#0b0f17] text-slate-100 overflow-hidden">
        <header className="px-4 h-14 bg-[#121824] border-b border-[#1f293a] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <EnomoLogo
              size={32}
              subtitle={user.role === 'ADMIN' ? 'Super Admin Portal' : 'Desk Manager Portal'}
            />
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                user.role === 'ADMIN'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              {user.role}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-slate-400">
              Signed in as <strong className="text-white">{user.email}</strong>
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171f2e] hover:bg-rose-600/20 border border-[#243047] text-slate-300 hover:text-rose-300 font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </header>

        <DeskPortal
          currentUser={user}
          instruments={instruments}
          onInstrumentsUpdated={loadInstrumentsAndQuotes}
        />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#0b0f17] text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <header className="px-3 sm:px-4 h-14 bg-[#121824] border-b border-[#1f293a] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setActiveTab('TRADE')}
            className="text-left"
          >
            <EnomoLogo
              size={32}
              subtitle={user.activeMode === 'DEMO' ? 'Demo Account' : 'Live Account'}
            />
          </button>

          {/* Desktop Multi-Tab Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {[
              { id: 'MARKETS', label: 'Markets & Currencies' },
              { id: 'TRADE', label: 'Trade' },
              { id: 'PNL', label: 'P&L & Reports' },
              { id: 'WALLET', label: 'Wallet' },
              { id: 'SUPPORT', label: 'Support' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as AppTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-[#1a2234]'
                }`}
              >
                {t.label}
              </button>
            ))}
            {isDeskStaff && (
              <button
                onClick={() => setActiveTab('DESK')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'DESK'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-amber-300 hover:bg-amber-500/15'
                }`}
              >
                <Shield className="w-3.5 h-3.5" /> {user.role} Desk
              </button>
            )}
          </nav>
        </div>

        {/* Live Account Metrics */}
        <div className="flex items-center gap-3 sm:gap-4 text-xs">
          <div className="hidden sm:block" title="Settled balance from closed trades">
            <div className="text-[10px] text-slate-400">Balance</div>
            <div className="font-mono tabular-nums font-bold text-white">
              {formatDisplayAmount(metrics.balance, displayCurrency)}
            </div>
          </div>

          <div title="Equity = Balance + Floating P&L">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              Equity <HelpCircle className="w-2.5 h-2.5 hidden sm:inline" />
            </div>
            <div className="font-mono tabular-nums font-bold text-white">
              {formatDisplayAmount(metrics.equity, displayCurrency)}
            </div>
          </div>

          <div title="Live unrealized P&L">
            <div className="text-[10px] text-slate-400">Floating</div>
            <div
              className={`font-mono tabular-nums font-bold ${
                metrics.floatingPnl >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
              }`}
            >
              {metrics.floatingPnl >= 0 ? '+' : ''}
              {formatDisplayAmount(metrics.floatingPnl, displayCurrency)}
            </div>
          </div>

          <div className="hidden xl:block">
            <div className="text-[10px] text-slate-400">Free Margin</div>
            <div className="font-mono tabular-nums text-slate-200">
              {formatDisplayAmount(metrics.freeMargin, displayCurrency)}
            </div>
          </div>
        </div>

        {/* Desktop Right Utilities */}
        <div className="hidden lg:flex items-center gap-1.5">
          <button
            onClick={() => setShowCurrency(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#171f2e] border border-[#243047] text-xs font-semibold text-slate-200"
          >
            <Globe className="w-3.5 h-3.5 text-blue-400" /> {displayCurrency}
          </button>
          <button
            onClick={() => setActiveTab('ACCOUNT')}
            className={`p-1.5 rounded-lg border transition ${
              activeTab === 'ACCOUNT'
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-[#171f2e] border-[#243047] text-slate-300 hover:text-white'
            }`}
            title="User Profile & Settings"
          >
            <User className="w-4 h-4" />
          </button>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg bg-[#171f2e] border border-[#243047] text-slate-400 hover:text-rose-400"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Page Body */}
      {activeTab === 'MARKETS' && (
        <MarketsPage
          instruments={instruments}
          quotes={quotes}
          onTradeSymbol={(sym) => {
            setActiveSymbol(sym);
            setActiveTab('TRADE');
            setMobileTradePane('CHART');
          }}
        />
      )}

      {activeTab === 'PNL' && (
        <ProfitLossPage
          metrics={metrics}
          positions={positions}
          closedTrades={closedTrades}
          currency={displayCurrency}
        />
      )}

      {activeTab === 'WALLET' && (
        <WalletPage
          user={user}
          initialTab={walletSubTab}
          onOpenSupport={() => setActiveTab('SUPPORT')}
          onUpdated={loadAccountState}
        />
      )}

      {activeTab === 'SUPPORT' && <SupportPage />}

      {activeTab === 'ACCOUNT' && (
        <UserProfilePage
          user={user}
          metrics={metrics}
          currency={displayCurrency}
          onNavigate={(tab, sub) => {
            if (sub) setWalletSubTab(sub);
            setActiveTab(tab);
          }}
          onOpenCurrency={() => setShowCurrency(true)}
          onOpenLegal={() => setShowLegal(true)}
          onOpenLearn={() => setShowLearn(true)}
          onLogout={handleLogout}
        />
      )}

      {activeTab === 'DESK' && isDeskStaff && (
        <DeskPortal
          currentUser={user}
          instruments={instruments}
          onInstrumentsUpdated={loadInstrumentsAndQuotes}
        />
      )}

      {activeTab === 'TRADE' && (
        <div className="flex-1 flex flex-col overflow-hidden pb-14 lg:pb-0">
          {/* Mobile Trade Sub-Tabs */}
          <div className="lg:hidden px-2 pt-2 flex items-center justify-between gap-2 bg-[#0b0f17]">
            <div className="flex gap-1 bg-[#121824] p-1 rounded-xl border border-[#1f293a] flex-1">
              {[
                { id: 'CHART', label: 'Chart' },
                { id: 'ORDER', label: 'Buy / Sell' },
                { id: 'POSITIONS', label: `Positions (${positions.length})` },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setMobileTradePane(p.id as any)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                    mobileTradePane === p.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <select
              value={activeSymbol}
              onChange={(e) => setActiveSymbol(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-[#121824] border border-[#1f293a] text-xs font-bold text-white"
            >
              {instruments.map((i) => (
                <option key={i.symbol} value={i.symbol}>
                  {i.symbol}
                </option>
              ))}
            </select>
          </div>

          {/* 3-Column Desktop / Sub-Tabbed Mobile Terminal */}
          <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 gap-2 p-2 overflow-hidden">
            {/* Desktop Left: Market Watch */}
            <aside className="hidden lg:flex lg:col-span-3 xl:col-span-2 bg-[#121824] border border-[#1f293a] rounded-xl flex-col overflow-hidden">
              <div className="p-2.5 border-b border-[#1f293a]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Market Watch
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder="Search pair..."
                    value={pairSearch}
                    onChange={(e) => setPairSearch(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-[#1a2233]">
                {filteredInstruments.map((inst) => {
                  const q = quotes[inst.symbol];
                  const selected = inst.symbol === activeSymbol;
                  return (
                    <button
                      key={inst.symbol}
                      onClick={() => setActiveSymbol(inst.symbol)}
                      className={`w-full px-3 py-2.5 text-left transition flex items-center justify-between ${
                        selected ? 'bg-blue-600/15 border-l-2 border-blue-500' : 'hover:bg-[#171f2e]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{inst.symbol}</div>
                        <div className="text-[10px] text-slate-400">
                          {q ? `${q.spreadPips}p` : '—'}
                        </div>
                      </div>
                      {q && (
                        <div className="text-right font-mono tabular-nums">
                          <div className="text-xs font-semibold text-white">
                            {q.bid.toFixed(inst.digits)}
                          </div>
                          <div
                            className={`text-[10px] ${
                              q.changePct24h >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                            }`}
                          >
                            {q.changePct24h >= 0 ? '+' : ''}
                            {q.changePct24h.toFixed(2)}%
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Center: Chart + Positions */}
            <main
              className={`lg:col-span-6 xl:col-span-7 flex flex-col gap-2 overflow-hidden ${
                mobileTradePane === 'ORDER' ? 'hidden lg:flex' : 'flex-1'
              }`}
            >
              <div
                className={`flex-[3] min-h-[280px] ${
                  mobileTradePane === 'CHART' ? 'flex flex-col flex-1' : 'hidden lg:flex lg:flex-col'
                }`}
              >
                {activeInstrument && (
                  <ForexChart
                    instrument={activeInstrument}
                    quote={quotes[activeInstrument.symbol]}
                    timeframe={timeframe}
                    onTimeframeChange={setTimeframe}
                    openPositions={positions}
                  />
                )}
              </div>
              <div
                className={`flex-[2] min-h-[190px] ${
                  mobileTradePane === 'POSITIONS' ? 'flex flex-col flex-1' : 'hidden lg:flex lg:flex-col'
                }`}
              >
                <PositionsPanel
                  positions={positions}
                  pendingOrders={pendingOrders}
                  closedTrades={closedTrades}
                  onRefresh={loadAccountState}
                />
              </div>
            </main>

            {/* Right: Order Ticket (includes compact live Chart on mobile Buy/Sell) */}
            <aside
              className={`lg:col-span-3 xl:col-span-3 overflow-y-auto ${
                mobileTradePane === 'ORDER' ? 'flex flex-col flex-1' : 'hidden lg:flex lg:flex-col'
              }`}
            >
              {activeInstrument && (
                <div className="flex flex-col gap-2">
                  {mobileTradePane === 'ORDER' && (
                    <div className="lg:hidden h-[240px] shrink-0">
                      <ForexChart
                        instrument={activeInstrument}
                        quote={quotes[activeInstrument.symbol]}
                        timeframe={timeframe}
                        onTimeframeChange={setTimeframe}
                        openPositions={positions}
                      />
                    </div>
                  )}
                  <OrderTicket
                    instrument={activeInstrument}
                    quote={quotes[activeInstrument.symbol]}
                    leverage={user.leverage}
                    metrics={metrics}
                    onOrderPlaced={() => {
                      loadAccountState();
                      setMobileTradePane('POSITIONS');
                    }}
                  />
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* Mobile Persistent Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#121824] border-t border-[#1f293a] grid grid-cols-5">
        {[
          { id: 'MARKETS', label: 'Markets', icon: Globe },
          { id: 'TRADE', label: 'Trade', icon: CandlestickChart },
          { id: 'PNL', label: 'P&L', icon: BarChart3 },
          { id: 'WALLET', label: 'Wallet', icon: Wallet },
          { id: 'ACCOUNT', label: 'Account', icon: User },
        ].map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as AppTab)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                active ? 'text-blue-400' : 'text-slate-400'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {showCurrency && (
        <CurrencySwitcherModal
          current={displayCurrency}
          onSelect={setDisplayCurrency}
          onClose={() => setShowCurrency(false)}
        />
      )}
      {showLegal && <LegalPagesModal onClose={() => setShowLegal(false)} />}
      {showLearn && <LearnForexModal onClose={() => setShowLearn(false)} />}
    </div>
  );
}

export default App;
