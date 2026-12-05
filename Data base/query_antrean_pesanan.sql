SELECT
  status,
  COUNT(*)                                                      AS jumlah,
  SUM(total)                                                    AS nilai_tertahan,
  MIN(created_at)::date                                         AS pesanan_tertua,
  COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '1 day') AS lewat_24_jam
FROM orders
WHERE status IN ('menunggu', 'diproses')
GROUP BY status
ORDER BY status;
