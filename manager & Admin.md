# Enomo Forex Trading — Admin & Manager Dashboard Reference

Complete breakdown of **all tabs, features, and endpoints** for both **Admin** ([AdminDashboard.tsx](file:///c:/Users/SAVY%20PC/Videos/Personal%20Project/Enomo%20Forex%20Trading/frontend/src/components/AdminDashboard.tsx)) and **Manager** ([ManagerDashboard.tsx](file:///c:/Users/SAVY%20PC/Videos/Personal%20Project/Enomo%20Forex%20Trading/frontend/src/components/ManagerDashboard.tsx)), backed by [deskRoutes.ts](file:///c:/Users/SAVY%20PC/Videos/Personal%20Project/Enomo%20Forex%20Trading/backend/src/routes/deskRoutes.ts) and [ForexBrokerEngine.ts](file:///c:/Users/SAVY%20PC/Videos/Personal%20Project/Enomo%20Forex%20Trading/backend/src/engine/ForexBrokerEngine.ts).

> **Role Enforcement:** All `/api/desk/*` routes require `requireAuth` + `requireDeskRole` (`MANAGER` or `ADMIN`). Destructive endpoints (`DELETE /users/:id`, `DELETE /users/:id/trades`, `DELETE /users/:id/deposits`, `DELETE /transactions/:id`, `GET /security-logs`) require `requireAdminRole`. Managers cannot create `MANAGER`/`ADMIN` accounts or modify `ADMIN` (or other `MANAGER`) accounts.

---

## Part 1: Admin Dashboard (10 Tabs — Full Super-Admin Control)
*Shared controls: Dark/Light theme toggle, INR/USD display currency switcher (`INR_PER_USD = 85`), live refresh.*

### 1. `OVERVIEW`
- Platform overview KPIs (`GET /api/desk/overview`), quick links to operational tabs, and pending cashier summary.

### 2. `USERS` (Traders & Account Management)
- Directory (`GET /api/desk/users`), create accounts (`POST /api/desk/users` and OTP-verified `POST /api/desk/users/verify-create`), edit profile/VIP/leverage (`PATCH /api/desk/users/:id`).
- Balance adjustments (`POST /api/desk/users/:id/adjust`), direct Demo/Real balance set (`POST /api/desk/users/:id/set-balances`), Demo reset (`POST /api/desk/users/:id/reset-demo`), Freeze/Unfreeze (`POST /api/desk/users/:id/freeze`), Crypto access toggle (`POST /api/desk/users/:id/crypto`), password reset (`POST /api/desk/users/:id/reset-password`).
- KYC document viewer (`GET /api/desk/users/:id/kyc-doc`) and review (`POST /api/desk/users/:id/kyc`).
- Per-user drilldowns (`GET /api/desk/users/:id/trades`, `GET /api/desk/users/:id/transactions`) and individual risk overrides (`PUT /api/desk/users/:id/risk`).
- **Admin-only destructive actions:** Delete user (`DELETE /api/desk/users/:id`), clear user trades (`DELETE /api/desk/users/:id/trades`), clear user deposits (`DELETE /api/desk/users/:id/deposits`).

### 3. `CASHFLOW`
- Date/period & user-wise cashflow breakdown derived from `GET /api/desk/transactions`, with filters and export controls.

### 4. `PAYMENTS` (Cashier & Receiving Accounts)
- Manage company receiving bank/UPI settings (`PUT /api/desk/payment-settings`).
- Review deposits/withdrawals (`GET /api/desk/transactions`), lazy-load payment proof (`GET /api/desk/transactions/:id/proof`), approve/reject (`POST /api/desk/transactions/:id/review`), and Admin-only delete (`DELETE /api/desk/transactions/:id`).

### 5. `TRADES` (Open Positions & Closed History)
- Monitor open positions and recent closed trades (`GET /api/desk/positions`).
- Force-close positions with optional validated custom exit price (`POST /api/desk/positions/:id/force-close`).

### 6. `RISK` (Routing, Margin & Spread Engine)
- Read/update global risk config (`GET /api/desk/risk`, `PUT /api/desk/risk`): routing mode, margin call level %, stop-out level %, and spread markup pips.
- Per-trader risk overrides (`PUT /api/desk/users/:id/risk`).

### 7. `COUPONS` (Promo Codes)
- List, create, toggle active state, and delete deposit promo codes (`GET/POST /api/desk/coupons`, `POST /api/desk/coupons/:id/toggle`, `DELETE /api/desk/coupons/:id`).

### 8. `MARKETS` (Instrument Management)
- Add new instruments (`POST /api/desk/instruments`) and update existing instrument parameters (`PATCH /api/desk/instruments/:symbol`).

### 9. `SUPPORT` (Helpdesk Tickets)
- View all tickets (`GET /api/desk/support/tickets`), reply (`POST /api/desk/support/tickets/:id/reply`), and update status (`PATCH /api/desk/support/tickets/:id/status`).

### 10. `AUDIT` (Operations & Security Trail)
- Chronological desk audit logs (`GET /api/desk/audit-logs`).
- Super-Admin security event logs (`GET /api/desk/security-logs`).

---

## Part 2: Manager Dashboard (7 Tabs — Operations & Compliance)
*Shared controls: Dark/Light theme toggle, INR/USD display currency switcher, live refresh.*

### 1. `CASHIER`
- Pending/processed deposit and withdrawal queue (`GET /api/desk/transactions`), lazy proof slip viewer (`GET /api/desk/transactions/:id/proof`), approve/reject (`POST /api/desk/transactions/:id/review`), and receiving account settings (`PUT /api/desk/payment-settings`).
- **Restriction:** Cannot delete transaction records (`403 Super Admin role required`).

### 2. `TRADERS`
- Manage trader accounts (`GET /api/desk/users`), create trader accounts (cannot assign `MANAGER`/`ADMIN` role), edit metadata, adjust/set balances, reset Demo, freeze/unfreeze, toggle Crypto access, reset trader passwords, review KYC, and inspect trades/transactions.
- **Restriction:** Cannot delete users or clear user trades/deposits; cannot modify `ADMIN` or other `MANAGER` accounts.

### 3. `TRADES`
- Monitor open positions and closed trades (`GET /api/desk/positions`) and force-close positions (`POST /api/desk/positions/:id/force-close`).

### 4. `RISK`
- Manage global risk settings (`GET/PUT /api/desk/risk`) and per-trader overrides (`PUT /api/desk/users/:id/risk`).

### 5. `COUPONS`
- Create, toggle, and delete promo codes (`GET/POST /api/desk/coupons`, `toggle`, `DELETE`).

### 6. `SUPPORT`
- View, reply to, and update status of customer support tickets (`GET/POST/PATCH /api/desk/support/tickets...`).

### 7. `AUDIT`
- View desk audit trail (`GET /api/desk/audit-logs`).
- **Restriction:** Cannot access `/api/desk/security-logs` (`403 Super Admin role required`).
