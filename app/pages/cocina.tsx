import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { enviar, type Hecho, type ItemCocina, useDatos } from "../api.ts";
import { avisar, useAccion } from "../avisos.ts";
import { Fallo, Papel, Titulo, Vacio } from "../componentes.tsx";
import { lugar, minutos } from "../formato.ts";

const DEMORA = 15;

export function Cocina() {
  const { data: items, error } = useDatos<ItemCocina[]>("/cocina");
  const { ocupado, ejecutar } = useAccion();

  // Una comanda agrupa lo que un pedido envió al mismo tiempo.
  const comandas = Object.values(Object.groupBy(items ?? [], (i) => `${i.order_id}-${i.sent_at}`)) as ItemCocina[][];
  const totales = Object.entries(Object.groupBy(items ?? [], (i) => i.name))
    .map(([nombre, is]) => ({ nombre, n: is!.reduce((s, i) => s + i.qty, 0) }))
    .sort((a, b) => b.n - a.n);
  const listo = async (is: ItemCocina[]) => {
    const nombre = is.length === 1 ? is[0]!.name : lugar(is[0]!);
    const r = await ejecutar(() => enviar<Hecho & { low: string[] }>("/cocina/listo", { ids: is.map((i) => i.id) }), `Listo: ${nombre}`);
    if (r?.low.length) avisar("Inventario bajo la reserva", { tipo: "warning", detalle: r.low.join(", ") });
  };

  return (
    <>
      <Titulo>Cocina</Titulo>
      <Fallo>{error}</Fallo>
      {items && !items.length && <Vacio>No hay platos pendientes.</Vacio>}
      {totales.length > 0 && (
        <ul className="mb-5 flex flex-wrap gap-x-6 gap-y-1.5 border-b pb-4" aria-label="Total por preparar">
          {totales.map((t) => (
            <li key={t.nombre}>
              <b>{t.n}</b> {t.nombre}
            </li>
          ))}
        </ul>
      )}
      <div className="grid items-start gap-5 md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {comandas.map((c) => {
          const primero = c[0]!;
          const min = minutos(primero.sent_at);
          return (
            <Papel key={`${primero.order_id}-${primero.sent_at}`}>
              <header className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-dashed pb-3">
                <h2 className="text-xl">{lugar(primero)}</h2>
                <span>
                  {primero.waiter}, <span className={cn(min >= DEMORA && "font-bold text-destructive")}>{min} min</span>
                </span>
              </header>
              <ul className="flex flex-col gap-3">
                {c.map((i) => (
                  <li key={i.id} className="grid grid-cols-[1.75rem_1fr_auto] items-center gap-2">
                    <span className="text-xl font-bold">{i.qty}</span>
                    <span className="flex flex-col items-start gap-1">
                      <b className="text-xl leading-tight">{i.name}</b>
                      {i.note && <mark className="bg-highlight px-1.5 font-semibold text-foreground">{i.note}</mark>}
                    </span>
                    <Button variant="outline" disabled={ocupado} onClick={() => listo([i])} aria-label={`${i.name} listo`}>
                      Listo
                    </Button>
                  </li>
                ))}
              </ul>
              {c.length > 1 && (
                <Button disabled={ocupado} onClick={() => listo(c)}>
                  Todo listo
                </Button>
              )}
            </Papel>
          );
        })}
      </div>
    </>
  );
}
