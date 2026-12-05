-- =====================================================================
-- 01_hafifuddin_menu.sql  |  Bagian Hafifuddin: Menu (categories, menus)
-- =====================================================================
-- Prasyarat : 00 sudah ada (profiles dan is_admin()).
-- Urutan    : jalankan PERTAMA di antara tabel fitur. 02 (pesanan) dan 04 (galeri)
--             merujuk tabel menus, jadi harus menunggu berkas ini.
-- Aman diulang: tabel/indeks memakai IF NOT EXISTS, policy di-drop dulu lalu dibuat ulang.
-- =====================================================================

create table if not exists public.categories (
  id    bigint generated always as identity primary key,
  nama  text not null unique
        check (char_length(btrim(nama)) between 2 and 50)
);

-- Tabel master
create table if not exists public.menus (
  id           bigint generated always as identity primary key,
  nama         text not null
               check (char_length(btrim(nama)) between 2 and 100),
  harga        integer not null check (harga > 0),
  category_id  bigint not null references public.categories (id) on delete restrict,
  gambar       text,
  deskripsi    text,
  created_at   timestamptz not null default now()
);
create index if not exists menus_category_id_idx on public.menus (category_id);

comment on table public.categories is 'Bagian Hafifuddin (Menu)';
comment on table public.menus      is 'Bagian Hafifuddin (Menu)';

alter table public.categories enable row level security;
alter table public.menus      enable row level security;

-- Semua orang boleh melihat; hanya admin yang mengubah.
drop policy if exists "lihat kategori"        on public.categories;
drop policy if exists "admin tambah kategori" on public.categories;
drop policy if exists "admin ubah kategori"   on public.categories;
drop policy if exists "admin hapus kategori"  on public.categories;
create policy "lihat kategori"        on public.categories for select using (true);
create policy "admin tambah kategori" on public.categories for insert with check (public.is_admin());
create policy "admin ubah kategori"   on public.categories for update using (public.is_admin()) with check (public.is_admin());
create policy "admin hapus kategori"  on public.categories for delete using (public.is_admin());

drop policy if exists "lihat menu"        on public.menus;
drop policy if exists "admin tambah menu" on public.menus;
drop policy if exists "admin ubah menu"   on public.menus;
drop policy if exists "admin hapus menu"  on public.menus;
create policy "lihat menu"        on public.menus for select using (true);
create policy "admin tambah menu" on public.menus for insert with check (public.is_admin());
create policy "admin ubah menu"   on public.menus for update using (public.is_admin()) with check (public.is_admin());
create policy "admin hapus menu"  on public.menus for delete using (public.is_admin());

-- PEMERIKSAAN
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('categories','menus');
-- select tablename, policyname, cmd from pg_policies where schemaname = 'public' and tablename in ('categories','menus') order by 1, 2;
