SELECT
  to_char(bulan, 'YYYY-MM')                      AS bulan,
  jumlah_pesanan,
  penjualan,
  hari_tercatat,
  ROUND(penjualan / hari_tercatat)               AS penjualan_per_hari,
  ROUND(100.0 * (penjualan / hari_tercatat
                 - LAG(penjualan / hari_tercatat) OVER (ORDER BY bulan))
        / LAG(penjualan / hari_tercatat) OVER (ORDER BY bulan), 1)
                                                 AS pertumbuhan_per_hari_persen
FROM (
  SELECT date_trunc('month', created_at)                                         AS bulan,
         COUNT(*)                                                                AS jumlah_pesanan,
         SUM(total)::numeric                                                     AS penjualan,
         LEAST(NOW(), date_trunc('month', created_at) + INTERVAL '1 month')::date
           - date_trunc('month', created_at)::date                               AS hari_tercatat
  FROM orders
  WHERE status <> 'dibatalkan'
  GROUP BY 1
) per_bulan
ORDER BY bulan;
