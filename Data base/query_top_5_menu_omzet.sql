SELECT
  m.nama                          AS menu,
  c.nama                          AS kategori,
  SUM(oi.qty)                     AS porsi_terjual,
  SUM(oi.qty * oi.harga_satuan)   AS omzet
FROM order_items oi
JOIN orders o     ON o.id = oi.order_id
JOIN menus m      ON m.id = oi.menu_id
JOIN categories c ON c.id = m.category_id
WHERE o.status = 'selesai'
GROUP BY m.id, m.nama, c.nama
ORDER BY omzet DESC
LIMIT 5;
