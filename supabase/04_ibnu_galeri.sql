-- =====================================================================
-- 04_ibnu_galeri.sql  |  Bagian Ibnu: Galeri (gallery)
-- =====================================================================
-- Prasyarat : 00 dan 01 sudah dijalankan (gallery merujuk menus).
-- Aman diulang: tabel/indeks IF NOT EXISTS, policy di-drop lalu dibuat ulang.
-- Seed data (data dummy) ada di berkas terpisah dan dijalankan SETELAH semua tabel ada.
-- =====================================================================

create table if not exists public.gallery (
  id       bigint generated always as identity primary key,
  menu_id  bigint not null unique references public.menus (id) on delete cascade,
  caption  text check (caption is null or char_length(caption) <= 100),
  urutan   integer not null default 0
);

comment on table public.gallery is 'Bagian Ibnu (Galeri)';

alter table public.gallery enable row level security;

-- Semua orang boleh melihat; hanya admin yang mengubah.
drop policy if exists "lihat galeri"        on public.gallery;
drop policy if exists "admin tambah galeri" on public.gallery;
drop policy if exists "admin ubah galeri"   on public.gallery;
drop policy if exists "admin hapus galeri"  on public.gallery;
create policy "lihat galeri"        on public.gallery for select using (true);
create policy "admin tambah galeri" on public.gallery for insert with check (public.is_admin());
create policy "admin ubah galeri"   on public.gallery for update using (public.is_admin()) with check (public.is_admin());
create policy "admin hapus galeri"  on public.gallery for delete using (public.is_admin());

-- PEMERIKSAAN
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename = 'gallery';
-- select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'gallery' order by 1;
