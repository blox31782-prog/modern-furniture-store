-- VOODA furniture store schema
-- Run this migration in Supabase SQL Editor after confirming project access.
create extension if not exists pgcrypto;
create table if not exists public.products (
 id text primary key, name text not null, category text not null, description text,
 price bigint not null check (price >= 0), image_url text, is_active boolean not null default true,
 stock integer not null default 0 check (stock >= 0), created_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), customer_name text not null,
 phone text not null, address text not null, notes text,
 items jsonb not null, total bigint not null check (total >= 0),
 status text not null default 'new' check (status in ('new','confirmed','processing','shipped','completed','cancelled')),
 created_at timestamptz not null default now()
);
alter table public.products enable row level security;
alter table public.orders enable row level security;
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products for select using (is_active = true);
drop policy if exists "Visitors can submit orders" on public.orders;
create policy "Visitors can submit orders" on public.orders for insert with check (
 char_length(customer_name) between 2 and 120 and
 char_length(phone) between 6 and 32 and
 char_length(address) between 5 and 2000 and
 jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50
);
-- No public SELECT/UPDATE/DELETE policy on orders. Manage orders only from a trusted,
-- authenticated admin environment or server-side function; never expose service_role keys.
