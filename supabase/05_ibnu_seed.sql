-- =====================================================================
-- 05_ibnu_seed.sql  |  Bagian Ibnu: Seed data (data dummy)
-- =====================================================================
-- Prasyarat : 00, 01, 02, dan 04 sudah dijalankan (semua tabel ada).
-- Jalankan  : di SQL Editor Supabase (role postgres, melewati RLS).
-- Isi       : 3 kategori, 30 menu (dari versi UTS), 30 item galeri,
--             90 pesanan Okt-Des 2026 beserta order_items.
-- Aman diulang:
--   - kategori/menu/galeri hanya ditambahkan bila belum ada;
--   - pesanan dilewati bila sudah ada pesanan seed (user_id kosong).
-- Pesanan seed ditandai dengan user_id = null (pesanan asli dari create_order()
-- selalu punya user_id), sehingga mudah dibedakan dan dihapus.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Kategori (min. 3)
-- ---------------------------------------------------------------------
insert into public.categories (nama)
values ('Hidangan Utama'), ('Minuman'), ('Hidangan Penutup')
on conflict (nama) do nothing;

-- ---------------------------------------------------------------------
-- 2. Menu (tabel master, min. 10). Gambar ada di public/images/.
-- ---------------------------------------------------------------------
insert into public.menus (nama, harga, category_id, gambar, deskripsi)
select v.nama, v.harga, c.id, v.gambar, v.deskripsi
from (values
  ('Rendang Sapi',            'Hidangan Utama',   35000, '/images/rendang.jpg',                 'Daging sapi empuk dimasak lama dengan santan dan rempah khas Minang.'),
  ('Nasi Goreng Kampung',     'Hidangan Utama',   25000, '/images/nasi-goreng-kampung.jpg',     'Nasi goreng bumbu sederhana dengan telur dan ikan teri.'),
  ('Soto Betawi',             'Hidangan Utama',   30000, '/images/soto-betawi.jpg',             'Soto berkuah santan gurih dengan daging dan jeroan sapi.'),
  ('Ayam Bakar Taliwang',     'Hidangan Utama',   32000, '/images/ayam-bakar-taliwang.jpg',     'Ayam bakar pedas khas Lombok dengan bumbu cabai dan terasi.'),
  ('Gado-Gado',               'Hidangan Utama',   22000, '/images/gado-gado.jpg',               'Sayuran rebus dengan bumbu kacang dan kerupuk.'),
  ('Pempek Palembang',        'Hidangan Utama',   28000, '/images/pempek-palembang.jpg',        'Olahan ikan dan sagu disajikan dengan kuah cuko asam pedas.'),
  ('Sate Padang',             'Hidangan Utama',   30000, '/images/sate-padang.jpg',             'Sate daging dengan kuah kental berbumbu rempah khas Padang.'),
  ('Nasi Liwet Solo',         'Hidangan Utama',   27000, '/images/nasi-liwet-solo.jpg',         'Nasi gurih santan dengan suwiran ayam, telur, dan sambal.'),
  ('Rawon',                   'Hidangan Utama',   30000, '/images/rawon.jpg',                   'Sup daging sapi khas Jawa Timur dengan kuah hitam kluwek yang gurih.'),
  ('Gudeg Jogja',             'Hidangan Utama',   25000, '/images/gudeg-jogja.jpg',             'Nangka muda dimasak dengan santan dan gula merah, disajikan dengan nasi dan lauk.'),
  ('Coto Makassar',           'Hidangan Utama',   30000, '/images/coto-makassar.jpg',           'Sup daging dan jeroan sapi khas Makassar dengan kuah rempah dan kacang.'),
  ('Ayam Betutu',             'Hidangan Utama',   35000, '/images/ayam-betutu.jpg',             'Ayam berbumbu base genep khas Bali dengan aroma rempah yang kaya.'),
  ('Papeda Ikan Kuah Kuning', 'Hidangan Utama',   32000, '/images/papeda-ikan-kuah-kuning.jpg', 'Papeda bertekstur kenyal disajikan bersama ikan dan kuah kuning khas Papua.'),
  ('Es Teh Manis',            'Minuman',           6000, '/images/teh-manis.jpg',               'Teh dingin dengan gula, minuman wajib pendamping makan.'),
  ('Es Cendol',               'Minuman',          12000, '/images/es-cendol.jpg',               'Cendol hijau dengan santan dan gula merah cair.'),
  ('Wedang Jahe',             'Minuman',          10000, '/images/wedang-jahe.jpg',             'Minuman jahe hangat dengan gula aren.'),
  ('Kopi Tubruk',             'Minuman',          12000, '/images/kopi-tubruk.jpg',             'Kopi hitam seduh langsung, pekat dan harum.'),
  ('Es Kelapa Muda',          'Minuman',          15000, '/images/es-kelapa-muda.jpg',          'Air dan daging kelapa muda dengan sirup dan es batu.'),
  ('Bandrek',                 'Minuman',          10000, '/images/bandrek.jpg',                 'Minuman hangat khas Sunda dari jahe, gula aren, dan rempah.'),
  ('Es Doger',                'Minuman',          12000, '/images/es-doger.jpg',                'Minuman es serut khas Indonesia dengan santan, tape, ketan hitam, dan sirup.'),
  ('Bir Pletok',              'Minuman',          10000, '/images/bir-pletok.jpg',              'Minuman tradisional Betawi tanpa alkohol dengan jahe dan aneka rempah.'),
  ('Klepon',                  'Hidangan Penutup', 10000, '/images/klepon.jpg',                  'Bola ketan isi gula merah dengan taburan kelapa parut.'),
  ('Pisang Goreng',           'Hidangan Penutup', 12000, '/images/pisang-goreng.jpg',           'Pisang digoreng dengan balutan tepung renyah.'),
  ('Es Campur',               'Hidangan Penutup', 15000, '/images/es-campur.jpg',               'Aneka buah dan agar dengan sirup, susu, dan es serut.'),
  ('Dadar Gulung',            'Hidangan Penutup', 10000, '/images/dadar-gulung.jpg',            'Kulit hijau tipis berisi kelapa dan gula merah.'),
  ('Bika Ambon',              'Hidangan Penutup', 15000, '/images/bika-ambon.jpg',              'Kue berongga lembut beraroma pandan, oleh-oleh khas Medan.'),
  ('Kue Lapis',               'Hidangan Penutup',  8000, '/images/kue-lapis.jpg',               'Kue kenyal berlapis warna-warni dengan rasa manis lembut.'),
  ('Serabi Solo',             'Hidangan Penutup', 10000, '/images/serabi-solo.jpg',             'Kue tradisional berbahan tepung beras dan santan dengan tekstur lembut.'),
  ('Kue Putu',                'Hidangan Penutup',  8000, '/images/kue-putu.jpg',                'Kue tepung beras berisi gula merah, dikukus dan disajikan dengan kelapa parut.'),
  ('Lapis Legit',             'Hidangan Penutup', 18000, '/images/lapis-legit.jpg',             'Kue tradisional berlapis-lapis dengan aroma rempah dan tekstur lembut.')
) as v(nama, kategori, harga, gambar, deskripsi)
join public.categories c on c.nama = v.kategori
where not exists (select 1 from public.menus m where m.nama = v.nama);

-- ---------------------------------------------------------------------
-- 3. Galeri: semua menu yang punya gambar, urutan mengikuti id menu.
--    caption null = halaman galeri memakai nama menu.
-- ---------------------------------------------------------------------
insert into public.gallery (menu_id, caption, urutan)
select m.id, null, row_number() over (order by m.id)
from public.menus m
where m.gambar like '/images/%'
on conflict (menu_id) do nothing;

-- ---------------------------------------------------------------------
-- 4. Pesanan (tabel transaksi, min. 50) + order_items.
--    Pembagian 90 pesanan (jam 10.00-21.00 WIB):
--      1-35  : Oktober 2026          -> selesai (85%) / dibatalkan
--      36-72 : 1-27 November 2026     -> selesai (85%) / dibatalkan
--      73-75 : 28-30 November 2026    -> diproses  (tertahan, untuk query status operasional)
--      76-81 : 1 Desember 2026 pagi   -> diproses  (tertahan > 2 hari saat presentasi 7-18 Des)
--      82-90 : 1 Des s.d. saat dijalankan -> menunggu / diproses / selesai / dibatalkan
--    Harga satuan diambil dari tabel menus, total = jumlah qty x harga_satuan.
--    setseed membuat hasil acak sama setiap kali dijalankan di database kosong.
-- ---------------------------------------------------------------------
do $$
declare
  nama_depan    text[] := array['Andi','Budi','Citra','Dewi','Eko','Fitri','Gilang','Hana','Indra','Joko',
                                'Kartika','Lestari','Maya','Nanda','Putri','Rizky','Sari','Teguh','Utami','Wahyu',
                                'Yusuf','Zahra','Ayu','Bayu','Dimas','Fajar','Intan','Rina','Siti','Tono'];
  nama_belakang text[] := array['Siregar','Nasution','Harahap','Lubis','Simanjuntak','Sitompul','Pane','Ginting',
                                'Tarigan','Sembiring','Saragih','Purba','Wijaya','Santoso','Pratama','Hidayat',
                                'Kusuma','Saputra','Rahmawati','Hutapea'];
  -- Sama dengan pilihan METODE di form checkout (src/pages/PesananPage.jsx)
  metode        text[] := array['Transfer Bank','E-Wallet','COD'];
  awal_des      constant timestamptz := timestamptz '2026-12-01 10:00+07';
  v_order_id    bigint;
  v_tanggal     timestamptz;
  v_status      text;
  v_acak        double precision;
  v_total       integer;
  v_qty         integer;
  v_menu        record;
  i             integer;
begin
  if exists (select 1 from public.orders where user_id is null) then
    raise notice 'Pesanan seed sudah ada (user_id kosong); bagian pesanan dilewati.';
    return;
  end if;
  if not exists (select 1 from public.menus) then
    raise exception 'Tabel menus kosong; bagian menu di atas harus berhasil dulu.';
  end if;

  perform setseed(0.2026);

  for i in 1..90 loop
    v_acak := random();

    if i <= 35 then
      v_tanggal := timestamptz '2026-10-01 10:00+07'
                   + make_interval(days => floor(random() * 31)::int) + random() * interval '11 hours';
      v_status  := case when v_acak < 0.85 then 'selesai' else 'dibatalkan' end;
    elsif i <= 72 then
      v_tanggal := timestamptz '2026-11-01 10:00+07'
                   + make_interval(days => floor(random() * 27)::int) + random() * interval '11 hours';
      v_status  := case when v_acak < 0.85 then 'selesai' else 'dibatalkan' end;
    elsif i <= 75 then
      v_tanggal := timestamptz '2026-11-28 10:00+07'
                   + make_interval(days => i - 73) + random() * interval '10 hours';
      v_status  := 'diproses';
    elsif i <= 81 then
      v_tanggal := least(now(), awal_des + random() * interval '4 hours');
      v_status  := 'diproses';
    else
      v_tanggal := awal_des + random() * greatest(now() - awal_des, interval '0');
      v_status  := case
                     when v_acak < 0.40 then 'menunggu'
                     when v_acak < 0.65 then 'diproses'
                     when v_acak < 0.90 then 'selesai'
                     else 'dibatalkan'
                   end;
    end if;

    insert into public.orders (user_id, customer_name, telepon, metode_pembayaran, status, total, created_at)
    values (
      null,
      nama_depan[1 + floor(random() * array_length(nama_depan, 1))::int] || ' ' ||
        nama_belakang[1 + floor(random() * array_length(nama_belakang, 1))::int],
      '08' || lpad(floor(random() * 10000000000)::bigint::text, 10, '0'),
      metode[1 + floor(random() * array_length(metode, 1))::int],
      v_status,
      0,
      v_tanggal
    )
    returning id into v_order_id;

    -- 1-4 menu berbeda per pesanan, qty 1-3
    v_total := 0;
    for v_menu in
      select id, harga from public.menus order by random() limit 1 + floor(random() * 4)::int
    loop
      v_qty := 1 + floor(random() * 3)::int;
      insert into public.order_items (order_id, menu_id, qty, harga_satuan)
      values (v_order_id, v_menu.id, v_qty, v_menu.harga);
      v_total := v_total + v_qty * v_menu.harga;
    end loop;

    update public.orders set total = v_total where id = v_order_id;
  end loop;

  raise notice 'Seed pesanan selesai: 90 pesanan.';
end;
$$;

-- ---------------------------------------------------------------------
-- PEMERIKSAAN (jalankan satu per satu)
-- ---------------------------------------------------------------------
-- select count(*) from public.categories;                                  -- min. 3
-- select count(*) from public.menus;                                       -- min. 10 (seed: 30)
-- select count(*) from public.gallery;                                     -- seed: 30
-- select count(*) from public.orders where user_id is null;                -- 90
-- select to_char(date_trunc('month', created_at at time zone 'Asia/Jakarta'), 'YYYY-MM') as bulan, count(*)
--   from public.orders group by 1 order by 1;                              -- Okt, Nov, Des
-- select status, count(*) from public.orders group by 1 order by 1;        -- 4 status
-- select count(*) from public.orders
--   where status = 'diproses' and created_at < now() - interval '2 days';  -- harus > 0
-- select count(*) from public.orders o
--   where o.total <> (select coalesce(sum(qty * harga_satuan), 0) from public.order_items where order_id = o.id);  -- harus 0

-- ---------------------------------------------------------------------
-- MENGHAPUS PESANAN SEED (bila perlu mengulang dari awal)
-- order_items ikut terhapus (on delete cascade). Menu/galeri tidak disentuh.
-- ---------------------------------------------------------------------
-- delete from public.orders where user_id is null;
