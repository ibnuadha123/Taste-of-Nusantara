SELECT
  penjualan_bulan_ini,
  penjualan_periode_sama_bulan_lalu,
  ROUND(100.0 * (penjualan_bulan_ini - penjualan_periode_sama_bulan_lalu)
        / NULLIF(penjualan_periode_sama_bulan_lalu, 0), 1) AS perubahan_persen
FROM (
  SELECT
    SUM(total) FILTER (WHERE created_at >= date_trunc('month', NOW()))
      AS penjualan_bulan_ini,
    SUM(total) FILTER (WHERE created_at >= date_trunc('month', NOW()) - INTERVAL '1 month'
                         AND created_at <  NOW() - INTERVAL '1 month')
      AS penjualan_periode_sama_bulan_lalu
  FROM orders
  WHERE status <> 'dibatalkan'
) t;
