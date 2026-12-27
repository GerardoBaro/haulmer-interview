import { type Resumen, useDatos } from "../api.ts";
import { pesos } from "../formato.ts";

export function Dueno() {
  const { data: r, error } = useDatos<Resumen>("/resumen");
  const maximo = Math.max(1, ...(r?.dishes.map((d) => d.qty) ?? []));
  return (
    <>
      <div className="titulo">
        <h1>Ventas de hoy</h1>
      </div>
      {error && <p role="alert">{error}</p>}
      {r && !r.orders && <p className="vacio">Todavía no hay mesas pagadas hoy.</p>}
      {r && r.orders > 0 && (
        <>
          <p className="resumen">
            <strong>{pesos(r.sales)}</strong>
            <span>
              {`en ${r.orders} ${r.orders === 1 ? "mesa" : "mesas"}, ${pesos(Math.round(r.sales / r.orders))} por mesa. Con tarjeta, ${pesos(r.card)}.`}
            </span>
          </p>
          <div className="dos-columnas">
            <section>
              <h2>Platos vendidos</h2>
              <ul className="ranking">
                {r.dishes.map((d) => (
                  <li key={d.name}>
                    <span>{d.name}</span>
                    <span className="monto">{d.qty}</span>
                    <i style={{ width: `${(d.qty / maximo) * 100}%` }} />
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>Por garzón</h2>
              <ul className="ranking">
                {r.waiters.map((w) => (
                  <li key={w.name}>
                    <span>
                      {w.name} <small>{`${w.orders} ${w.orders === 1 ? "mesa" : "mesas"}`}</small>
                    </span>
                    <span className="monto">{pesos(w.sales)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  );
}
