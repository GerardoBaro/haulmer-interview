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

INSERT INTO dishes (id, category_es, category_zh, name_es, name_zh, price) VALUES
  (1, 'Entradas', '前菜', 'Arrollado primavera', '春卷', 4900),
  (2, 'Entradas', '前菜', 'Wantán frito', '炸云吞', 3900),
  (3, 'Entradas', '前菜', 'Sopa wantán', '云吞汤', 4500),
  (4, 'Platos', '主菜', 'Carne mongoliana', '蒙古牛肉', 9800),
  (5, 'Platos', '主菜', 'Pollo con almendras', '杏仁鸡丁', 8900),
  (6, 'Platos', '主菜', 'Chapsui de pollo', '鸡肉杂碎', 8500),
  (7, 'Platos', '主菜', 'Cerdo agridulce', '咕咾肉', 8900),
  (8, 'Arroz y fideos', '饭面', 'Arroz chaufán', '炒饭', 4800),
  (9, 'Arroz y fideos', '饭面', 'Fideos salteados con camarón', '虾仁炒面', 9200),
  (10, 'Arroz y fideos', '饭面', 'Arroz blanco', '白饭', 2500),
  (11, 'Bebidas', '饮料', 'Té jazmín', '茉莉花茶', 2200),
  (12, 'Bebidas', '饮料', 'Bebida en lata', '罐装汽水', 2000);
