-- =====================================================================
-- 02_ezer_pesanan.sql  |  Bagian Ezer: Pesanan dan checkout (orders, order_items, create_order)
-- =====================================================================
-- Prasyarat : 00 dan 01 sudah dijalankan (order_items merujuk menus).
-- Aman diulang: tabel/indeks IF NOT EXISTS, policy di-drop lalu dibuat ulang,
--               fungsi memakai CREATE OR REPLACE.
-- Catatan   : kolom telepon dan metode_pembayaran adalah tambahan kecil di luar usulan awal,
--             dibutuhkan form checkout. Sesuaikan dengan form final sebelum dijalankan.
-- =====================================================================

-- Tabel transaksi
create table if not exists public.orders (
  id                 bigint generated always as identity primary key,
  user_id            uuid references auth.users (id) on delete set null,
  customer_name      text not null
                     check (char_length(btrim(customer_name)) between 2 and 100),
  telepon            text check (telepon ~ '^\+?[0-9]{9,15}$'),
  metode_pembayaran  text,
  status             text not null default 'menunggu'
                     check (status in ('menunggu', 'diproses', 'selesai', 'dibatalkan')),
  total              integer not null default 0 check (total >= 0),
  created_at         timestamptz not null default now()
);
create index if not exists orders_created_at_idx on public.orders (created_at);
create index if not exists orders_status_idx     on public.orders (status);
create index if not exists orders_user_id_idx    on public.orders (user_id);

create table if not exists public.order_items (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references public.orders (id) on delete cascade,
  menu_id       bigint not null references public.menus (id) on delete restrict,
  qty           integer not null check (qty > 0),
  harga_satuan  integer not null check (harga_satuan > 0)
);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_menu_id_idx  on public.order_items (menu_id);

comment on table public.orders      is 'Bagian Ezer (Pesanan)';
comment on table public.order_items is 'Bagian Ezer (Pesanan)';

alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- Pelanggan melihat pesanannya sendiri; admin melihat dan mengelola semua.
-- Pelanggan TIDAK punya policy INSERT: pesanan dibuat lewat create_order() di bawah
-- supaya total dan harga dihitung di database, bukan dipercaya dari browser.
drop policy if exists "lihat pesanan sendiri atau admin" on public.orders;
drop policy if exists "admin ubah pesanan"               on public.orders;
drop policy if exists "admin hapus pesanan"              on public.orders;
create policy "lihat pesanan sendiri atau admin" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
create policy "admin ubah pesanan" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());
create policy "admin hapus pesanan" on public.orders
  for delete using (public.is_admin());

drop policy if exists "lihat item pesanan sendiri atau admin" on public.order_items;
drop policy if exists "admin kelola item pesanan"             on public.order_items;
create policy "lihat item pesanan sendiri atau admin" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );
create policy "admin kelola item pesanan" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

-- Checkout. Dipanggil dari React:
-- supabase.rpc('create_order', {
--   p_customer_name, p_telepon, p_metode,
--   p_items: [{ menu_id: 1, qty: 2 }, ...]
-- })
create or replace function public.create_order(
  p_customer_name text,
  p_telepon       text,
  p_metode        text,
  p_items         jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id bigint;
  v_total    integer := 0;
  r          record;
  v_harga    integer;
begin
  if auth.uid() is null then
    raise exception 'Harus login untuk memesan';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong';
  end if;

  insert into public.orders (user_id, customer_name, telepon, metode_pembayaran)
  values (auth.uid(), btrim(p_customer_name), p_telepon, p_metode)
  returning id into v_order_id;

  for r in
    select (e ->> 'menu_id')::bigint as menu_id, (e ->> 'qty')::integer as qty
    from jsonb_array_elements(p_items) as e
  loop
    select harga into v_harga from public.menus where id = r.menu_id;
    if v_harga is null then
      raise exception 'Menu % tidak ditemukan', r.menu_id;
    end if;

    insert into public.order_items (order_id, menu_id, qty, harga_satuan)
    values (v_order_id, r.menu_id, r.qty, v_harga);   -- CHECK qty > 0 berlaku

    v_total := v_total + r.qty * v_harga;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

revoke all on function public.create_order(text, text, text, jsonb) from public, anon;
grant execute on function public.create_order(text, text, text, jsonb) to authenticated;

-- PEMERIKSAAN
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('orders','order_items');
-- select tablename, policyname, cmd from pg_policies where schemaname = 'public' and tablename in ('orders','order_items') order by 1, 2;
