-- Montos en CLP enteros. Fechas en milisegundos desde epoch.
CREATE TABLE staff (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('garzon', 'cocina', 'caja', 'dueno'))
);

CREATE TABLE tables (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  zone TEXT NOT NULL,
  seats INTEGER NOT NULL
);

CREATE TABLE dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL,
  name TEXT NOT NULL UNIQUE,
  -- Múltiplos de 10: no hay monedas de menor valor.
  price INTEGER NOT NULL CHECK (price > 0 AND price % 10 = 0),
  available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1))
);

-- Sin mesa, el pedido es para llevar y necesita el nombre del cliente.
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_id INTEGER REFERENCES tables (id),
  customer TEXT NOT NULL DEFAULT '',
  guests INTEGER NOT NULL DEFAULT 1 CHECK (guests > 0),
  waiter_id INTEGER NOT NULL REFERENCES staff (id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'cancelled')),
  opened_at INTEGER NOT NULL,
  CHECK (table_id IS NOT NULL OR customer <> '')
);

-- Una mesa tiene como máximo un pedido abierto.
CREATE UNIQUE INDEX one_open_order_per_table ON orders (table_id) WHERE status = 'open';

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders (id),
  dish_id INTEGER NOT NULL REFERENCES dishes (id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready', 'cancelled')),
  sent_at INTEGER NOT NULL
);

CREATE INDEX items_by_order ON order_items (order_id);

CREATE TABLE cash_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER NOT NULL REFERENCES staff (id),
  opened_at INTEGER NOT NULL,
  opening_amount INTEGER NOT NULL CHECK (opening_amount >= 0),
  closed_at INTEGER,
  counted_amount INTEGER CHECK (counted_amount >= 0)
);

-- Una sola caja abierta a la vez.
CREATE UNIQUE INDEX one_open_session ON cash_sessions ((1)) WHERE closed_at IS NULL;

-- Positivo si entra efectivo, negativo si sale.
CREATE TABLE cash_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES cash_sessions (id),
  amount INTEGER NOT NULL CHECK (amount <> 0),
  reason TEXT NOT NULL CHECK (reason <> ''),
  created_at INTEGER NOT NULL
);

-- Un pedido se paga una sola vez. El id es el número de boleta simulada.
CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders (id),
  session_id INTEGER NOT NULL REFERENCES cash_sessions (id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL CHECK (method IN ('card', 'cash')),
  received INTEGER,
  paid_at INTEGER NOT NULL
);

CREATE INDEX payments_by_date ON payments (paid_at);

CREATE VIEW order_summary AS
SELECT o.id, o.table_id, t.name AS table_name, o.customer, o.guests, o.status, o.opened_at,
  s.name AS waiter,
  COALESCE(SUM(i.qty * i.unit_price), 0) AS total,
  COALESCE(SUM(CASE WHEN i.status = 'pending' THEN i.qty END), 0) AS pending
FROM orders o
JOIN staff s ON s.id = o.waiter_id
LEFT JOIN tables t ON t.id = o.table_id
LEFT JOIN order_items i ON i.order_id = o.id AND i.status <> 'cancelled'
GROUP BY o.id;

CREATE VIEW cash_summary AS
SELECT c.id, c.opened_at, c.opening_amount, c.closed_at, c.counted_amount, s.name AS staff,
  c.cash, c.card, c.movements, c.opening_amount + c.cash + c.movements AS expected
FROM (
  SELECT cs.*,
    (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE session_id = cs.id AND method = 'cash') AS cash,
    (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE session_id = cs.id AND method = 'card') AS card,
    (SELECT COALESCE(SUM(amount), 0) FROM cash_movements WHERE session_id = cs.id) AS movements
  FROM cash_sessions cs
) c
JOIN staff s ON s.id = c.staff_id;
