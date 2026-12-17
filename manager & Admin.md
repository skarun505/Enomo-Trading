Ran list all activeTab sections in Admin and Manager dashboards

Here is the complete breakdown of **all tabs, features, and functions** for both **Admin** ([AdminDashboard.tsx](file:///c:/Users/SAVY%20PC/Videos/Personal%20Project/Binary%20Trade App - RE/frontend/src/components/AdminDashboard.tsx)) and **Manager** ([ManagerDashboard.tsx](file:///c:/Users/SAVY%20PC/Videos/Personal%20Project/Binary%20Trade App - RE/frontend/src/components/ManagerDashboard.tsx)), backed by [backend/src/index.ts](file:///c:/Users/SAVY%20PC/Videos/Personal%20Project/Binary%20Trade App - RE/backend/src/index.ts):

---

## Part 1: Admin Dashboard (8 Tabs — Full Super-Admin Control)
*Shared Header & KPIs: Total Traders, Platform Volume, Total Deposits, Total Withdrawals, House Net P&L, Pending Cashier, INR/USD display toggle, 20s visibility-aware polling.*

### 1. `OVERVIEW`
- **Month-on-Month & Custom Date Period Selector:** Month picker (`YYYY-MM`), `From`/`To` custom dates, and quick presets (`This Month`, `Last Month`, `All Time`).
- **Period Summary Cards:** New Accounts, Period Deposits, Period Withdrawals, Net Cashflow, Period Trade Volume, and Period House P&L.
- **Month-on-Month Historical Table:** Aggregates every month's accounts, deposits, withdrawals, net cashflow, volume, and house P&L; clicking any row drills into that month's Cashflow ledger.
- **Quick Control Operations & Pending Cashier Preview:** Shortcuts to Users, Payments, Coupons, Markets, and one-click Approve/Reject on top 3 pending transactions.

### 2. `USERS` (Traders & Account Management)
- **Account Directory:** Card & Table views with `Created` timestamp (`u.createdAt`), Month/Date filter toggle, search by name/email/ID, and **password reveal/copy** (Super Admin only).
- **Create & Edit:** Create new trader accounts (`POST /api/admin/users/create` + welcome credentials email), edit profile/VIP/status (`POST /api/admin/users/:userId/update`), direct Demo/Real balance edit (`POST /api/admin/users/:userId/set-balances`), reset password, or delete trader (`DELETE /api/admin/users/:userId`).
- **Aadhaar KYC & Bank Lock:** Lazy-loads Aadhaar front/back images (`GET /api/admin/users/:userId/kyc-documents`), Approve/Reject KYC (`POST /api/admin/users/:id/kyc/review` with live WebSocket `BALANCE_UPDATE`), and manage locked bank details (`POST /api/admin/users/:userId/bank-details`).
- **Per-Trader Drilldowns:** View trader's Trades (`GET /api/admin/users/:userId/trades`), Cashflow History (`GET /api/admin/users/:userId/transactions`), and Individual Risk Settings.

### 3. `CASHFLOW` (Custom Date & User-Wise Ledger)
- **Filters & Month Picker:** Month picker (`YYYY-MM`), `From`/`To` dates, presets (`Today`, `Yesterday`, `Last 7 Days`, `This Month`, `Last Month`, `All Time`), Trader dropdown, Type (`DEPOSIT`/`WITHDRAWAL`), Status (`APPROVED`/`PENDING`/`REJECTED`).
- **KPIs & User-Wise Table:** Inflow Deposits, Outflow Payouts, Net Retained House Capital, Pending Exposure, plus per-trader deposit/withdrawal totals.
- **Filtered Transaction Ledger & Export:** Full timestamped ledger with Approve/Reject/Delete (`DELETE /api/admin/transactions/:id`) and **Export CSV**.

### 4. `PAYMENTS` (Cashier & Receiving Accounts)
- **Company Receiving Bank & UPI Settings:** View and edit live Cashier UPI ID, UPI Name, Bank Name, Account Number, IFSC, and instructions (`POST /api/admin/payment/settings`).
- **Transaction Review & Lazy Proof Slip:** Filter by status (`ALL`, `SUCCESS`, `FAILED`, `PENDING`), type, user, search (name/UTR/method), or Month/Date range.
- **Approve / Reject / Delete:** Approve credits principal + promo bonus (+1x deposit turnover & +3x bonus wagering); Reject refunds withdrawals automatically and sends Brevo email. Clicking **Proof Slip** lazy-fetches `GET /api/admin/transactions/:id/proof`.

### 5. `TRADES` (Live Trading Desk Stream)
- **Real-Time Contract Monitor:** Shows `Timestamp` (`openTime` + duration), Trader, Asset, Direction (`UP`/`DOWN`), Amount, Entry Price, Status (`OPEN`/`WON`/`LOST`), and Profit/Payout.
- **Filters & Controls:** Search by trader/asset/direction/status and Month/Date filter toggle, plus drilldown/delete actions.

### 6. `COUPONS` (Promo Codes & Bonus Rules)
- **Create & Manage Coupons:** Set code, bonus percentage, max bonus (INR/USD), min deposit, max usage, and active toggle (`GET/POST /api/admin/coupons`, `toggle`, `delete`).
- **Usage Tracking:** Tracks `usageCount` / `maxUsage` across approved deposits.

### 7. `RISK` (Quotex Risk & Settlement Engine)
- **Global Risk Settings:** Enable/disable engine, Target Win Rate slider (e.g., `20%`), Mode (`QUOTEX_OTC`, `STRICT`, `BALANCED`, `ORGANIC`), Micro-Pip Sniping toggle, and Apply-to-Real-Only toggle.
- **Per-Trader Risk Overrides:** Set custom win-rate and mode per individual trader (`POST /api/admin/users/:userId/risk`).

### 8. `MARKETS` (Asset Payouts & Live Price Control)
- **Payout Control:** Toggle Fixed 99% Return Mode or customize individual asset payout percentages (`50%–99%`).
- **Live Asset Feed Monitor:** View all 23 Crypto, Forex, Commodity, and Index assets and their live prices.

---

## Part 2: Manager Dashboard (6 Tabs — Operations & Compliance)
*Shared Header & KPIs: Pending Cashier, Approved Deposits, Approved Payouts, Total Traders, Active Open Trades, KYC Verified, 20s visibility-aware polling.*

### 1. `CASHIER` (Deposits, Withdrawals & Bank Settings)
- **Queue & Filters:** Filter by `PENDING`, `APPROVED`, `REJECTED`, `DEPOSIT`, `WITHDRAWAL`, `ALL`, and search by trader/UTR/method.
- **Approve / Reject:** Approve (`POST /api/manager/transactions/:id/approve`) or Reject with reason (`POST /api/manager/transactions/:id/reject` + auto-refund on withdrawals).
- **Lazy Proof Slip & Bank Settings:** Click **Proof Slip** to lazy-load `GET /api/admin/transactions/:id/proof`; edit company receiving Bank/UPI details (`POST /api/manager/payment/settings`).
- **Restriction:** Managers **cannot delete** deposit/withdrawal records (`403 Access Denied`).

### 2. `TRADERS` (Client Accounts & Aadhaar KYC)
- **Privacy-Scoped Directory:** Card & Table views via `GET /api/manager/users` (**passwords stripped** — visible only to Super Admin).
- **Account Actions:** Create client (`POST /api/manager/users/create` + welcome email), direct Demo/Real balance edit (`set-balances`), Demo reset (`reset-demo`), Freeze/Activate (`status`), password reset, and delete user.
- **KYC Review & Toggle:** Lazy-loads Aadhaar front/back images (`GET /api/admin/users/:userId/kyc-documents`), Approve/Reject via `POST /api/manager/users/:id/kyc/review`, or quick-toggle via `POST /api/manager/users/:id/kyc` (pushes live WebSocket `BALANCE_UPDATE`).
- **Drilldowns:** View per-trader Trades, Cashflow History, Individual Risk, and Bank Details Lock.

### 3. `TRADES` (Live Trading Stream)
- **Live Desk View:** Monitors all active and settled platform trades (`GET /api/manager/trades`) with search, trader drilldown, and trade deletion (`DELETE /api/manager/trades/:tradeId`).

### 4. `AUDIT` (Immutable Operations Log)
- **Audit Trail (`GET /api/manager/audit-logs`):** Chronological log of approvals, rejections, KYC decisions, balance edits, user creations, and risk changes with actor name, role, target, and timestamp.

### 5. `RISK` (Risk Engine Controls)
- **Global & Per-Trader Risk:** Configure global target win-rate, mode (`QUOTEX_OTC`, `STRICT`, `BALANCED`, `ORGANIC`), micro-pip sniping (`GET/POST /api/manager/risk/settings`), and per-trader overrides (`POST /api/manager/users/:userId/risk`).

### 6. `COUPONS` (Promo Code Management)
- **Create, Toggle & Delete:** Full coupon management (`GET/POST /api/manager/coupons`, `toggle`, `delete`) for deposit bonus campaigns.