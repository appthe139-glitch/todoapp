-- Dharma & Discipline Tracker - Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor to set up all required tables.

create extension if not exists "pgcrypto";

-- 1. User Settings & Partner Share Preferences
create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  device_id text unique not null,
  partner_share_percent numeric(5, 2) not null default 10.00,
  morning_time text not null default '07:00',
  afternoon_time text not null default '14:00',
  night_time text not null default '21:30',
  timezone text not null default 'Asia/Kolkata',
  language text not null default 'hi',
  updated_at timestamptz not null default now()
);

-- 2. Daily Discipline & Universal Laws Checklist
create table if not exists public.daily_discipline (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  entry_date date not null,
  morning_planning boolean not null default false,
  priority_tasks jsonb not null default '[]'::jsonb,
  appreciation_count integer not null default 0 check (appreciation_count >= 0 and appreciation_count <= 5),
  zero_gossip boolean not null default false,
  self_upgrade_note text not null default '',
  night_review boolean not null default false,
  completion_score integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (device_id, entry_date)
);

-- 3. Income, Expenses & God's Partner Share Ledger
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  type text not null check (type in ('income', 'expense', 'seva')),
  amount numeric(12, 2) not null check (amount >= 0),
  category text not null default 'General',
  note text not null default '',
  partner_share_amount numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_device_created
  on public.transactions (device_id, created_at desc);

create index if not exists idx_daily_discipline_device_date
  on public.daily_discipline (device_id, entry_date desc);

-- 4. Web Push Subscriptions for Cron Reminders
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  morning_time text not null default '07:00',
  afternoon_time text not null default '14:00',
  night_time text not null default '21:30',
  timezone text not null default 'Asia/Kolkata',
  enabled boolean not null default true,
  last_sent_slot text,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.user_settings enable row level security;
alter table public.daily_discipline enable row level security;
alter table public.transactions enable row level security;
alter table public.push_subscriptions enable row level security;

-- Permissive policies for device-scoped client access (replace with auth.uid() when adding Supabase Auth)
create policy "Allow device access to user_settings"
  on public.user_settings for all using (true) with check (true);

create policy "Allow device access to daily_discipline"
  on public.daily_discipline for all using (true) with check (true);

create policy "Allow device access to transactions"
  on public.transactions for all using (true) with check (true);

create policy "Allow device access to push_subscriptions"
  on public.push_subscriptions for all using (true) with check (true);

-- 5. Custom Daily Schedule Reminders (with multiple pre-reminder offsets)
create table if not exists public.scheduled_reminders (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  title text not null,
  target_time text not null,
  offsets_minutes integer[] not null default '{30,15,5,2,0}',
  schedule_date text,
  completed_dates text[] not null default '{}',
  enabled boolean not null default true,
  last_sent_key text,
  created_at timestamptz not null default now()
);

create index if not exists idx_scheduled_reminders_device
  on public.scheduled_reminders (device_id, target_time asc);

alter table public.scheduled_reminders enable row level security;

create policy "Allow device access to scheduled_reminders"
  on public.scheduled_reminders for all using (true) with check (true);

-- 6. Home / Market Shopping List (Voice & Manual)
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  name text not null,
  bought boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_shopping_items_device
  on public.shopping_items (device_id, created_at desc);

alter table public.shopping_items enable row level security;

create policy "Allow device access to shopping_items"
  on public.shopping_items for all using (true) with check (true);

-- 7. User Feature Requests & Feedback
create table if not exists public.feature_requests (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  user_email text,
  title text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

alter table public.feature_requests enable row level security;

create policy "Allow device access to feature_requests"
  on public.feature_requests for all using (true) with check (true);
