create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Owner emails: an account created with one of these becomes admin.
create table public.owner_emails (
  email text primary key
);
grant all on public.owner_emails to service_role;
alter table public.owner_emails enable row level security;

create or replace function public.assign_owner_role()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.email is not null and exists (select 1 from public.owner_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.assign_owner_role() from public, anon, authenticated;
create trigger on_auth_user_created_assign_owner
  after insert on auth.users
  for each row execute function public.assign_owner_role();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('hair','neck','earrings','bracelets','rings','handbags')),
  subcategory text not null default '',
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  images text[] not null default '{}',
  rating numeric(2,1) check (rating is null or (rating >= 0 and rating <= 5)),
  review_count integer not null default 0 check (review_count >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  is_trending boolean not null default false,
  is_best_seller boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Visitors can view available products" on public.products
  for select to anon using (is_available);
create policy "Customers see available products, owner sees all" on public.products
  for select to authenticated
  using (is_available or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owner can add products" on public.products
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Owner can edit products" on public.products
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Owner can delete products" on public.products
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end; $$;
create trigger products_touch_updated_at before update on public.products
  for each row execute function public.touch_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null,
  customer_name text not null,
  phone text not null,
  address text not null,
  payment_method text not null default 'cod' check (payment_method in ('cod')),
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Packed','Shipped','Delivered')),
  total numeric(12,2) not null check (total >= 0),
  created_at timestamptz not null default now()
);
create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Customers see their orders, owner sees all" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owner can update orders" on public.orders
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  category text not null,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "Customers see their order items, owner sees all" on public.order_items
  for select to authenticated
  using (
    order_id in (select id from public.orders where user_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

create or replace function public.place_order(_customer_name text, _phone text, _address text, _items jsonb)
returns text language plpgsql security definer set search_path = public
as $$
declare
  _uid uuid := auth.uid();
  _order_id uuid;
  _order_number text;
  _total numeric(12,2) := 0;
  _line record;
  _product public.products%rowtype;
begin
  if _uid is null then
    raise exception 'Please sign in to place an order.';
  end if;
  if length(trim(coalesce(_customer_name, ''))) < 2 or length(_customer_name) > 100 then
    raise exception 'Please enter your name.';
  end if;
  if trim(coalesce(_phone, '')) !~ '^\+?[0-9 ()-]{7,20}$' then
    raise exception 'Please enter a valid phone number.';
  end if;
  if length(trim(coalesce(_address, ''))) < 10 or length(_address) > 500 then
    raise exception 'Please enter your full delivery address.';
  end if;
  if _items is null or jsonb_typeof(_items) <> 'array'
     or jsonb_array_length(_items) = 0 or jsonb_array_length(_items) > 50 then
    raise exception 'Your cart is empty.';
  end if;

  _order_number := 'GLM-' || upper(substr(md5(gen_random_uuid()::text), 1, 8));
  insert into public.orders (order_number, user_id, customer_name, phone, address, total)
  values (_order_number, _uid, trim(_customer_name), trim(_phone), trim(_address), 0)
  returning id into _order_id;

  for _line in
    select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(_items) e
    group by 1
    order by 1
  loop
    select * into _product from public.products where id = _line.product_id for update;
    if not found or not _product.is_available then
      raise exception 'One of the items in your cart is no longer available.';
    end if;
    if _line.quantity is null or _line.quantity < 1 then
      raise exception 'Quantity must be at least 1.';
    end if;
    if _line.quantity > _product.stock then
      raise exception 'Only % left of %.', _product.stock, _product.name;
    end if;
    insert into public.order_items (order_id, product_id, product_name, category, unit_price, quantity)
    values (_order_id, _product.id, _product.name, _product.category, _product.price, _line.quantity);
    update public.products set stock = stock - _line.quantity where id = _product.id;
    _total := _total + _product.price * _line.quantity;
  end loop;

  update public.orders set total = _total where id = _order_id;
  return _order_number;
end;
$$;
revoke execute on function public.place_order(text, text, text, jsonb) from public, anon;
grant execute on function public.place_order(text, text, text, jsonb) to authenticated, service_role;