import { useState } from "react";
import { enviar, type ItemCocina, useDatos } from "../api.ts";
import { minutos } from "../formato.ts";

export function Cocina() {
  const { data: items, error, recargar } = useDatos<ItemCocina[]>("/cocina");
  const [fallo, setFallo] = useState("");

  // Una comanda agrupa lo que una mesa envió al mismo tiempo.
  const comandas = Object.values(Object.groupBy(items ?? [], (i) => `${i.order_id}-${i.sent_at}`)) as ItemCocina[][];

  const listo = async (id: number) => {
    try {
      await enviar(`/cocina/${id}/listo`);
      setFallo("");
      await recargar();
    } catch (e) {
      setFallo((e as Error).message);
    }
  };

  return (
    <>
      <div className="titulo">
        <h1>Cocina</h1>
      </div>
      {(error || fallo) && <p role="alert">{error || fallo}</p>}
      {items && !items.length && <p className="vacio">No hay platos pendientes.</p>}
      <div className="comandas">
        {comandas.map((c) => {
          const primero = c[0]!;
          return (
            <article key={`${primero.order_id}-${primero.sent_at}`} className="papel comanda">
              <header>
                <h2>{`Mesa ${primero.table_name}`}</h2>
                <span>
                  {primero.waiter}, {minutos(primero.sent_at)} min
                </span>
              </header>
              <ul>
                {c.map((i) => (
                  <li key={i.id}>
                    <span className="cantidad">{i.qty}</span>
                    <span>
                      <b>{i.name}</b>
                      {i.note && <mark>{i.note}</mark>}
                    </span>
                    <button type="button" onClick={() => listo(i.id)} aria-label={`${i.name} listo`}>
                      Listo
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </>
  );
}
