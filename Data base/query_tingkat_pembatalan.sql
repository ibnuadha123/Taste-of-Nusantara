SELECT
  ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'dibatalkan'
                                   AND created_at >= date_trunc('month', NOW()))
        / NULLIF(COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW())), 0), 1)
    AS persen_batal_bulan_ini,
  ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'dibatalkan') / COUNT(*), 1)
    AS persen_batal_keseluruhan,
  COALESCE(SUM(total) FILTER (WHERE status = 'dibatalkan'), 0)
    AS nilai_pesanan_batal
FROM orders;
