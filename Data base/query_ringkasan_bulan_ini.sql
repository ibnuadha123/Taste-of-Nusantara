SELECT
  COUNT(*)                                                    AS pesanan_masuk,
  COUNT(*) FILTER (WHERE status = 'selesai')                  AS pesanan_selesai,
  COALESCE(SUM(total) FILTER (WHERE status = 'selesai'), 0)   AS omzet,
  ROUND(AVG(total) FILTER (WHERE status = 'selesai'))         AS rata_rata_nilai_pesanan
FROM orders
WHERE created_at >= date_trunc('month', NOW());
