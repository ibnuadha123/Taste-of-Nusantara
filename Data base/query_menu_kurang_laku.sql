SELECT
  m.nama                                         AS menu,
  c.nama                                         AS kategori,
  m.harga,
  COALESCE(SUM(oi.qty) FILTER (WHERE o.status <> 'dibatalkan'
                                 AND o.created_at >= NOW() - INTERVAL '30 days'), 0)
                                                 AS porsi_30_hari
FROM menus m
JOIN categories c        ON c.id = m.category_id
LEFT JOIN order_items oi ON oi.menu_id = m.id
LEFT JOIN orders o       ON o.id = oi.order_id
GROUP BY m.id, m.nama, c.nama, m.harga
ORDER BY porsi_30_hari ASC, m.nama
LIMIT 5;
