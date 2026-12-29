import { useState } from "react";
import { type Reporte, useDatos } from "../api.ts";
import { Barras, Detalle, Fallo, Monto, Opciones, Seccion, Titulo, Vacio } from "../componentes.tsx";
import { pesos, plural } from "../formato.ts";

export const Periodo = ({ dias, setDias }: { dias: number; setDias: (n: number) => void }) => (
  <Opciones etiqueta="Período" valor={dias === 1 ? "1" : "7"} opciones={[["1", "Hoy"], ["7", "7 días"]] as const} cambiar={(v) => setDias(Number(v))} />
);

type Fila = { name: string; sales: number; detalle?: string };

function Ranking({ titulo, filas }: { titulo: string; filas: Fila[] }) {
  const maximo = Math.max(1, ...filas.map((f) => f.sales));
  return (
    <Seccion titulo={titulo}>
      <ul>
        {filas.map((f) => (
          <li key={f.name} className="relative flex justify-between gap-4 border-b py-2.5">
            <span>
              {f.name} {f.detalle && <small className="text-[0.8125rem] text-muted-foreground">{f.detalle}</small>}
            </span>
            <Monto>{pesos(f.sales)}</Monto>
            <span className="absolute -bottom-px left-0 h-[3px] bg-primary" style={{ width: `${(f.sales / maximo) * 100}%` }} />
          </li>
        ))}
      </ul>
    </Seccion>
  );
}

export function Reportes() {
  const [dias, setDias] = useState(1);
  const { data: r, error } = useDatos<Reporte>(`/reporte?dias=${dias}`);
  const parte = (n: number) => `${Math.round((n / (r?.sales || 1)) * 100)}% de la venta`;
  const datos = r && [
    ["Tarjeta", pesos(r.card), parte(r.card)],
    ["Efectivo", pesos(r.sales - r.card), parte(r.sales - r.card)],
    ["Para llevar", pesos(r.takeaway), parte(r.takeaway)],
    ["Delivery", pesos(r.delivery), parte(r.delivery)],
    ["Anulados", plural(r.cancelled, "plato"), ""],
  ];
  return (
    <>
      <Titulo extra={<Periodo dias={dias} setDias={setDias} />}>Reportes</Titulo>
      <Fallo>{error}</Fallo>
      {r && !r.orders && <Vacio>Todavía no hay ventas en este período.</Vacio>}
      {r && r.orders > 0 && (
        <>
          <p className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <strong className="text-5xl font-bold tracking-tight">{pesos(r.sales)}</strong>
            <span>
              en {plural(r.orders, "venta")}, {pesos(Math.round(r.sales / r.orders))} en promedio
            </span>
          </p>
          <dl className="flex flex-wrap gap-x-12 gap-y-4">
            {datos!.map(([nombre, valor, detalle]) => (
              <div key={nombre}>
                <dt className="text-sm text-muted-foreground">{nombre}</dt>
                <dd className="text-xl font-bold">
                  {valor}
                  {detalle && <Detalle>{detalle}</Detalle>}
                </dd>
              </div>
            ))}
          </dl>
          <Seccion titulo={dias === 1 ? "Ventas por hora" : "Ventas por día"}>
            <Barras barras={r.timeline.map((t) => ({ etiqueta: t.label, valor: t.sales, texto: t.sales > 0 ? `$${Math.round(t.sales / 1000)} mil` : "" }))} />
          </Seccion>
          <div className="grid gap-x-10 lg:grid-cols-2">
            <Ranking titulo="Platos que más venden" filas={r.dishes.map((d) => ({ ...d, detalle: plural(d.qty, "unidad", "unidades") }))} />
            <div>
              <Ranking titulo="Por categoría" filas={r.categories} />
              <Ranking titulo="Por quién atendió" filas={r.waiters.map((w) => ({ ...w, detalle: plural(w.orders, "venta") }))} />
            </div>
          </div>
        </>
      )}
    </>
  );
}
