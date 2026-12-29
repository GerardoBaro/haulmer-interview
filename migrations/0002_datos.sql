-- Restaurante, personal y precios ficticios.
INSERT INTO staff (id, name, role) VALUES
  (1, 'Camila', 'garzon'),
  (2, 'Matías', 'garzon'),
  (3, 'Wei', 'garzon'),
  (4, 'Sr. Liang', 'cocina'),
  (5, 'Mei', 'caja'),
  (6, 'Sra. Chen', 'dueno');

INSERT INTO tables (id, name, zone, seats) VALUES
  (1, '1', 'Salón', 2), (2, '2', 'Salón', 2), (3, '3', 'Salón', 4), (4, '4', 'Salón', 4),
  (5, '5', 'Salón', 4), (6, '6', 'Salón', 6), (7, '7', 'Salón', 8), (8, '8', 'Salón', 10),
  (9, '9', 'Terraza', 2), (10, '10', 'Terraza', 2), (11, '11', 'Terraza', 4), (12, '12', 'Terraza', 4);

INSERT INTO dishes (id, category, name, price) VALUES
  (1, 'Entradas', 'Arrollado primavera', 4900),
  (2, 'Entradas', 'Wantán frito', 3900),
  (3, 'Entradas', 'Sopa wantán', 4500),
  (4, 'Platos', 'Carne mongoliana', 9800),
  (5, 'Platos', 'Pollo con almendras', 8900),
  (6, 'Platos', 'Chapsui de pollo', 8500),
  (7, 'Platos', 'Cerdo agridulce', 8900),
  (8, 'Arroz y fideos', 'Arroz chaufán', 4800),
  (9, 'Arroz y fideos', 'Fideos salteados con camarón', 9200),
  (10, 'Arroz y fideos', 'Arroz blanco', 2500),
  (11, 'Bebidas', 'Té jazmín', 2200),
  (12, 'Bebidas', 'Bebida en lata', 2000),
  (13, 'Entradas', 'Empanaditas de queso', 4200),
  (14, 'Platos', 'Pato asado', 15900),
  (15, 'Platos', 'Camarones al ajillo', 12900),
  (16, 'Platos', 'Tofu con verduras', 7900),
  (17, 'Arroz y fideos', 'Fideos con carne', 8700),
  (18, 'Bebidas', 'Cerveza', 3500),
  (19, 'Postres', 'Plátano frito con miel', 3800),
  (20, 'Postres', 'Helado', 3200);
