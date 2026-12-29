import { useState } from "react";
import { type Reporte, useDatos } from "../api.ts";
import { Fallo, Titulo } from "../componentes.tsx";
import { pesos, plural } from "../formato.ts";

export function Periodo({ dias, setDias }: { dias: number; setDias: (n: number) => void }) {
  return (
    <div className="opciones" role="group" aria-label="Período">
      {([[1, "Hoy"], [7, "7 días"]] as const).map(([n, nombre]) => (
        <button key={n} type="button" aria-pressed={dias === n} onClick={() => setDias(n)}>
          {nombre}
        </button>
      ))}
    </div>
  );
}

type Fila = { name: string; sales: number; detalle?: string };

function Ranking({ titulo, filas }: { titulo: string; filas: Fila[] }) {
  const maximo = Math.max(1, ...filas.map((f) => f.sales));
  return (
    <section className="bloque">
      <h2>{titulo}</h2>
      <ul className="ranking">
        {filas.map((f) => (
          <li key={f.name}>
            <span>
              {f.name} {f.detalle && <small>{f.detalle}</small>}
            </span>
            <span className="monto">{pesos(f.sales)}</span>
            <i style={{ width: `${(f.sales / maximo) * 100}%` }} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Reportes() {
  const [dias, setDias] = useState(1);
  const { data: r, error } = useDatos<Reporte>(`/reporte?dias=${dias}`);
  const maximo = Math.max(1, ...(r?.timeline.map((t) => t.sales) ?? []));
  const parte = (n: number) => `${Math.round((n / (r?.sales || 1)) * 100)}% de la venta`;
  return (
    <>
      <Titulo extra={<Periodo dias={dias} setDias={setDias} />}>Reportes</Titulo>
      <Fallo>{error}</Fallo>
      {r && !r.orders && <p className="vacio">Todavía no hay ventas en este período.</p>}
      {r && r.orders > 0 && (
        <>
          <p className="resumen">
            <strong>{pesos(r.sales)}</strong>
            <span>
              en {plural(r.orders, "venta")}, {pesos(Math.round(r.sales / r.orders))} en promedio
            </span>
          </p>
          <dl className="datos">
            <div>
              <dt>Tarjeta</dt>
              <dd>{pesos(r.card)}</dd>
              <small>{parte(r.card)}</small>
            </div>
            <div>
              <dt>Efectivo</dt>
              <dd>{pesos(r.sales - r.card)}</dd>
              <small>{parte(r.sales - r.card)}</small>
            </div>
            <div>
              <dt>Para llevar</dt>
              <dd>{pesos(r.takeaway)}</dd>
              <small>{parte(r.takeaway)}</small>
            </div>
            <div>
              <dt>Anulados</dt>
              <dd>{plural(r.cancelled, "plato")}</dd>
            </div>
          </dl>
          <section className="bloque">
            <h2>{dias === 1 ? "Ventas por hora" : "Ventas por día"}</h2>
            <ol className="grafico">
              {r.timeline.map((t) => (
                <li key={t.label}>
                  <span className="valor">{t.sales > 0 && `$${Math.round(t.sales / 1000)} mil`}</span>
                  <i style={{ height: `${(t.sales / maximo) * 140}px` }} />
                  <span>{t.label}</span>
                </li>
              ))}
            </ol>
          </section>
          <div className="mitades">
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
