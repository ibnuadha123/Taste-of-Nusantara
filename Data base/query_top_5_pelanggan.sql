SELECT
  customer_name                 AS pelanggan,
  COUNT(*)                      AS jumlah_pesanan,
  SUM(total)                    AS total_belanja,
  MAX(created_at)::date         AS pesanan_terakhir
FROM orders
WHERE status = 'selesai'
GROUP BY customer_name
ORDER BY total_belanja DESC
LIMIT 5;
