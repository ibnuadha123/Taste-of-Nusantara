-- =====================================================================
-- 08_validasi_pesanan.sql  |  Validasi tambahan tabel pesanan (bagian Ezer)
-- =====================================================================
-- Masalah   : create_order() menerima metode pembayaran apa saja (teks bebas) dan qty
--             tanpa batas atas, karena belum ada constraint di database. Form React sudah
--             membatasi, tetapi API bisa dipanggil langsung tanpa melewati form.
-- Isi       : CHECK metode_pembayaran = pilihan di form checkout; CHECK qty 1-50.
-- Prasyarat : 07 SUDAH dijalankan (kalau belum, baris seed 'tunai'/'transfer'/'qris'
--             membuat constraint metode gagal dipasang).
-- Aman diulang: constraint di-drop dulu lalu dibuat ulang.
-- Menyentuh tabel orders dan order_items (bagian Ezer): minta persetujuan Ezer dan
-- umumkan di grup sebelum menjalankan.
-- =====================================================================

alter table public.orders drop constraint if exists orders_metode_pembayaran_check;
alter table public.orders
  add constraint orders_metode_pembayaran_check
  check (metode_pembayaran in ('Transfer Bank', 'E-Wallet', 'COD'));

-- Batas lama qty > 0 (order_items_qty_check) diganti dengan rentang 1-50.
alter table public.order_items drop constraint if exists order_items_qty_check;
alter table public.order_items
  add constraint order_items_qty_check check (qty between 1 and 50);

-- Pelanggaran dari create_order() menghasilkan error 23514, yang di PesananPage
-- diterjemahkan menjadi pesan "Data pesanan tidak valid ...".

-- PEMERIKSAAN
-- select conname, pg_get_constraintdef(oid) from pg_constraint
--   where conname in ('orders_metode_pembayaran_check', 'order_items_qty_check');
