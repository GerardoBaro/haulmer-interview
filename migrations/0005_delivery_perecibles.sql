-- Delivery a clientes. Un pedido con dirección es delivery; su entrega avanza aparte del pago.
ALTER TABLE orders ADD COLUMN address TEXT;
ALTER TABLE orders ADD COLUMN phone TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN delivery_status TEXT CHECK (delivery_status IN ('preparing', 'on_way', 'delivered'));
ALTER TABLE orders ADD COLUMN courier TEXT CHECK (courier IN ('own', 'uber'));
ALTER TABLE orders ADD COLUMN dispatched_at INTEGER;
ALTER TABLE orders ADD COLUMN delivered_at INTEGER;

DROP VIEW order_summary;
CREATE VIEW order_summary AS
SELECT o.id, o.table_id, t.name AS table_name, o.customer, o.guests, o.status, o.opened_at,
  o.address, o.phone, o.delivery_status, o.courier, o.dispatched_at, o.delivered_at,
  s.name AS waiter,
  COALESCE(SUM(i.qty * i.unit_price), 0) AS total,
  COALESCE(SUM(CASE WHEN i.status = 'pending' THEN i.qty END), 0) AS pending
FROM orders o
JOIN staff s ON s.id = o.waiter_id
LEFT JOIN tables t ON t.id = o.table_id
LEFT JOIN order_items i ON i.order_id = o.id AND i.status <> 'cancelled'
GROUP BY o.id;

-- Cada cuántos días hay que revisar un perecible. NULL si no es perecible. Son valores de ejemplo.
ALTER TABLE supplies ADD COLUMN check_days INTEGER CHECK (check_days > 0);
UPDATE supplies SET check_days = 2 WHERE name IN ('Pollo', 'Carne de vacuno', 'Cerdo', 'Camarón', 'Pato');
UPDATE supplies SET check_days = 3 WHERE name IN ('Lechuga', 'Repollo', 'Tofu', 'Masa para wantán');
UPDATE supplies SET check_days = 7 WHERE name IN ('Cebolla', 'Zanahoria');

-- Cuándo se cargaron los datos de ejemplo.
CREATE TABLE demo (id INTEGER PRIMARY KEY CHECK (id = 1), loaded_at INTEGER NOT NULL);
