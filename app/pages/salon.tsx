import { Link } from "react-router";
import { type Pedido, useDatos } from "../api.ts";
import { Fallo, Titulo } from "../componentes.tsx";
import { minutos, pesos, plural } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

const estado = (p: Pedido) => (p.pending ? `${plural(p.pending, "plato")} en cocina` : "Todo listo");

export function Salon() {
  const { catalogo } = useSesion();
  const { data: pedidos, error } = useDatos<Pedido[]>("/pedidos/abiertos");
  const zonas = [...new Set(catalogo.tables.map((t) => t.zone))];
  const llevar = pedidos?.filter((p) => p.table_id === null) ?? [];
  const enMesas = pedidos?.filter((p) => p.table_id !== null) ?? [];
  const personas = enMesas.reduce((s, p) => s + p.guests, 0);
  return (
    <>
      <Titulo
        extra={
          <Link className="boton principal" to="/pedido/nuevo">
            Pedido para llevar
          </Link>
        }
      >
        Salón
      </Titulo>
      <Fallo>{error}</Fallo>
      {pedidos && (
        <p className="bajada">
          {enMesas.length} de {catalogo.tables.length} mesas ocupadas, {plural(personas, "persona")}
        </p>
      )}
      {pedidos &&
        zonas.map((z) => (
          <section key={z} className="bloque">
            <h2>{z}</h2>
            <ul className="mesas">
              {catalogo.tables
                .filter((t) => t.zone === z)
                .map((t) => {
                  const p = pedidos.find((x) => x.table_id === t.id);
                  return (
                    <li key={t.id}>
                      <Link to={p ? `/pedido/${p.id}` : `/pedido/nuevo?mesa=${t.id}`} className={p ? "mesa ocupada" : "mesa"}>
                        <span className="numero">{t.name}</span>
                        <span className="detalle">
                          {p ? (
                            <>
                              <strong>{pesos(p.total)}</strong>
                              <span>
                                {p.waiter}, {minutos(p.opened_at)} min
                              </span>
                              <span>{estado(p)}</span>
                            </>
                          ) : (
                            <>
                              <span>Libre</span>
                              <span>{t.seats} puestos</span>
                            </>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      <section className="bloque">
        <h2>Para llevar</h2>
        {pedidos && !llevar.length && <p className="vacio">No hay pedidos para llevar.</p>}
        <ul className="filas">
          {llevar.map((p) => (
            <li key={p.id}>
              <Link to={`/pedido/${p.id}`}>
                <strong>{p.customer}</strong>
                <span>
                  {estado(p)}, {minutos(p.opened_at)} min
                </span>
                <span className="monto">{pesos(p.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
