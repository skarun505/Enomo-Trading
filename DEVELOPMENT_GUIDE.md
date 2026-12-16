# Enomo Forex Trading — Development Guide

## 1. Overview
**Enomo Forex Trading** is a compact, realistic **Spot Forex & CFD Brokerage Platform** built in TypeScript (React + Vite + Express + WebSockets).  
Unlike binary options (fixed-expiry up/down bets), this platform implements real Spot Forex mechanics while keeping the UI beginner-friendly and self-contained with manual Desk Manager & Super Admin controls.

### Portals & Roles
| Role | Default Credentials | Access |
|---|---|---|
| **Trader (`TRADER`)** | `trader@enomo.fx` / `trader123` | Spot FX Terminal, Demo (`$10,000`) & Live accounts, Wallet/KYC, Learn Forex Guide |
| **Desk Manager (`MANAGER`)** | `manager@enomo.fx` / `manager123` | Trader Terminal + Manager Desk (Cashier Approve/Reject, KYC Review, Trader Balance Adjust/Freeze, Live Trades Force-Close, Risk Config, Coupons, Audit Logs) |
| **Super Admin (`ADMIN`)** | `admin@enomo.fx` / `admin123` | Full Manager Desk + Markets & Spreads Management + Deposit Bank/UPI Settings |

---

## 2. Project Structure
```text
Enomo Forex Trading/
├── package.json                 # Root scripts (npm run dev, npm run build)
├── start-app.bat                # Windows one-click launcher
├── DEVELOPMENT_GUIDE.md         # This guide
├── backend/
│   ├── src/
│   │   ├── index.ts             # Express REST API + WebSocket (/ws) server
│   │   ├── types.ts             # Shared domain models
│   │   ├── forexMath.ts         # Pip, Lot, Margin, Equity, P&L formulas
│   │   ├── market/
│   │   │   └── ForexMarketEngine.ts  # 8 instruments, OHLCV candles, live Bid/Ask ticks
│   │   └── engine/
│   │       └── ForexBrokerEngine.ts  # Order execution, SL/TP, Margin Stop-Out, Desk & Wallet
│   └── data/                    # Auto-created JSON persistence (users, positions, transactions, etc.)
└── frontend/
    └── src/
        ├── App.tsx              # Terminal layout, Top Account Bar, Market Watch, WS sync
        ├── types.ts             # Frontend types
        ├── utils/api.ts         # Fetch + Bearer token helper
        └── components/
            ├── LoginPage.tsx        # Sign in / Register + 1-click Demo Role buttons
            ├── ForexChart.tsx       # TradingView lightweight-charts + SMA(20) + Entry/SL/TP lines
            ├── OrderTicket.tsx      # Beginner-friendly Market & Pending order ticket + Risk Preview
            ├── PositionsPanel.tsx   # Open Positions (Partial/Full Close, Edit SL/TP), Pending, History CSV
            ├── WalletKycModal.tsx   # Trader's Room (Demo/Live switch, Leverage, Deposit, Withdraw, KYC)
            ├── LearnForexModal.tsx  # Plain-English Forex Quick Guide
            └── DeskPortal.tsx       # Manager & Super Admin Portal (Overview, Cashier, Traders, Risk, Markets, Audit)
```

---

## 3. Core Forex Formulas (`backend/src/forexMath.ts`)
1. **Pips**:
   - `BUY`: `(exitPrice - entryPrice) / pipSize`
   - `SELL`: `(entryPrice - exitPrice) / pipSize`
   - Standard pairs (`EUR/USD`, `GBP/USD`, etc.) use `pipSize = 0.0001`. JPY pairs (`USD/JPY`) use `0.01`. Gold (`XAU/USD`) uses `0.1`.
2. **Pip Value (per 1.00 Standard Lot = 100,000 units FX / 100 oz Gold)**:
   - Quote is `USD` (`EUR/USD`): `pipSize * contractSize` (`$10/pip` per 1.00 lot; `$0.10/pip` per 0.01 micro lot).
   - Base is `USD` (`USD/JPY`): `(pipSize * contractSize) / currentPrice`.
3. **Required Margin**:
   - `notionalUSD / effectiveLeverage`
4. **Account Metrics**:
   - `Equity = Balance + Floating P&L`
   - `Free Margin = Equity - Used Margin`
   - `Margin Level % = (Equity / Used Margin) × 100`
   - **Margin Call** triggers at `<= 80%` (configurable); **Margin Stop-Out** automatically closes the largest losing position at `<= 50%`.

---

## 4. API Endpoints (`backend/src/index.ts`)
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Market**: `GET /api/market/instruments`, `GET /api/market/quotes`, `GET /api/market/candles?symbol=EUR/USD&timeframe=15m`
- **Trader**: `GET /api/account/state`, `POST /api/account/mode`, `POST /api/account/leverage`, `POST /api/account/demo-reset`
- **Orders & Positions**: `POST /api/orders`, `POST /api/positions/:id/close`, `PATCH /api/positions/:id/sltp`, `DELETE /api/pending-orders/:id`
- **Wallet & KYC**: `POST /api/kyc/submit`, `GET /api/wallet/payment-settings`, `GET /api/wallet/transactions`, `POST /api/wallet/deposit`, `POST /api/wallet/withdraw`
- **Manager / Admin Desk**: `GET /api/desk/overview`, `GET /api/desk/users`, `POST /api/desk/users/:id/kyc`, `POST /api/desk/users/:id/adjust`, `POST /api/desk/users/:id/freeze`, `GET /api/desk/transactions`, `POST /api/desk/transactions/:id/review`, `GET /api/desk/positions`, `POST /api/desk/positions/:id/force-close`, `GET|PUT /api/desk/risk`, `PUT /api/desk/payment-settings`, `GET|POST /api/desk/coupons`, `POST /api/desk/coupons/:id/toggle`, `PATCH /api/desk/instruments/:symbol`, `GET /api/desk/audit-logs`

---

## 5. Running & Building
### Development (Hot Reload)
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API & WebSocket**: `http://localhost:4000`
- Or double-click `start-app.bat` on Windows.

### Production Build
```bash
npm run build
npm start
```

---

## 6. Recommended Production Enhancements (from `FX Trade` Architecture)
After reviewing `C:\Users\SAVY PC\Videos\Personal Project\FX Trade`, the following patterns are recommended for scaling **Enomo Forex Trading** to production:

### A. Security Hardening (`SecurityFirewall`)
- **Stateless HMAC Session Tokens:** Replace the in-memory `sessions` Map in `ForexBrokerEngine.ts` with HMAC-SHA256 signed tokens (`issueSessionToken` / `verifySessionToken` using `SESSION_SECRET`) so user sessions survive backend restarts.
- **`scrypt` Password Hashing:** Upgrade from SHA-256 to salted `crypto.scrypt` (`hashPassword` / `verifyPassword`) for user credentials.
- **Idempotency Keys:** Use short-lived idempotency keys (`claimIdempotencyKey`) on `/api/orders` and `/api/wallet/deposit` to prevent duplicate submissions on double-clicks or network retries.
- **HTTP & Input Protection:** Add `helmet`, `express-rate-limit`, HTML/script input sanitization (`sanitizeString`), and security audit logging (`BRUTE_FORCE_BLOCKED`, `FORGED_TOKEN`, `RATE_LIMIT_HIT`).

### B. Modular Backend & Shared Types
- **Route Splitting:** As endpoints grow, split `backend/src/index.ts` into dedicated Express routers (`routes/authRoutes.ts`, `routes/paymentRoutes.ts`, `routes/staffRoutes.ts`, `routes/supportRoutes.ts`) and a dedicated `ws/wsHub.ts`.
- **Shared Types Package:** Move overlapping interfaces into a root `shared/types.ts` imported by both `backend/` and `frontend/` so API contracts never drift.

### C. Built-in Support & Responsible Trading UX
- **Support Ticket & Chat System (`SupportManager`):** Add a `support_tickets.json`-backed helpdesk where traders can open categorized tickets (Deposits, Withdrawals, Trade Dispute, KYC) and Desk Managers can reply from the Desk Portal.
- **Daily Risk Limits (`DailyLimitModal`):** Let traders set optional daily max loss or daily deposit limits.
- **Multi-Currency Display (`CurrencySwitcherModal`):** Allow displaying balances/P&L in USD, EUR, or INR while keeping internal ledger accounting in USD.
- **Frontend Resilience & Mobile:** Wrap `App.tsx` in a React `ErrorBoundary`, add a responsive `MobileNavBar` for small screens, and include `LegalPages` (Risk Disclosure, Terms, Privacy Policy).

### D. Automated Testing (`node:test`)
- Add `backend/src/__tests__/core.test.ts` using Node's built-in `node:test` and `node:assert/strict` to unit-test `forexMath.ts` (pip values, margin, Equity, Stop-Out), `ForexBrokerEngine` order execution, and security/token verification, wired to root `npm test` and `npm run typecheck` scripts.
