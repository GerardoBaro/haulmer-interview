import { enviar, type ItemCocina, useAccion, useDatos } from "../api.ts";
import { Fallo, Titulo } from "../componentes.tsx";
import { lugar, minutos } from "../formato.ts";

const DEMORA = 15;

export function Cocina() {
  const { data: items, error, recargar } = useDatos<ItemCocina[]>("/cocina");
  const { ocupado, fallo, ejecutar } = useAccion();

  // Una comanda agrupa lo que un pedido envió al mismo tiempo.
  const comandas = Object.values(Object.groupBy(items ?? [], (i) => `${i.order_id}-${i.sent_at}`)) as ItemCocina[][];
  const totales = Object.entries(Object.groupBy(items ?? [], (i) => i.name))
    .map(([nombre, is]) => ({ nombre, n: is!.reduce((s, i) => s + i.qty, 0) }))
    .sort((a, b) => b.n - a.n);
  const listo = (is: ItemCocina[]) => ejecutar(async () => (await enviar("/cocina/listo", { ids: is.map((i) => i.id) }), await recargar()));

  return (
    <>
      <Titulo>Cocina</Titulo>
      <Fallo>{error || fallo}</Fallo>
      {items && !items.length && <p className="vacio">No hay platos pendientes.</p>}
      {totales.length > 0 && (
        <ul className="por-preparar" aria-label="Total por preparar">
          {totales.map((t) => (
            <li key={t.nombre}>
              <b>{t.n}</b> {t.nombre}
            </li>
          ))}
        </ul>
      )}
      <div className="comandas">
        {comandas.map((c) => {
          const primero = c[0]!;
          const min = minutos(primero.sent_at);
          return (
            <article key={`${primero.order_id}-${primero.sent_at}`} className="papel comanda">
              <header>
                <h2>{lugar(primero)}</h2>
                <span>
                  {primero.waiter}, <span className={min >= DEMORA ? "atrasada" : undefined}>{min} min</span>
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
                    <button type="button" disabled={ocupado} onClick={() => listo([i])} aria-label={`${i.name} listo`}>
                      Listo
                    </button>
                  </li>
                ))}
              </ul>
              {c.length > 1 && (
                <button type="button" className="principal" disabled={ocupado} onClick={() => listo(c)}>
                  Todo listo
                </button>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
