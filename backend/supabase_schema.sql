-- Enomo Forex Trading — Supabase PostgreSQL Schema
create table if not exists fx_users (
  id text primary key,
  email text unique not null,
  name text not null,
  role text not null default 'TRADER',
  active_mode text not null default 'DEMO',
  demo_balance numeric not null default 10000,
  real_balance numeric not null default 0,
  leverage integer not null default 100,
  vip_level text not null default 'STANDARD',
  kyc_status text not null default 'UNVERIFIED',
  is_frozen boolean not null default false,
  daily_loss_limit numeric,
  daily_deposit_limit numeric,
  payload jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists fx_positions (
  id text primary key,
  user_id text not null,
  symbol text not null,
  side text not null,
  lots numeric not null,
  entry_price numeric not null,
  payload jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists fx_closed_trades (
  id text primary key,
  user_id text not null,
  symbol text not null,
  realized_pnl numeric not null,
  payload jsonb not null,
  closed_at timestamptz default now()
);

create table if not exists fx_transactions (
  id text primary key,
  user_id text not null,
  type text not null,
  amount_usd numeric not null,
  status text not null,
  payload jsonb not null,
  created_at timestamptz default now()
);

create table if not exists fx_support_tickets (
  id text primary key,
  user_id text not null,
  category text not null,
  status text not null,
  payload jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists fx_audit_logs (
  id text primary key,
  actor_id text not null,
  action text not null,
  payload jsonb not null,
  created_at timestamptz default now()
);
