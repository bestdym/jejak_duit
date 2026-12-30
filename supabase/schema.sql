-- Duit Ku — Skema Database Supabase
-- Jalankan seluruh script ini di Supabase Dashboard → SQL Editor → New query → Run

-- 1. Tabel Dompet & Rekening
create table if not exists public.wallets (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('cash', 'ewallet', 'bank', 'savings')),
  name text not null,
  subtitle text not null default '',
  initial_balance numeric not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_wallets_user_id on public.wallets(user_id);

-- 2. Tabel Transaksi (Uang Masuk, Uang Keluar, Transfer)
create table if not exists public.transactions (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  wallet_id text not null references public.wallets(id) on delete cascade,
  transfer_id text,
  type text not null check (type in ('in', 'out')),
  amount numeric not null check (amount > 0),
  category text not null default 'Lainnya',
  description text not null,
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date on public.transactions(user_id, date desc);
create index if not exists idx_transactions_wallet_id on public.transactions(wallet_id);
create index if not exists idx_transactions_transfer_id on public.transactions(transfer_id);

-- 3. Tabel Target & Wishlist
create table if not exists public.goals (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric not null check (target_amount >= 0),
  current_amount numeric not null default 0,
  priority text not null default 'Sedang' check (priority in ('Tinggi', 'Sedang', 'Rendah')),
  target_date date,
  note text not null default '',
  completed boolean not null default false,
  completed_date date,
  paid_source_name text,
  paid_wallet_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_goals_user_id on public.goals(user_id);

-- 4. Aktifkan Row Level Security (RLS) supaya data antar user 100% terpisah
alter table public.wallets enable row level security;
alter table public.transactions enable row level security;
alter table public.goals enable row level security;

-- Policy Wallets
drop policy if exists "Users manage own wallets" on public.wallets;
create policy "Users manage own wallets"
  on public.wallets
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policy Transactions
drop policy if exists "Users manage own transactions" on public.transactions;
create policy "Users manage own transactions"
  on public.transactions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policy Goals
drop policy if exists "Users manage own goals" on public.goals;
create policy "Users manage own goals"
  on public.goals
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
