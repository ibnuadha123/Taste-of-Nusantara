-- =====================================================================
-- 03_naufal_reservasi.sql  |  Bagian Naufal: Reservasi (reservations)
-- =====================================================================
-- Prasyarat : 00 sudah ada (is_admin()). Tidak bergantung pada 01 atau 02,
--             jadi boleh dijalankan kapan saja setelah 00.
-- Aman diulang: tabel/indeks IF NOT EXISTS, policy di-drop lalu dibuat ulang.
-- =====================================================================

create table if not exists public.reservations (
  id           bigint generated always as identity primary key,
  user_id      uuid references auth.users (id) on delete set null,
  nama         text not null
               check (char_length(btrim(nama)) between 2 and 100),
  tanggal      date not null,
  jam          time not null,
  jumlah_tamu  integer not null check (jumlah_tamu between 1 and 20),
  status       text not null default 'menunggu'
               check (status in ('menunggu', 'dikonfirmasi', 'dibatalkan')),
  created_at   timestamptz not null default now()
);
create index if not exists reservations_tanggal_idx on public.reservations (tanggal);
create index if not exists reservations_user_id_idx on public.reservations (user_id);
-- "Tanggal tidak boleh lampau" divalidasi di form React (CHECK dengan now()
-- tidak dianjurkan karena tidak immutable).

comment on table public.reservations is 'Bagian Naufal (Reservasi)';

alter table public.reservations enable row level security;

-- Pelanggan membuat, melihat, mengubah, dan membatalkan miliknya; admin mengelola semua.
-- Pelanggan tidak bisa mengubah status menjadi 'dikonfirmasi'.
drop policy if exists "lihat reservasi sendiri atau admin"      on public.reservations;
drop policy if exists "buat reservasi sendiri"                  on public.reservations;
drop policy if exists "ubah atau batalkan reservasi sendiri"    on public.reservations;
drop policy if exists "admin ubah reservasi"                    on public.reservations;
drop policy if exists "admin hapus reservasi"                   on public.reservations;

create policy "lihat reservasi sendiri atau admin" on public.reservations
  for select using (user_id = auth.uid() or public.is_admin());
create policy "buat reservasi sendiri" on public.reservations
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'menunggu');
create policy "ubah atau batalkan reservasi sendiri" on public.reservations
  for update to authenticated
  using (user_id = auth.uid() and status = 'menunggu')
  with check (user_id = auth.uid() and status in ('menunggu', 'dibatalkan'));
create policy "admin ubah reservasi" on public.reservations
  for update using (public.is_admin()) with check (public.is_admin());
create policy "admin hapus reservasi" on public.reservations
  for delete using (public.is_admin());

-- PEMERIKSAAN
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename = 'reservations';
-- select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'reservations' order by 1;
