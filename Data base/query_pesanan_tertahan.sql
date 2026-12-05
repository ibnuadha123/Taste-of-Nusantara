SELECT
  id                                          AS id_pesanan,
  customer_name                               AS pelanggan,
  telepon,
  total,
  created_at::date                            AS tanggal_pesan,
  date_part('day', NOW() - created_at)::int   AS lama_hari
FROM orders
WHERE status = 'diproses'
  AND created_at < NOW() - INTERVAL '2 days'
ORDER BY created_at;
