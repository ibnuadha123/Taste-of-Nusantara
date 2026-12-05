SELECT
  sesi,
  COUNT(*)                                             AS jumlah_pesanan,
  ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1)   AS persen_pesanan,
  SUM(total)                                           AS penjualan,
  ROUND(AVG(total))                                    AS rata_rata_nilai_pesanan
FROM (
  SELECT
    total,
    CASE
      WHEN EXTRACT(HOUR FROM created_at AT TIME ZONE 'Asia/Jakarta') BETWEEN 10 AND 13
        THEN '1. Siang (10.00-13.59)'
      WHEN EXTRACT(HOUR FROM created_at AT TIME ZONE 'Asia/Jakarta') BETWEEN 14 AND 17
        THEN '2. Sore (14.00-17.59)'
      WHEN EXTRACT(HOUR FROM created_at AT TIME ZONE 'Asia/Jakarta') BETWEEN 18 AND 21
        THEN '3. Malam (18.00-21.59)'
      ELSE '4. Di luar jam utama (22.00-09.59)'
    END AS sesi
  FROM orders
  WHERE status <> 'dibatalkan'
) per_pesanan
GROUP BY sesi
ORDER BY sesi;
