SELECT
  metode_pembayaran,
  COUNT(*)                                                       AS jumlah_pesanan,
  COUNT(*) FILTER (WHERE status = 'dibatalkan')                  AS dibatalkan,
  ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'dibatalkan')
        / COUNT(*), 1)                                           AS persen_batal,
  SUM(total) FILTER (WHERE status <> 'dibatalkan')               AS penjualan,
  ROUND(100.0 * SUM(total) FILTER (WHERE status <> 'dibatalkan')
        / SUM(SUM(total) FILTER (WHERE status <> 'dibatalkan')) OVER (), 1)
                                                                 AS kontribusi_persen
FROM orders
GROUP BY metode_pembayaran
ORDER BY penjualan DESC;
