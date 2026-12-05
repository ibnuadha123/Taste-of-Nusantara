-- =====================================================================
-- 09_akses_fungsi.sql  |  Cabut akses API ke fungsi trigger (bagian Adinda)
-- =====================================================================
-- Masalah   : Security Advisor Supabase melaporkan handle_new_user() (SECURITY DEFINER)
--             bisa dipanggil role anon/authenticated lewat /rest/v1/rpc/handle_new_user.
--             Fungsi ini hanya untuk trigger on_auth_user_created; Postgres menolak
--             pemanggilan langsung fungsi trigger, tetapi lebih rapi bila aksesnya dicabut.
-- Aman      : trigger tetap berjalan, karena hak EXECUTE hanya diperiksa saat fungsi
--             dipanggil langsung, bukan saat trigger dipicu.
-- Tidak diubah: is_admin() tetap bisa dipanggil anon/authenticated, karena policy RLS
--             memanggilnya atas nama pengguna yang sedang mengakses tabel.
-- Aman diulang: REVOKE yang sama boleh dijalankan berkali-kali.
-- =====================================================================

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- PEMERIKSAAN: anon dan authenticated harus false
-- select has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE')          as anon,
--        has_function_privilege('authenticated', 'public.handle_new_user()', 'EXECUTE') as authenticated;
-- Uji: daftar akun baru lewat aplikasi, lalu pastikan barisnya muncul di tabel profiles.
