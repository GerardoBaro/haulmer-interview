import { DIA, inicioDelDia } from "./fechas.ts";

type Linea = [plato: number, cantidad: number];
type Pedido = { mesa?: number; cliente?: string; garzon: number; hace: number; platos: Linea[]; pago?: "card" | "cash" };

const HOY: Pedido[] = [
  { mesa: 3, garzon: 1, hace: 190, platos: [[1, 1], [4, 2], [8, 2], [12, 3]], pago: "card" },
  { mesa: 6, garzon: 2, hace: 170, platos: [[2, 2], [5, 1], [7, 2], [8, 3], [11, 4]], pago: "card" },
  { mesa: 1, garzon: 1, hace: 150, platos: [[6, 1], [10, 1], [12, 2]], pago: "cash" },
  { cliente: "Andrea", garzon: 5, hace: 140, platos: [[7, 1], [8, 2]], pago: "cash" },
  { mesa: 8, garzon: 3, hace: 130, platos: [[1, 3], [14, 2], [9, 2], [8, 4], [11, 6]], pago: "card" },
  { mesa: 4, garzon: 2, hace: 95, platos: [[3, 2], [5, 2], [10, 2]], pago: "cash" },
  { mesa: 11, garzon: 3, hace: 80, platos: [[13, 1], [15, 1], [17, 1], [18, 2]], pago: "card" },
  { mesa: 2, garzon: 1, hace: 42, platos: [[1, 1], [4, 1], [8, 1]] },
  { mesa: 9, garzon: 2, hace: 28, platos: [[16, 1], [6, 1], [10, 2], [11, 2]] },
  { mesa: 5, garzon: 3, hace: 17, platos: [[2, 1], [7, 2], [8, 2]] },
  { cliente: "Rodrigo", garzon: 5, hace: 6, platos: [[4, 1], [8, 1], [1, 1]] },
  { mesa: 7, garzon: 1, hace: 3, platos: [[14, 1], [9, 2], [8, 2], [18, 4]] },
];
const LISTOS_DESDE = 20;
const FONDO = 50_000;

/** Aleatorio con semilla fija, para que la demo sea siempre igual. */
function azar() {
  let s = 7;
  return (n: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * n);
  };
}

/** Borra la actividad y carga seis días de ventas y un servicio en curso. No toca la carta. */
export async function reiniciarDemo(db: D1Database) {
  const ahora = Date.now();
  const hoy = inicioDelDia(ahora);
  const orders: object[] = [];
  const items: object[] = [];
  const pagos: object[] = [];
  const cajas: object[] = [];

  const agregar = (p: Omit<Pedido, "hace">, sesion: number, abierto: number, pagado: number, listo: boolean) => {
    const id = orders.length + 1;
    // Se estima con los platos de fondo (ids 4 a 7 y 14 a 17).
    const fondos = p.platos.reduce((s, [d, c]) => s + ((d >= 4 && d <= 7) || (d >= 14 && d <= 17) ? c : 0), 0);
    const personas = p.mesa ? Math.max(1, fondos) : 1;
    orders.push({ id, mesa: p.mesa ?? null, cliente: p.cliente ?? "", garzon: p.garzon, personas, estado: p.pago ? "paid" : "open", abierto });
    for (const [plato, cantidad] of p.platos) items.push({ id, plato, cantidad, estado: listo ? "ready" : "pending", abierto });
    if (p.pago) pagos.push({ id, sesion, metodo: p.pago, pagado });
  };

  const n = azar();
  for (let d = 6; d >= 1; d--) {
    const inicio = inicioDelDia(ahora - d * DIA);
    const sesion = 7 - d;
    const hora = (h: number) => inicio + h * 3_600_000;
    cajas.push({ id: sesion, abre: hora(12), cierra: hora(23), diferencia: d === 3 ? -2000 : 0 });
    const cantidad = 14 + n(9);
    for (let i = 0; i < cantidad; i++) {
      const abierto = hora(i % 2 ? 13 : 19) + n(150) * 60_000;
      const personas = 1 + n(4);
      const platos: Linea[] = [[4 + n(4), personas], [8 + n(3), personas], [11 + n(2), personas]];
      if (n(2)) platos.push([1 + n(3), 1]);
      const llevar = n(5) === 0;
      agregar(
        { ...(llevar ? { cliente: "Cliente" } : { mesa: 1 + n(12) }), garzon: llevar ? 5 : 1 + n(3), platos, pago: n(4) ? "card" : "cash" },
        sesion,
        abierto,
        abierto + 50 * 60_000,
        true,
      );
    }
  }
  // Si es de madrugada, los pedidos quedan igualmente dentro del día de hoy.
  cajas.push({ id: 7, abre: Math.max(hoy, ahora - 240 * 60_000), cierra: null, diferencia: null });
  for (const p of HOY) {
    const abierto = Math.max(hoy, ahora - p.hace * 60_000);
    agregar(p, 7, abierto, Math.min(ahora, abierto + 45 * 60_000), p.hace > LISTOS_DESDE);
  }

  await db.batch([
    db.prepare("DELETE FROM payments"),
    db.prepare("DELETE FROM cash_movements"),
    db.prepare("DELETE FROM cash_sessions"),
    db.prepare("DELETE FROM order_items"),
    db.prepare("DELETE FROM orders"),
    db
      .prepare(
        `INSERT INTO orders (id, table_id, customer, guests, waiter_id, status, opened_at)
         SELECT value ->> 'id', value ->> 'mesa', value ->> 'cliente', value ->> 'personas', value ->> 'garzon', value ->> 'estado', value ->> 'abierto'
         FROM json_each(?)`,
      )
      .bind(JSON.stringify(orders)),
    db
      .prepare(
        `INSERT INTO order_items (order_id, dish_id, qty, unit_price, status, sent_at)
         SELECT j.value ->> 'id', d.id, j.value ->> 'cantidad', d.price, j.value ->> 'estado', j.value ->> 'abierto'
         FROM json_each(?) j JOIN dishes d ON d.id = j.value ->> 'plato' ORDER BY j.key`,
      )
      .bind(JSON.stringify(items)),
    db
      .prepare(
        `INSERT INTO cash_sessions (id, staff_id, opened_at, opening_amount, closed_at)
         SELECT value ->> 'id', 5, value ->> 'abre', ?, value ->> 'cierra' FROM json_each(?)`,
      )
      .bind(FONDO, JSON.stringify(cajas)),
    db
      .prepare(
        `INSERT INTO payments (order_id, session_id, amount, method, received, paid_at)
         SELECT o.id, j.value ->> 'sesion', o.total, j.value ->> 'metodo',
           CASE WHEN j.value ->> 'metodo' = 'cash' THEN o.total END, j.value ->> 'pagado'
         FROM json_each(?) j JOIN order_summary o ON o.id = j.value ->> 'id' ORDER BY j.value ->> 'pagado'`,
      )
      .bind(JSON.stringify(pagos)),
    db
      .prepare(
        `INSERT INTO cash_movements (session_id, amount, reason, created_at) VALUES (7, -12000, 'Compra de hielo y servilletas', ?)`,
      )
      .bind(Math.max(hoy, ahora - 120 * 60_000)),
    db
      .prepare(
        `UPDATE cash_sessions SET counted_amount = (SELECT expected FROM cash_summary c WHERE c.id = cash_sessions.id)
           + (SELECT value ->> 'diferencia' FROM json_each(?) WHERE value ->> 'id' = cash_sessions.id)
         WHERE closed_at IS NOT NULL`,
      )
      .bind(JSON.stringify(cajas)),
  ]);
}
