WITH per_pelanggan AS (
  SELECT customer_name, COUNT(*) AS jumlah_pesanan, SUM(total) AS belanja
  FROM orders
  WHERE status <> 'dibatalkan'
  GROUP BY customer_name
)
SELECT
  CASE WHEN jumlah_pesanan > 1 THEN 'Pelanggan berulang' ELSE 'Sekali beli' END AS jenis,
  COUNT(*)                                                   AS jumlah_pelanggan,
  SUM(jumlah_pesanan)                                        AS jumlah_pesanan,
  SUM(belanja)                                               AS total_belanja,
  ROUND(100.0 * SUM(belanja) / SUM(SUM(belanja)) OVER (), 1) AS kontribusi_persen
FROM per_pelanggan
GROUP BY 1
ORDER BY 1;
