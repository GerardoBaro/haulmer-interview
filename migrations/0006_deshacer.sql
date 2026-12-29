-- Deshacer: cada acción guarda qué filas creó y cómo estaban las que cambió.
CREATE TABLE actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  -- Vale 1 solo dentro de la transacción de la acción. Fuera de ella no se registra nada.
  open INTEGER NOT NULL DEFAULT 0,
  undone TEXT UNIQUE
);

-- old es NULL si la acción creó la fila. order_id permite saber si el pedido cambió después.
CREATE TABLE action_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action_id INTEGER NOT NULL REFERENCES actions (id),
  tbl TEXT NOT NULL,
  row_id INTEGER NOT NULL,
  order_id INTEGER,
  old TEXT
);

CREATE INDEX log_by_row ON action_log (tbl, row_id);
CREATE INDEX log_by_action ON action_log (action_id);

CREATE TRIGGER log_insert_dishes AFTER INSERT ON dishes WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'dishes', NEW.id, NULL);
END;

CREATE TRIGGER log_insert_orders AFTER INSERT ON orders WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'orders', NEW.id, NULL);
END;

CREATE TRIGGER log_insert_order_items AFTER INSERT ON order_items WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'order_items', NEW.id, NEW.order_id);
END;

CREATE TRIGGER log_insert_cash_sessions AFTER INSERT ON cash_sessions WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'cash_sessions', NEW.id, NULL);
END;

CREATE TRIGGER log_insert_cash_movements AFTER INSERT ON cash_movements WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'cash_movements', NEW.id, NULL);
END;

CREATE TRIGGER log_insert_payments AFTER INSERT ON payments WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'payments', NEW.id, NULL);
END;

CREATE TRIGGER log_insert_purchases AFTER INSERT ON purchases WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'purchases', NEW.id, NULL);
END;

CREATE TRIGGER log_insert_purchase_items AFTER INSERT ON purchase_items WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'purchase_items', NEW.id, NULL);
END;

CREATE TRIGGER log_insert_stock_movements AFTER INSERT ON stock_movements WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id) VALUES ((SELECT id FROM actions WHERE open = 1), 'stock_movements', NEW.id, NULL);
END;

CREATE TRIGGER log_update_dishes AFTER UPDATE ON dishes WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id, old)
  VALUES ((SELECT id FROM actions WHERE open = 1), 'dishes', OLD.id, NULL, json_object('price', OLD.price, 'available', OLD.available));
END;

CREATE TRIGGER log_update_orders AFTER UPDATE ON orders WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id, old)
  VALUES ((SELECT id FROM actions WHERE open = 1), 'orders', OLD.id, NULL, json_object('table_id', OLD.table_id, 'status', OLD.status, 'delivery_status', OLD.delivery_status, 'courier', OLD.courier, 'dispatched_at', OLD.dispatched_at, 'delivered_at', OLD.delivered_at));
END;

CREATE TRIGGER log_update_order_items AFTER UPDATE ON order_items WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id, old)
  VALUES ((SELECT id FROM actions WHERE open = 1), 'order_items', OLD.id, OLD.order_id, json_object('status', OLD.status));
END;

CREATE TRIGGER log_update_cash_sessions AFTER UPDATE ON cash_sessions WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id, old)
  VALUES ((SELECT id FROM actions WHERE open = 1), 'cash_sessions', OLD.id, NULL, json_object('closed_at', OLD.closed_at, 'counted_amount', OLD.counted_amount));
END;

CREATE TRIGGER log_update_purchases AFTER UPDATE ON purchases WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id, old)
  VALUES ((SELECT id FROM actions WHERE open = 1), 'purchases', OLD.id, NULL, json_object('status', OLD.status, 'confirmed_date', OLD.confirmed_date, 'supplier_note', OLD.supplier_note, 'replied_by', OLD.replied_by, 'replied_at', OLD.replied_at, 'received_at', OLD.received_at, 'invoice_number', OLD.invoice_number, 'invoiced_at', OLD.invoiced_at, 'resolution', OLD.resolution, 'closed_at', OLD.closed_at));
END;

CREATE TRIGGER log_update_purchase_items AFTER UPDATE ON purchase_items WHEN EXISTS (SELECT 1 FROM actions WHERE open = 1) BEGIN
  INSERT INTO action_log (action_id, tbl, row_id, order_id, old)
  VALUES ((SELECT id FROM actions WHERE open = 1), 'purchase_items', OLD.id, NULL, json_object('confirmed_qty', OLD.confirmed_qty, 'confirmed_price', OLD.confirmed_price, 'received_qty', OLD.received_qty, 'rejected_qty', OLD.rejected_qty, 'invoiced_qty', OLD.invoiced_qty, 'invoiced_price', OLD.invoiced_price));
END;
