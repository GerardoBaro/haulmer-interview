import { inicioDelDia } from "./fechas.ts";

type Pedido = { mesa: number; garzon: number; hace: number; platos: [id: number, cantidad: number][]; pago?: "card" | "cash" };

const PEDIDOS: Pedido[] = [
  { mesa: 3, garzon: 1, hace: 190, platos: [[1, 1], [4, 2], [8, 2], [12, 3]], pago: "card" },
  { mesa: 6, garzon: 2, hace: 170, platos: [[2, 2], [5, 1], [7, 2], [8, 3], [11, 4]], pago: "card" },
  { mesa: 1, garzon: 1, hace: 150, platos: [[6, 1], [10, 1], [12, 2]], pago: "cash" },
  { mesa: 8, garzon: 3, hace: 130, platos: [[1, 3], [4, 3], [9, 2], [8, 4], [11, 6]], pago: "card" },
  { mesa: 4, garzon: 2, hace: 95, platos: [[3, 2], [5, 2], [10, 2]], pago: "cash" },
  { mesa: 2, garzon: 1, hace: 22, platos: [[1, 1], [4, 1], [8, 1]] },
  { mesa: 5, garzon: 3, hace: 4, platos: [[2, 1], [7, 2], [8, 2]] },
];

/** Borra la actividad y carga un servicio de ejemplo: cinco mesas pagadas y dos abiertas. */
export async function reiniciarDemo(db: D1Database) {
  const ahora = Date.now();
  const hoy = inicioDelDia(ahora);
  const sentencias = [
    db.prepare("DELETE FROM payments"),
    db.prepare("DELETE FROM order_items"),
    db.prepare("DELETE FROM orders"),
  ];

  PEDIDOS.forEach((p, n) => {
    const id = n + 1;
    // Si es de madrugada, los pedidos quedan igualmente dentro del día de hoy.
    const abierto = Math.max(hoy, ahora - p.hace * 60_000);
    const estado = p.hace > 10 ? "ready" : "pending";
    sentencias.push(
      db
        .prepare("INSERT INTO orders (id, table_id, waiter_id, status, opened_at) VALUES (?, ?, ?, ?, ?)")
        .bind(id, p.mesa, p.garzon, p.pago ? "paid" : "open", abierto),
      ...p.platos.map(([plato, cantidad]) =>
        db
          .prepare(
            `INSERT INTO order_items (order_id, dish_id, qty, unit_price, status, sent_at)
             SELECT ?, id, ?, price, ?, ? FROM dishes WHERE id = ?`,
          )
          .bind(id, cantidad, estado, abierto, plato),
      ),
    );
    if (p.pago) {
      sentencias.push(
        db
          .prepare(
            `INSERT INTO payments (order_id, amount, method, paid_at)
             SELECT ?1, SUM(qty * unit_price), ?2, ?3 FROM order_items WHERE order_id = ?1`,
          )
          .bind(id, p.pago, Math.min(ahora, abierto + 45 * 60_000)),
      );
    }
  });
  await db.batch(sentencias);
}
