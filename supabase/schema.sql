-- MARBA AUTO PARTS — Supabase schema
-- Run this once in the Supabase SQL editor.

create extension if not exists pgcrypto;

-- ---------- sellers ----------
create table if not exists sellers (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  active boolean default true,
  created_at timestamptz default now()
);

-- ---------- products ----------
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  price numeric not null default 0,
  qty integer not null default 0,
  created_at timestamptz default now()
);

-- ---------- customers ----------
create sequence if not exists customer_id_seq start 1;

create table if not exists customers (
  id text primary key default lpad(nextval('customer_id_seq')::text, 8, '0'),
  name text not null,
  viloyat text not null,
  manzil text,
  telegram_chat_id bigint,
  debt numeric not null default 0,
  created_at timestamptz default now()
);

-- ---------- sales ----------
create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  customer_id text not null references customers(id) on delete cascade,
  seller_name text not null,
  total numeric not null,
  paid numeric not null,
  created_at timestamptz default now()
);

create table if not exists sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  product_name text not null,
  price numeric not null,
  qty integer not null
);

-- ---------- standalone debt payments ----------
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  customer_id text not null references customers(id) on delete cascade,
  amount numeric not null,
  seller_name text not null,
  created_at timestamptz default now()
);

-- ---------- Telegram OTP login ----------
create table if not exists otp_codes (
  id uuid primary key default gen_random_uuid(),
  customer_id text not null references customers(id) on delete cascade,
  code text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists customer_sessions (
  token uuid primary key default gen_random_uuid(),
  customer_id text not null references customers(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- ---------- RLS ----------
alter table products enable row level security;
alter table customers enable row level security;
alter table sales enable row level security;
alter table sale_items enable row level security;
alter table payments enable row level security;
alter table sellers enable row level security;

-- sellers (authenticated staff) have full access to run the shop
create policy "staff full access products" on products for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "staff full access customers" on customers for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "staff full access sales" on sales for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "staff full access sale_items" on sale_items for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "staff full access payments" on payments for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "staff read sellers" on sellers for select
  using (auth.role() = 'authenticated');

-- anyone (customer mobile app, no login needed) can browse the parts catalog
create policy "public read products" on products for select
  using (true);

-- otp_codes / customer_sessions: no direct client access at all.
-- Only the edge functions (using the service role key) touch these tables.
alter table otp_codes enable row level security;
alter table customer_sessions enable row level security;
