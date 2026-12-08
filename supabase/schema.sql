-- VOODA store schema + secure customer/admin access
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
create table if not exists public.user_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('admin'))
);
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.user_roles enable row level security;
-- Only a user can read their own role. No client-side role assignment is allowed.
drop policy if exists "Users can read own role" on public.user_roles;
create policy "Users can read own role" on public.user_roles for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products for select to anon, authenticated using (is_active = true);
drop policy if exists "Admins can read all products" on public.products;
create policy "Admins can read all products" on public.products for select to authenticated using (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin'));
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products" on public.products for insert to authenticated with check (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin'));
drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products" on public.products for update to authenticated using (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin')) with check (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin'));
drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products" on public.products for delete to authenticated using (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin'));
drop policy if exists "Visitors can submit orders" on public.orders;
create policy "Visitors can submit orders" on public.orders for insert to anon, authenticated with check (
 char_length(customer_name) between 2 and 120 and char_length(phone) between 6 and 32
 and char_length(address) between 5 and 2000 and jsonb_typeof(items) = 'array'
 and jsonb_array_length(items) between 1 and 50
);
drop policy if exists "Admins can read orders" on public.orders;
create policy "Admins can read orders" on public.orders for select to authenticated using (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin'));
drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders" on public.orders for update to authenticated using (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin')) with check (exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin'));
-- Explicit grants: new tables may not be exposed automatically by Supabase Data API.
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert on public.orders to anon, authenticated;
grant select, update on public.orders to authenticated;
grant select on public.user_roles to authenticated;
revoke all on public.user_roles from anon;
-- Admin account must first be created by the project owner in Supabase Authentication
-- with the owner's verified phone number and a strong password. Then assign admin:
-- insert into public.user_roles (user_id, role)
-- select id, 'admin' from auth.users where phone = '+98912XXXXXXXX'
-- on conflict (user_id) do update set role = excluded.role;
-- Never store plaintext passwords in public tables; Supabase Auth manages credentials.
