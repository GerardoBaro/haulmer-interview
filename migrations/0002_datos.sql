-- Restaurante, personal y precios ficticios.
INSERT INTO staff (id, name, role) VALUES
  (1, 'Camila', 'garzon'),
  (2, 'Matías', 'garzon'),
  (3, 'Wei', 'garzon'),
  (4, 'Sr. Liang', 'cocina'),
  (5, 'Mei', 'caja'),
  (6, 'Sra. Chen', 'dueno');

INSERT INTO tables (id, name, seats) VALUES
  (1, '1', 2), (2, '2', 2), (3, '3', 4), (4, '4', 4),
  (5, '5', 4), (6, '6', 6), (7, '7', 8), (8, '8', 10);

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
  (12, 'Bebidas', 'Bebida en lata', 2000);
