SELECT
    c.nama AS kategori,
    SUM(oi.qty) AS total_terjual
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
JOIN menus m ON oi.menu_id = m.id
JOIN categories c ON m.category_id = c.id
WHERE o.status = 'selesai'
GROUP BY c.id, c.nama
ORDER BY total_terjual DESC;