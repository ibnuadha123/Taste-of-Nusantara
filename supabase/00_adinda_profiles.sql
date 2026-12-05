-- =====================================================================
-- 00_adinda_profiles.sql  |  Bagian Adinda: Auth dan profiles
-- =====================================================================
-- STATUS: objek di BAGIAN A sudah ada di Supabase (dibuat lewat dashboard).
--         Bagian A hanya dokumentasi, JANGAN dijalankan ulang.
-- Yang perlu dijalankan sekali: BAGIAN B (perbaikan).
-- Jalankan lebih dulu daripada berkas 01 - 04 (semua policy memakai is_admin()).
-- =====================================================================

-- ---------------------------------------------------------------------
-- A. KEADAAN SEKARANG (dokumentasi, jangan dijalankan)
-- ---------------------------------------------------------------------
-- Tabel public.profiles : id (uuid, merujuk auth.users), nama (text), role (text, bawaan customer),
--                         created_at (timestamptz)
-- Trigger on_auth_user_created (auth.users) -> fungsi public.handle_new_user()
--   (security definer; hanya mengisi id dan nama, role TIDAK diambil dari metadata signUp)
-- Fungsi public.is_admin() (security definer)
-- Policy pada profiles:
--   "lihat profil sendiri atau admin"  SELECT  using (auth.uid() = id OR is_admin())
--   "ubah profil sendiri"              UPDATE  using (auth.uid() = id) with check (auth.uid() = id)
-- Hak kolom: role authenticated TIDAK boleh meng-UPDATE kolom role
--   (has_column_privilege('authenticated','public.profiles','role','UPDATE') = false)
-- Catatan: definisi lengkap tabel dan is_admin() belum ada di berkas ini. Ambil dari dashboard bila perlu
-- (select pg_get_functiondef('public.is_admin'::regproc);) lalu salin ke bagian A.

-- ---------------------------------------------------------------------
-- B. PERBAIKAN (jalankan sekali; aman diulang)
-- ---------------------------------------------------------------------

-- B1. Batas panjang nama. Jangan beri batas minimal: trigger mengisi nama kosong
--     bila metadata nama tidak ada, dan batas minimal akan menggagalkan pendaftaran.
alter table public.profiles drop constraint if exists profiles_nama_maks;
alter table public.profiles
  add constraint profiles_nama_maks check (char_length(btrim(nama)) <= 50);

-- B2. Potong nama dari metadata supaya nama panjang dari API tidak menggagalkan pendaftaran.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  insert into public.profiles (id, nama)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'nama', ''), 50));
  return new;
end;
$$;

-- B3. Penanda pemilik bagian.
comment on table public.profiles is 'Bagian Adinda (Auth dan profil pengguna)';

-- ---------------------------------------------------------------------
-- C. MENJADIKAN AKUN ADMIN (manual, tidak bisa dari aplikasi; itu disengaja)
-- ---------------------------------------------------------------------
-- 1. Daftar dulu lewat aplikasi, 2. salin id pengguna dari Authentication > Users, 3. jalankan:
-- update public.profiles set role = 'admin' where id = '<uuid-pengguna>';

-- ---------------------------------------------------------------------
-- D. PEMERIKSAAN
-- ---------------------------------------------------------------------
-- select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'profiles';
-- select conname from pg_constraint where conrelid = 'public.profiles'::regclass;
