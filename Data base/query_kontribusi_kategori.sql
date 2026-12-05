SELECT
  c.nama                                                   AS kategori,
  SUM(oi.qty)                                              AS porsi_terjual,
  SUM(oi.qty * oi.harga_satuan)                            AS omzet,
  ROUND(100.0 * SUM(oi.qty * oi.harga_satuan)
        / SUM(SUM(oi.qty * oi.harga_satuan)) OVER (), 1)   AS kontribusi_persen
FROM order_items oi
JOIN orders o     ON o.id = oi.order_id
JOIN menus m      ON m.id = oi.menu_id
JOIN categories c ON c.id = m.category_id
WHERE o.status = 'selesai'
GROUP BY c.id, c.nama
ORDER BY omzet DESC;
