import { cn } from "cn";
import { Link } from "react-router";
import { ItemGroup } from "@/components/ui/item";
import { type Pedido, useDatos } from "../api.ts";
import { BotonEnlace, Fallo, FilaEnlace, Monto, Seccion, Titulo, Vacio } from "../componentes.tsx";
import { minutos, pesos, plural } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

const estado = (p: Pedido) => (p.pending ? `${plural(p.pending, "plato")} en cocina` : "Todo listo");

export function Salon() {
  const { catalogo } = useSesion();
  const { data: pedidos, error } = useDatos<Pedido[]>("/pedidos/abiertos");
  const zonas = [...new Set(catalogo.tables.map((t) => t.zone))];
  const llevar = pedidos?.filter((p) => p.table_id === null && !p.address) ?? [];
  const enMesas = pedidos?.filter((p) => p.table_id !== null) ?? [];
  const personas = enMesas.reduce((s, p) => s + p.guests, 0);
  return (
    <>
      <Titulo
        bajada={pedidos && `${enMesas.length} de ${catalogo.tables.length} mesas ocupadas, ${plural(personas, "persona")}`}
        extra={
          <BotonEnlace variant="default" to="/pedido/nuevo">
            Pedido para llevar
          </BotonEnlace>
        }
      >
        Salón
      </Titulo>
      <Fallo>{error}</Fallo>
      {pedidos &&
        zonas.map((z) => (
          <Seccion key={z} titulo={z}>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(210px,1fr))]">
              {catalogo.tables
                .filter((t) => t.zone === z)
                .map((t) => {
                  const p = pedidos.find((x) => x.table_id === t.id);
                  return (
                    <li key={t.id}>
                      <Link
                        to={p ? `/pedido/${p.id}` : `/pedido/nuevo?mesa=${t.id}`}
                        className={cn(
                          "flex h-full min-h-29 justify-between rounded-lg border p-3 hover:border-primary md:p-3.5",
                          p && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
                        )}
                      >
                        <span className="text-3xl leading-none font-bold">{t.name}</span>
                        <span className="flex flex-col items-end justify-end text-right text-[0.8125rem] md:text-[0.9375rem]">
                          {p ? (
                            <>
                              <strong className="text-lg">{pesos(p.total)}</strong>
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
          </Seccion>
        ))}
      <Seccion titulo="Para llevar">
        {pedidos && !llevar.length && <Vacio>No hay pedidos para llevar.</Vacio>}
        <ItemGroup className="gap-2">
          {llevar.map((p) => (
            <FilaEnlace key={p.id} to={`/pedido/${p.id}`}>
              <strong>{p.customer}</strong>
              <span>
                {estado(p)}, {minutos(p.opened_at)} min
              </span>
              <Monto>{pesos(p.total)}</Monto>
            </FilaEnlace>
          ))}
        </ItemGroup>
      </Seccion>
    </>
  );
}
