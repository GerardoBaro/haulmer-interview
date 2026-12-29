import { DIA, fechaLocal, inicioDelDia } from "./fechas.ts";
import { leerInventario, sugerir } from "./sugerencia.ts";

type Entrega = { direccion: string; telefono: string; estado: "preparing" | "on_way" | "delivered"; lleva?: "own" | "uber" };
type Linea = [plato: number, cantidad: number];
type Pedido = { mesa?: number; cliente?: string; entrega?: Entrega; garzon: number; hace: number; platos: Linea[]; pago?: "card" | "cash" };

const HOY: Pedido[] = [
  { mesa: 3, garzon: 1, hace: 190, platos: [[1, 1], [4, 2], [8, 2], [12, 3]], pago: "card" },
  { mesa: 6, garzon: 2, hace: 170, platos: [[2, 2], [5, 1], [7, 2], [8, 3], [11, 4]], pago: "card" },
  { mesa: 1, garzon: 1, hace: 150, platos: [[6, 1], [10, 1], [12, 2]], pago: "cash" },
  { cliente: "Andrea", garzon: 5, hace: 140, platos: [[7, 1], [8, 2]], pago: "cash" },
  { mesa: 8, garzon: 3, hace: 130, platos: [[1, 3], [14, 2], [9, 2], [8, 4], [11, 6]], pago: "card" },
  { mesa: 4, garzon: 2, hace: 95, platos: [[3, 2], [5, 2], [10, 2]], pago: "cash" },
  { mesa: 11, garzon: 3, hace: 80, platos: [[13, 1], [15, 1], [17, 1], [18, 2]], pago: "card" },
  {
    cliente: "Josefa",
    garzon: 5,
    hace: 70,
    platos: [[5, 1], [8, 1], [2, 1]],
    pago: "card",
    entrega: { direccion: "Av. Irarrázaval 2890, depto. 504", telefono: "+56 9 0000 0101", estado: "on_way", lleva: "uber" },
  },
  {
    cliente: "Tomás",
    garzon: 5,
    hace: 38,
    platos: [[7, 2], [8, 2], [12, 2]],
    entrega: { direccion: "Los Jazmines 145", telefono: "+56 9 0000 0102", estado: "preparing" },
  },
  { mesa: 2, garzon: 1, hace: 42, platos: [[1, 1], [4, 1], [8, 1]] },
  { mesa: 9, garzon: 2, hace: 28, platos: [[16, 1], [6, 1], [10, 2], [11, 2]] },
  { mesa: 5, garzon: 3, hace: 17, platos: [[2, 1], [7, 2], [8, 2]] },
  { cliente: "Rodrigo", garzon: 5, hace: 6, platos: [[4, 1], [8, 1], [1, 1]] },
  {
    cliente: "Ignacia",
    garzon: 5,
    hace: 9,
    platos: [[6, 1], [9, 1], [1, 1]],
    entrega: { direccion: "Dr. Johow 760, casa B", telefono: "+56 9 0000 0103", estado: "preparing" },
  },
  { mesa: 7, garzon: 1, hace: 3, platos: [[14, 1], [9, 2], [8, 2], [18, 4]] },
];
type CompraDemo = {
  id: number;
  proveedor: number;
  hace: number;
  entrega: number;
  estado: "changed" | "confirmed" | "closed";
  nota?: string;
  items: [insumo: number, pedido: number, confirmado?: number, precio?: number][];
};
const COMPRAS: CompraDemo[] = [
  { id: 1, proveedor: 2, hace: 6, entrega: -5, estado: "closed", items: [[6, 6], [7, 4], [8, 1], [9, 1]] },
  { id: 2, proveedor: 1, hace: 5, entrega: -4, estado: "closed", items: [[1, 10], [2, 1], [4, 1]] },
  { id: 3, proveedor: 3, hace: 5, entrega: -4, estado: "closed", items: [[11, 5], [12, 4]] },
  { id: 4, proveedor: 4, hace: 1, entrega: 0, estado: "confirmed", items: [[16, 2], [17, 1], [18, 1]] },
  { id: 5, proveedor: 3, hace: 1, entrega: 1, estado: "changed", nota: "Me queda menos vacuno esta semana.", items: [[11, 6, 4, 9200], [14, 2]] },
];
const PERDIDAS: [insumo: number, cantidad: number, motivo: string, haceDias: number][] = [
  [6, 1000, "Se pudrió", 5],
  [6, 500, "Se pudrió", 3],
  [6, 1000, "Se pudrió", 1],
  [16, 2, "Se rompió o derramó", 2],
];
/** Envases que la demo debe sugerir. Los demás insumos quedan cubiertos. */
const POR_PEDIR: Record<number, number> = { 1: 10, 2: 1, 6: 3, 7: 3, 8: 1, 11: 2 };

/** Último conteo de cada insumo: hace cuántos días y qué diferencia encontró. Lechuga y camarón quedan atrasados. */
const CONTEOS: [insumo: number, haceDias: number, diferencia: number][] = [
  [1, 1, -150], [2, 9, 0], [3, 9, 0], [4, 9, -200], [5, 2, 0], [6, 5, -100], [7, 2, 0], [8, 4, 0], [9, 4, -80],
  [10, 1, 0], [11, 1, -120], [12, 1, 0], [13, 4, 0], [14, 1, 0], [15, 9, 0], [16, 9, -1], [17, 9, 0], [18, 9, 0],
];

const DIAS_HISTORIA = 28;
/** Pedidos por día, de domingo a sábado. El fin de semana vende más. */
const POR_DIA = [21, 11, 12, 13, 15, 21, 24];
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

let cargando: Promise<unknown> | undefined;

/** Carga los datos de ejemplo si la base está vacía. Nunca borra lo que ya existe. */
export async function cargarSiFalta(db: D1Database): Promise<number | null> {
  const leer = async () => {
    const { results } = await db.prepare("SELECT (SELECT loaded_at FROM demo) AS loaded_at, EXISTS (SELECT 1 FROM orders) AS used").all<{ loaded_at: number | null; used: 0 | 1 }>();
    return results[0]!;
  };
  const estado = await leer();
  if (estado.loaded_at || estado.used) return estado.loaded_at;
  // Dos pantallas que abren a la vez comparten la misma carga.
  cargando ??= reiniciarDemo(db).finally(() => (cargando = undefined));
  await cargando;
  return (await leer()).loaded_at;
}

/** Borra la actividad y carga cuatro semanas de ventas y compras, y un servicio en curso. No toca carta, recetas ni proveedores. */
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
    orders.push({
      id, mesa: p.mesa ?? null, cliente: p.cliente ?? "", garzon: p.garzon, personas, estado: p.pago ? "paid" : "open", abierto,
      ...(p.entrega && { ...p.entrega, entrega: p.entrega.estado, estado: p.pago ? "paid" : "open" }),
      sale: p.entrega?.lleva ? abierto + 30 * 60_000 : null,
      llega: p.entrega?.estado === "delivered" ? abierto + 50 * 60_000 : null,
    });
    for (const [plato, cantidad] of p.platos) items.push({ id, plato, cantidad, estado: listo ? "ready" : "pending", abierto });
    if (p.pago) pagos.push({ id, sesion, metodo: p.pago, pagado });
  };

  const n = azar();
  for (let d = DIAS_HISTORIA; d >= 1; d--) {
    const inicio = inicioDelDia(ahora - d * DIA);
    const sesion = DIAS_HISTORIA + 1 - d;
    const hora = (h: number) => inicio + h * 3_600_000;
    cajas.push({ id: sesion, abre: hora(12), cierra: hora(23), diferencia: d === 3 ? -2000 : 0 });
    const cantidad = POR_DIA[new Date(fechaLocal(inicio + DIA / 2)).getUTCDay()]! + n(4);
    for (let i = 0; i < cantidad; i++) {
      const abierto = hora(i % 2 ? 13 : 19) + n(150) * 60_000;
      const personas = 1 + n(4);
      const platos: Linea[] = [[4 + n(4), personas], [8 + n(3), personas], [11 + n(2), personas]];
      if (n(2)) platos.push([1 + n(3), 1]);
      const llevar = n(5) === 0;
      const entrega: Entrega = { direccion: "Dirección de ejemplo", telefono: "+56 9 0000 0100", estado: "delivered", lleva: "own" };
      agregar(
        { ...(llevar ? { cliente: "Cliente", ...(i % 2 && { entrega }) } : { mesa: 1 + n(12) }), garzon: llevar ? 5 : 1 + n(3), platos, pago: n(4) ? "card" : "cash" },
        sesion,
        abierto,
        abierto + 50 * 60_000,
        true,
      );
    }
  }
  // Si es de madrugada, los pedidos quedan igualmente dentro del día de hoy.
  const actual = DIAS_HISTORIA + 1;
  cajas.push({ id: actual, abre: Math.max(hoy, ahora - 240 * 60_000), cierra: null, diferencia: null });
  for (const p of HOY) {
    const abierto = Math.max(hoy, ahora - p.hace * 60_000);
    agregar(p, actual, abierto, Math.min(ahora, abierto + 45 * 60_000), p.hace > LISTOS_DESDE);
  }

  await db.batch([
    db.prepare("DELETE FROM action_log"),
    db.prepare("DELETE FROM actions"),
    db.prepare("DELETE FROM stock_movements"),
    db.prepare("DELETE FROM purchase_items"),
    db.prepare("DELETE FROM purchases"),
    db.prepare("DELETE FROM payments"),
    db.prepare("DELETE FROM cash_movements"),
    db.prepare("DELETE FROM cash_sessions"),
    db.prepare("DELETE FROM order_items"),
    db.prepare("DELETE FROM orders"),
    db
      .prepare(
        `INSERT INTO orders (id, table_id, customer, guests, waiter_id, status, opened_at,
           address, phone, delivery_status, courier, dispatched_at, delivered_at)
         SELECT value ->> 'id', value ->> 'mesa', value ->> 'cliente', value ->> 'personas', value ->> 'garzon', value ->> 'estado', value ->> 'abierto',
           value ->> 'direccion', COALESCE(value ->> 'telefono', ''), value ->> 'entrega', value ->> 'lleva', value ->> 'sale', value ->> 'llega'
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
        `INSERT INTO cash_movements (session_id, amount, reason, created_at) VALUES (?, -12000, 'Compra de hielo y servilletas', ?)`,
      )
      .bind(actual, Math.max(hoy, ahora - 120 * 60_000)),
    db
      .prepare(
        `UPDATE cash_sessions SET counted_amount = (SELECT expected FROM cash_summary c WHERE c.id = cash_sessions.id)
           + (SELECT value ->> 'diferencia' FROM json_each(?) WHERE value ->> 'id' = cash_sessions.id)
         WHERE closed_at IS NOT NULL`,
      )
      .bind(JSON.stringify(cajas)),
  ]);
  await cargarCompras(db, ahora);
}

async function cargarCompras(db: D1Database, ahora: number) {
  const dia = (n: number) => inicioDelDia(ahora + n * DIA) + 11 * 3_600_000;
  const pedidos = COMPRAS.map((c) => {
    const creado = dia(-c.hace);
    const cerrado = c.estado === "closed";
    return {
      ...c,
      token: crypto.randomUUID(),
      creado,
      fecha: fechaLocal(ahora + c.entrega * DIA),
      respondido: creado + 3_600_000,
      recibido: cerrado ? dia(c.entrega) : null,
      factura: cerrado ? 48200 + c.id : null,
      nota: c.nota ?? "",
    };
  });
  const lineas = COMPRAS.flatMap((c) =>
    c.items.map(([insumo, pedido, confirmado = pedido, precio]) => ({
      compra: c.id,
      insumo,
      pedido,
      confirmado,
      precio: precio ?? null,
      cerrado: c.estado === "closed" ? 1 : 0,
    })),
  );
  await db.batch([
    db
      .prepare(
        `INSERT INTO purchases (id, supplier_id, token, status, delivery_date, confirmed_date, supplier_note, replied_by,
           created_at, replied_at, received_at, invoice_number, invoiced_at, resolution, closed_at)
         SELECT value ->> 'id', value ->> 'proveedor', value ->> 'token', value ->> 'estado', value ->> 'fecha', value ->> 'fecha',
           value ->> 'nota', 'supplier', value ->> 'creado', value ->> 'respondido', value ->> 'recibido', value ->> 'factura',
           value ->> 'recibido', CASE WHEN value ->> 'factura' IS NOT NULL THEN 'accepted' END, value ->> 'recibido'
         FROM json_each(?)`,
      )
      .bind(JSON.stringify(pedidos)),
    db
      .prepare(
        `INSERT INTO purchase_items (purchase_id, supply_id, qty, price, confirmed_qty, confirmed_price,
           received_qty, rejected_qty, invoiced_qty, invoiced_price)
         SELECT j.value ->> 'compra', s.id, j.value ->> 'pedido', s.initial_price, j.value ->> 'confirmado',
           COALESCE(j.value ->> 'precio', s.initial_price),
           CASE WHEN j.value ->> 'cerrado' THEN j.value ->> 'confirmado' END, CASE WHEN j.value ->> 'cerrado' THEN 0 END,
           CASE WHEN j.value ->> 'cerrado' THEN j.value ->> 'confirmado' END, CASE WHEN j.value ->> 'cerrado' THEN s.initial_price END
         FROM json_each(?) j JOIN supplies s ON s.id = j.value ->> 'insumo' ORDER BY j.key`,
      )
      .bind(JSON.stringify(lineas)),
    db.prepare(
      `INSERT INTO stock_movements (supply_id, kind, qty, reason, purchase_item_id, created_at)
       SELECT s.id, 'purchase', i.received_qty * s.pack_size, 'Pedido ' || p.id, i.id, p.received_at
       FROM purchase_items i JOIN purchases p ON p.id = i.purchase_id JOIN supplies s ON s.id = i.supply_id WHERE p.status = 'closed'`,
    ),
    db.prepare(
      `INSERT INTO stock_movements (supply_id, kind, qty, order_item_id, created_at)
       SELECT r.supply_id, 'use', -r.qty * i.qty, i.id, i.sent_at
       FROM order_items i JOIN recipes r ON r.dish_id = i.dish_id WHERE i.status = 'ready'`,
    ),
    db
      .prepare(
        `INSERT INTO stock_movements (supply_id, kind, qty, reason, cost, created_at)
         SELECT s.id, 'loss', -(j.value ->> 1), j.value ->> 2,
           CAST(ROUND(1.0 * (j.value ->> 1) * s.initial_price / s.pack_size) AS INTEGER), ? - (j.value ->> 3) * 86400000
         FROM json_each(?) j JOIN supplies s ON s.id = j.value ->> 0`,
      )
      .bind(ahora, JSON.stringify(PERDIDAS)),
    db
      .prepare(
        `INSERT INTO stock_movements (supply_id, kind, qty, reason, created_at)
         SELECT value ->> 'id', 'count', value ->> 'qty', 'Conteo', value ->> 'fecha' FROM json_each(?)`,
      )
      .bind(JSON.stringify(CONTEOS.map(([id, hace, qty]) => ({ id, qty, fecha: dia(-hace) })))),
  ]);

  // El conteo inicial se elige para que la sugerencia de hoy sea la de POR_PEDIR, sin importar la fecha de la demo.
  const { insumos, historial } = await leerInventario(db);
  const { results: proveedores } = await db.prepare("SELECT id, delivery_days FROM suppliers").all<{ id: number; delivery_days: number }>();
  const conteos = insumos.map((i) => {
    const s = sugerir(i, historial, proveedores.find((p) => p.id === i.supplier_id)!.delivery_days);
    const final = s.expected + i.reserve - i.incoming - ((POR_PEDIR[i.id] ?? 0) - 0.5) * i.pack_size;
    return { id: i.id, qty: Math.round(Math.max(0, final) - i.stock) };
  });
  await db.batch([
    db.prepare(
      `INSERT INTO stock_movements (supply_id, kind, qty, reason, created_at)
       SELECT value ->> 'id', 'count', value ->> 'qty', 'Conteo inicial', ? FROM json_each(?)`,
    )
    .bind(dia(-DIAS_HISTORIA) - DIA / 4, JSON.stringify(conteos)),
    // Al final: si algo falla antes, la próxima visita lo intenta de nuevo.
    db.prepare("INSERT INTO demo (id, loaded_at) VALUES (1, ?) ON CONFLICT DO UPDATE SET loaded_at = excluded.loaded_at").bind(ahora),
  ]);
}
