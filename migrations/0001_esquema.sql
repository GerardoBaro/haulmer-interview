-- Montos en CLP enteros. Fechas en milisegundos desde epoch.
CREATE TABLE staff (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('garzon', 'cocina', 'caja', 'dueno'))
);

CREATE TABLE tables (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  seats INTEGER NOT NULL
);

CREATE TABLE dishes (
  id INTEGER PRIMARY KEY,
  category_es TEXT NOT NULL,
  category_zh TEXT NOT NULL,
  name_es TEXT NOT NULL,
  name_zh TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0)
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_id INTEGER NOT NULL REFERENCES tables (id),
  waiter_id INTEGER NOT NULL REFERENCES staff (id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid')),
  opened_at INTEGER NOT NULL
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
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready')),
  sent_at INTEGER NOT NULL
);

CREATE INDEX items_by_order ON order_items (order_id);

-- Un pedido se paga una sola vez.
CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders (id),
  amount INTEGER NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('card', 'cash')),
  paid_at INTEGER NOT NULL
);
