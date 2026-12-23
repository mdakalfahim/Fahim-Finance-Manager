-- Fahim Finance Manager: Supabase PostgreSQL schema
-- Apply in Supabase SQL Editor. Every user's records are isolated by RLS.
create extension if not exists pgcrypto;

create table if not exists public.finance_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null check (module in ('Accounts','Transactions','Transfers','Budgets','Goals','Assets','Debts','Bills')),
  data jsonb not null default '{}'::jsonb,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists finance_records_user_module_idx
  on public.finance_records(user_id, module, updated_at desc);
create index if not exists finance_records_data_gin_idx
  on public.finance_records using gin(data);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{"baseCurrency":"AED","timezone":"Asia/Dubai","theme":"dark-purple","language":"en","rates":{"AED":1,"BDT":33,"USD":0.272,"EUR":0.25},"categories":["Salary","Food","Transport","Shopping","Housing","Utilities","Healthcare","Education","Business","Investment","Other"]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.finance_records enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "Users manage only their own finance records" on public.finance_records;
create policy "Users manage only their own finance records"
  on public.finance_records for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage only their own settings" on public.user_settings;
create policy "Users manage only their own settings"
  on public.user_settings for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.finance_records to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
