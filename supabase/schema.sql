-- VOODA independent Supabase schema. Do not connect this project to BLOXIMAX.
create extension if not exists pgcrypto;
create table if not exists public.products (
 id text primary key, name text not null, category text not null, description text,
 price bigint not null check(price>=0), image_url text, is_active boolean not null default true,
 stock integer not null default 0 check(stock>=0), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), customer_name text not null,
 phone text not null, address text not null, notes text, items jsonb not null check(jsonb_typeof(items)='array'),
 total bigint not null check(total>=0), status text not null default 'new'
 check(status in ('new','confirmed','processing','shipped','completed','cancelled')),
 created_at timestamptz not null default now()
);
create table if not exists public.user_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role='admin')
);
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.user_roles enable row level security;
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products for select to anon,authenticated using(is_active=true);
drop policy if exists "Admins can read all products" on public.products;
create policy "Admins can read all products" on public.products for select to authenticated using(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products" on public.products for insert to authenticated with check(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products" on public.products for update to authenticated using(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin')) with check(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products" on public.products for delete to authenticated using(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
drop policy if exists "Users can read own role" on public.user_roles;
create policy "Users can read own role" on public.user_roles for select to authenticated using((select auth.uid())=user_id);
drop policy if exists "Admins can read orders" on public.orders;
create policy "Admins can read orders" on public.orders for select to authenticated using(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
drop policy if exists "Visitors can submit orders" on public.orders;
drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders" on public.orders for update to authenticated using(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin')) with check(exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
revoke all on public.products from anon,authenticated;
grant select on public.products to anon,authenticated;
grant insert,update,delete on public.products to authenticated;
revoke all on public.orders from anon,authenticated;
revoke insert on public.orders from anon,authenticated;
grant select,update on public.orders to authenticated;
revoke all on public.user_roles from anon,authenticated;
grant select on public.user_roles to authenticated;
create or replace function public.place_order(p_customer_name text,p_phone text,p_address text,p_items jsonb,p_notes text default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_item jsonb; v_product public.products%rowtype; v_id text; v_qty integer; v_total bigint:=0; v_lines jsonb:='[]'::jsonb; v_order uuid;
begin
 if char_length(btrim(coalesce(p_customer_name,''))) not between 2 and 120 then raise exception 'نام مشتری معتبر نیست'; end if;
 if char_length(btrim(coalesce(p_phone,''))) not between 6 and 32 then raise exception 'شماره تماس معتبر نیست'; end if;
 if char_length(btrim(coalesce(p_address,''))) not between 5 and 2000 then raise exception 'آدرس معتبر نیست'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 50 then raise exception 'اقلام سفارش معتبر نیست'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_id:=nullif(btrim(v_item->>'product_id'),'');
  begin v_qty:=(v_item->>'quantity')::integer; exception when others then raise exception 'تعداد معتبر نیست'; end;
  if v_id is null or v_qty not between 1 and 50 then raise exception 'شناسه یا تعداد معتبر نیست'; end if;
  select * into v_product from public.products where id=v_id for update;
  if not found or not v_product.is_active then raise exception 'محصول در دسترس نیست'; end if;
  if v_product.stock<v_qty then raise exception 'موجودی کافی نیست: %',v_product.name; end if;
  update public.products set stock=stock-v_qty,updated_at=now() where id=v_product.id;
  v_total:=v_total+(v_product.price*v_qty);
  v_lines:=v_lines||jsonb_build_array(jsonb_build_object('product_id',v_product.id,'name',v_product.name,'quantity',v_qty,'unit_price',v_product.price,'line_total',v_product.price*v_qty,'image_url',v_product.image_url));
 end loop;
 insert into public.orders(customer_name,phone,address,notes,items,total) values(btrim(p_customer_name),btrim(p_phone),btrim(p_address),nullif(btrim(coalesce(p_notes,'')),''),v_lines,v_total) returning id into v_order;
 return v_order;
end; $$;
revoke all on function public.place_order(text,text,text,jsonb,text) from public;
grant execute on function public.place_order(text,text,text,jsonb,text) to anon,authenticated;
insert into public.products(id,name,category,description,price,image_url,is_active,stock) values
('s1','کاناپه آوید','sofa','پارچه لینن · رنگ شیری',48500000,'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80',true,10),
('s2','مبل راحتی رُما','sofa','فرم مینیمال · خاکی',62900000,'https://images.unsplash.com/photo-1550254478-ead40cc54513?auto=format&fit=crop&w=900&q=80',true,10),
('c1','صندلی نُوا','chair','چوب طبیعی · روکش کرم',12900000,'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80',true,10),
('c2','صندلی غذاخوری لاین','chair','چوب بلوط · طراحی ساده',8900000,'https://images.unsplash.com/photo-1598300056393-4aac492f4344?auto=format&fit=crop&w=900&q=80',true,10),
('t1','میز جلو مبلی آرت','table','چوب گردو · پرداخت مات',16500000,'https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=900&q=80',true,10),
('t2','میز کنار مبلی سِت','table','سنگ روشن · فلز شامپاینی',7400000,'https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=900&q=80',true,10),
('l1','چراغ رومیزی اِل','lighting','فلز برس‌خورده · نور گرم',5200000,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',true,10),
('l2','آویز سقفی اورا','lighting','شیشه مات · نور ملایم',6800000,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',true,10)
on conflict(id) do nothing;
