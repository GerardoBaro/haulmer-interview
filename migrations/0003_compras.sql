-- Nivel 1: comprar con control. Nivel 2: recetas, inventario y pérdidas.
CREATE TABLE suppliers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  -- Cada cuántos días entrega. Es el período que cubre la sugerencia.
  delivery_days INTEGER NOT NULL CHECK (delivery_days > 0)
);

-- El inventario se guarda en enteros de la unidad base. Se compra por envase: 1 saco = 25000 g.
CREATE TABLE supplies (
  id INTEGER PRIMARY KEY,
  supplier_id INTEGER NOT NULL REFERENCES suppliers (id),
  name TEXT NOT NULL UNIQUE,
  unit TEXT NOT NULL CHECK (unit IN ('g', 'ml', 'un')),
  pack TEXT NOT NULL,
  pack_size INTEGER NOT NULL CHECK (pack_size > 0),
  -- Precio por envase, sin IVA, hasta que exista una compra cerrada.
  initial_price INTEGER NOT NULL CHECK (initial_price > 0),
  reserve INTEGER NOT NULL DEFAULT 0 CHECK (reserve >= 0)
);

CREATE TABLE recipes (
  dish_id INTEGER NOT NULL REFERENCES dishes (id),
  supply_id INTEGER NOT NULL REFERENCES supplies (id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  PRIMARY KEY (dish_id, supply_id)
);

-- sent: espera al proveedor. changed: el proveedor propuso cambios. closed: factura revisada.
CREATE TABLE purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id INTEGER NOT NULL REFERENCES suppliers (id),
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'sent'
    CHECK (status IN ('sent', 'changed', 'confirmed', 'received', 'closed', 'cancelled')),
  delivery_date TEXT NOT NULL,
  confirmed_date TEXT,
  supplier_note TEXT NOT NULL DEFAULT '',
  replied_by TEXT CHECK (replied_by IN ('supplier', 'owner')),
  created_at INTEGER NOT NULL,
  replied_at INTEGER,
  received_at INTEGER,
  invoice_number INTEGER,
  invoiced_at INTEGER,
  resolution TEXT CHECK (resolution IN ('accepted', 'claimed', 'no_invoice')),
  closed_at INTEGER
);

-- Cantidades en envases y precios por envase, sin IVA. Cada etapa conserva su propio dato.
CREATE TABLE purchase_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  purchase_id INTEGER NOT NULL REFERENCES purchases (id),
  supply_id INTEGER NOT NULL REFERENCES supplies (id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  price INTEGER NOT NULL CHECK (price > 0),
  confirmed_qty INTEGER CHECK (confirmed_qty >= 0),
  confirmed_price INTEGER CHECK (confirmed_price > 0),
  received_qty INTEGER CHECK (received_qty >= 0),
  rejected_qty INTEGER CHECK (rejected_qty >= 0),
  invoiced_qty INTEGER CHECK (invoiced_qty >= 0),
  invoiced_price INTEGER CHECK (invoiced_price > 0),
  UNIQUE (purchase_id, supply_id)
);

-- El inventario es la suma de sus movimientos: siempre se puede explicar.
CREATE TABLE stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supply_id INTEGER NOT NULL REFERENCES supplies (id),
  kind TEXT NOT NULL CHECK (kind IN ('use', 'purchase', 'loss', 'count')),
  qty INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  cost INTEGER,
  order_item_id INTEGER REFERENCES order_items (id),
  purchase_item_id INTEGER UNIQUE REFERENCES purchase_items (id),
  created_at INTEGER NOT NULL,
  -- Un plato descuenta cada insumo una sola vez.
  UNIQUE (order_item_id, supply_id)
);

CREATE INDEX movements_by_supply ON stock_movements (supply_id, created_at);

CREATE VIEW supply_status AS
SELECT s.id, s.supplier_id, s.name, s.unit, s.pack, s.pack_size, s.reserve,
  (SELECT COALESCE(SUM(m.qty), 0) FROM stock_movements m WHERE m.supply_id = s.id) AS stock,
  (SELECT COALESCE(SUM(COALESCE(i.confirmed_qty, i.qty)), 0) * s.pack_size
   FROM purchase_items i JOIN purchases p ON p.id = i.purchase_id
   WHERE i.supply_id = s.id AND p.status IN ('sent', 'changed', 'confirmed')) AS incoming,
  COALESCE((SELECT i.qty FROM purchase_items i JOIN purchases p ON p.id = i.purchase_id
   WHERE i.supply_id = s.id AND p.status <> 'cancelled' ORDER BY p.id DESC LIMIT 1), 0) AS last_qty,
  -- Último precio pagado. Si la factura se reclamó, vale el precio confirmado.
  COALESCE((SELECT CASE WHEN p.resolution = 'accepted' THEN i.invoiced_price ELSE i.confirmed_price END
   FROM purchase_items i JOIN purchases p ON p.id = i.purchase_id
   WHERE i.supply_id = s.id AND p.status = 'closed' AND i.confirmed_qty > 0
   ORDER BY p.closed_at DESC, p.id DESC LIMIT 1), s.initial_price) AS price
FROM supplies s;
