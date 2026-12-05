-- =====================================================================
-- 07_ibnu_metode_pembayaran.sql  |  Bagian Ibnu: samakan metode pembayaran seed
-- =====================================================================
-- Masalah   : seed lama mengisi metode_pembayaran dengan 'tunai', 'transfer', 'qris',
--             sedangkan form checkout memakai 'Transfer Bank', 'E-Wallet', 'COD'.
--             Akibatnya data campur dan query per metode pembayaran tidak rapi.
-- Pemetaan  : transfer -> Transfer Bank, qris -> E-Wallet, tunai -> COD
-- Cakupan   : hanya pesanan seed (user_id kosong); pesanan asli dari aplikasi tidak disentuh.
-- Prasyarat : 05 sudah dijalankan. Jalankan di SQL Editor (role postgres).
-- Aman diulang: baris yang sudah diubah tidak cocok lagi dengan WHERE.
-- Menyentuh tabel orders (bagian Ezer): umumkan di grup sebelum menjalankan.
-- =====================================================================

update public.orders
set metode_pembayaran = case metode_pembayaran
                          when 'transfer' then 'Transfer Bank'
                          when 'qris'     then 'E-Wallet'
                          when 'tunai'    then 'COD'
                        end
where user_id is null
  and metode_pembayaran in ('transfer', 'qris', 'tunai');

-- PEMERIKSAAN: hanya boleh ada 'COD', 'E-Wallet', 'Transfer Bank'
-- select metode_pembayaran, count(*) from public.orders group by 1 order by 1;
