import { MapPinIcon, PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { type Entrega, enviar, useDatos } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { BotonEnlace, Detalle, Fallo, Titulo, Vacio } from "../componentes.tsx";
import { aHora, minutos, pesos, plural } from "../formato.ts";

const REPARTO = { own: "Repartidor propio", uber: "Uber Direct" } as const;

export function Delivery() {
  const { data, error } = useDatos<Entrega[]>("/delivery");
  const { ocupado, ejecutar } = useAccion();
  const enEstado = (s: Entrega["delivery_status"]) => data?.filter((p) => p.delivery_status === s) ?? [];
  const preparando = enEstado("preparing");
  const entregados = enEstado("delivered");
  const despachar = (p: Entrega, courier: "own" | "uber") =>
    ejecutar(() => enviar(`/delivery/${p.id}/despachar`, { courier }), `Pedido de ${p.customer} en camino`);
  return (
    <>
      <Titulo
        bajada="Pedidos que se llevan a la casa del cliente. Uber Direct es simulado."
        extra={
          <BotonEnlace variant="default" to="/pedido/nuevo?tipo=delivery">
            Nuevo delivery
          </BotonEnlace>
        }
      >
        Delivery
      </Titulo>
      <Fallo>{error}</Fallo>
      {data && (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <Columna titulo="En cocina" pedidos={preparando.filter((p) => p.pending)}>
            {(p) => <Detalle>Faltan {plural(p.pending, "plato")}</Detalle>}
          </Columna>
          <Columna titulo="Por despachar" pedidos={preparando.filter((p) => !p.pending)}>
            {(p) => (
              <>
                <Button size="sm" disabled={ocupado} onClick={() => despachar(p, "uber")}>
                  Pedir Uber Direct
                </Button>
                <Button size="sm" variant="outline" disabled={ocupado} onClick={() => despachar(p, "own")}>
                  Reparto propio
                </Button>
              </>
            )}
          </Columna>
          <Columna titulo="En camino" pedidos={enEstado("on_way")}>
            {(p) => (
              <>
                <Button size="sm" disabled={ocupado} onClick={() => ejecutar(() => enviar(`/delivery/${p.id}/entregar`), `Entregado a ${p.customer}`)}>
                  Marcar entregado
                </Button>
                <Detalle>
                  {p.courier && REPARTO[p.courier]}, hace {minutos(p.dispatched_at ?? 0)} min
                </Detalle>
              </>
            )}
          </Columna>
        </div>
      )}
      {entregados.length > 0 && (
        <div className="mt-8">
          <Columna titulo="Entregados hoy" pedidos={entregados}>
            {(p) => (
              <Detalle>
                {p.courier && REPARTO[p.courier]}, a las {aHora(p.delivered_at ?? 0)}
              </Detalle>
            )}
          </Columna>
        </div>
      )}
    </>
  );
}

function Columna({ titulo, pedidos, children }: { titulo: string; pedidos: Entrega[]; children: (p: Entrega) => ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2>
        {titulo} <span className="text-muted-foreground">{pedidos.length}</span>
      </h2>
      {!pedidos.length && <Vacio>Ninguno</Vacio>}
      {pedidos.map((p) => (
        <Card key={p.id}>
          <CardHeader>
            <CardTitle>{p.customer}</CardTitle>
            <CardDescription>
              Pedido {p.id}, hace {minutos(p.opened_at)} min
            </CardDescription>
            <CardAction>
              {p.status === "paid" ? <Badge variant="secondary">Pagado</Badge> : <Badge variant="warning">Por cobrar</Badge>}
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-1.5">
            <span className="flex gap-2">
              <MapPinIcon className="mt-1 size-4 shrink-0" aria-hidden="true" />
              {p.address}
            </span>
            <span className="flex gap-2">
              <PhoneIcon className="mt-1 size-4 shrink-0" aria-hidden="true" />
              {p.phone}
            </span>
            <span className="text-muted-foreground">{p.detail}</span>
            <strong>{pesos(p.total)}</strong>
          </CardContent>
          <CardFooter className="flex-wrap gap-2">
            {children(p)}
            {p.status === "open" && !p.pending && (
              <BotonEnlace size="sm" to={`/caja?pedido=${p.id}`}>
                Cobrar
              </BotonEnlace>
            )}
          </CardFooter>
        </Card>
      ))}
    </section>
  );
}
