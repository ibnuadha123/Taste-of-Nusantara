SELECT
    m.nama AS nama_menu,
    SUM(oi.qty) AS total_terjual
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
JOIN menus m ON oi.menu_id = m.id
WHERE o.status = 'selesai'
GROUP BY m.id, m.nama
ORDER BY total_terjual DESC
LIMIT 5;