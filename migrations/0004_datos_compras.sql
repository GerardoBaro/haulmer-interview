-- Proveedores, precios y recetas ficticios. Las recetas están simplificadas.
INSERT INTO suppliers (id, name, contact, delivery_days) VALUES
  (1, 'Distribuidora Central', 'Marcela', 3),
  (2, 'Verduras Don Luis', 'Luis', 4),
  (3, 'Carnes del Sur', 'Patricio', 3),
  (4, 'Bebidas y Envases Ñuñoa', 'Carolina', 7);

INSERT INTO supplies (id, supplier_id, name, unit, pack, pack_size, initial_price, reserve) VALUES
  (1, 1, 'Pollo', 'g', 'kg', 1000, 4200, 2000),
  (2, 1, 'Arroz', 'g', 'saco de 25 kg', 25000, 28000, 40000),
  (3, 1, 'Fideos', 'g', 'paquete de 5 kg', 5000, 9500, 5000),
  (4, 1, 'Aceite', 'ml', 'bidón de 5 L', 5000, 11500, 5000),
  (5, 1, 'Masa para wantán', 'un', 'paquete de 100', 100, 5900, 100),
  (6, 2, 'Lechuga', 'g', 'unidad de 500 g', 500, 900, 1000),
  (7, 2, 'Repollo', 'g', 'kg', 1000, 800, 2000),
  (8, 2, 'Cebolla', 'g', 'malla de 5 kg', 5000, 4500, 5000),
  (9, 2, 'Zanahoria', 'g', 'kg', 1000, 700, 1000),
  (10, 2, 'Tofu', 'g', 'kg', 1000, 4800, 1000),
  (11, 3, 'Carne de vacuno', 'g', 'kg', 1000, 8900, 2000),
  (12, 3, 'Cerdo', 'g', 'kg', 1000, 5200, 2000),
  (13, 3, 'Camarón', 'g', 'kg', 1000, 9800, 1000),
  (14, 3, 'Pato', 'g', 'pieza de 2 kg', 2000, 13000, 4000),
  (15, 4, 'Té jazmín en hojas', 'g', 'kg', 1000, 12000, 200),
  (16, 4, 'Bebida en lata', 'un', 'caja de 24', 24, 14400, 24),
  (17, 4, 'Cerveza', 'un', 'caja de 24', 24, 21600, 24),
  (18, 4, 'Caja para llevar', 'un', 'paquete de 100', 100, 8900, 50);

-- Empanaditas de queso, plátano frito y helado quedan sin receta a propósito.
INSERT INTO recipes (dish_id, supply_id, qty) VALUES
  (1, 5, 2), (1, 7, 80), (1, 9, 30), (1, 6, 40), (1, 4, 30),
  (2, 5, 8), (2, 12, 60), (2, 6, 40), (2, 4, 40),
  (3, 5, 6), (3, 12, 60), (3, 6, 60),
  (4, 11, 200), (4, 8, 100), (4, 4, 20),
  (5, 1, 200), (5, 8, 60), (5, 9, 40), (5, 4, 20),
  (6, 1, 160), (6, 7, 120), (6, 9, 40), (6, 4, 20),
  (7, 12, 200), (7, 8, 60), (7, 4, 40),
  (8, 2, 130), (8, 8, 20), (8, 4, 15),
  (9, 3, 150), (9, 13, 120), (9, 7, 60), (9, 4, 20),
  (10, 2, 120),
  (11, 15, 5),
  (12, 16, 1),
  (14, 14, 500),
  (15, 13, 200), (15, 6, 40), (15, 4, 20),
  (16, 10, 200), (16, 7, 100), (16, 9, 40), (16, 4, 15),
  (17, 3, 150), (17, 11, 120), (17, 8, 40), (17, 4, 20),
  (18, 17, 1);
