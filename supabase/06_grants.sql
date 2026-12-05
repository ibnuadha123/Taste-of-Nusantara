-- =====================================================================
-- 06_grants.sql  |  Hak akses tabel untuk role anon dan authenticated
-- =====================================================================
-- Masalah   : front-end mendapat "permission denied for table menus" (juga categories, gallery, dst.).
--             Itu error GRANT PostgreSQL, bukan RLS (RLS yang menolak menghasilkan 0 baris, bukan error).
--             Project Supabase baru tidak otomatis memberi GRANT pada tabel yang dibuat lewat SQL.
-- Prinsip   : GRANT hanya membuka "pintu" per role; siapa boleh melihat/mengubah baris yang mana
--             tetap diatur oleh policy RLS di 01-04 (semua tabel sudah enable RLS).
-- Prasyarat : 00-04 sudah dijalankan.
-- Aman diulang: GRANT yang sama boleh dijalankan berkali-kali.
-- Menyentuh tabel milik semua anggota: umumkan di grup sebelum menjalankan.
-- =====================================================================

-- Menu dan galeri: semua orang boleh melihat; ubah hanya lolos untuk admin (policy is_admin()).
grant select on public.categories, public.menus, public.gallery to anon, authenticated;
grant insert, update, delete on public.categories, public.menus, public.gallery to authenticated;

-- Pesanan: hanya pengguna login. Sengaja TIDAK ada GRANT INSERT pada orders:
-- pesanan dibuat lewat create_order() (security definer) agar total dihitung di database.
grant select, update, delete on public.orders to authenticated;
grant select, insert, update, delete on public.order_items to authenticated;  -- policy: hanya admin yang boleh mengubah

-- Reservasi: hanya pengguna login; policy membatasi ke milik sendiri (atau admin).
grant select, insert, update, delete on public.reservations to authenticated;

-- PEMERIKSAAN: setiap tabel harus punya SELECT untuk role yang sesuai
-- select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as hak
--   from information_schema.role_table_grants
--   where table_schema = 'public' and grantee in ('anon', 'authenticated')
--   group by 1, 2 order by 1, 2;
