import { cn } from "cn";
import { TriangleAlertIcon } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Item as Fila } from "@/components/ui/item";
import { enviar, type EstadoCaja, type Pedido, type PedidoCompleto, useDatos } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { Campo, Comprobante, Cuenta, Dialogo, DosColumnas, Fallo, Monto, Opciones, Papel, Titulo, Total, Vacio } from "../componentes.tsx";
import { leerMonto, lugar, metodo, pesos } from "../formato.ts";

export function Caja() {
  const [params, setParams] = useSearchParams();
  const { data: abiertos, error } = useDatos<Pedido[]>("/pedidos/abiertos");
  const { data: caja } = useDatos<EstadoCaja>("/caja");
  const [pagado, setPagado] = useState<number>();
  const pedido = abiertos?.find((p) => p.id === Number(params.get("pedido"))) ?? abiertos?.[0];
  return (
    <>
      <Titulo>Cobrar</Titulo>
      <Fallo>{error}</Fallo>
      {caja && !caja.actual && (
        <Alert variant="warning" className="mb-4">
          <TriangleAlertIcon />
          <AlertTitle>La caja está cerrada</AlertTitle>
          <AlertDescription>
            <Link to="/turno">Ábrela</Link> para poder cobrar.
          </AlertDescription>
        </Alert>
      )}
      {abiertos && !pedido && <Vacio>No hay pedidos por cobrar.</Vacio>}
      {pedido && (
        <DosColumnas>
          <ul className="flex flex-col gap-2">
            {abiertos!.map((p) => (
              <li key={p.id}>
                <Fila
                  variant="outline"
                  className={cn("grid min-h-15 grid-cols-[1.2fr_1fr_auto] gap-4 px-4 text-left", p.id === pedido.id && "border-primary ring-1 ring-primary")}
                  render={<button type="button" aria-pressed={p.id === pedido.id} onClick={() => setParams({ pedido: String(p.id) }, { replace: true })} />}
                >
                  <strong>{lugar(p)}</strong>
                  <span>{p.pending ? "En cocina" : "Por cobrar"}</span>
                  <Monto>{pesos(p.total)}</Monto>
                </Fila>
              </li>
            ))}
          </ul>
          <Cobro
            key={pedido.id}
            id={pedido.id}
            cerrada={!caja?.actual}
            alCobrar={() => {
              setPagado(pedido.id);
              setParams({}, { replace: true });
            }}
          />
        </DosColumnas>
      )}
      {pagado && <Pagado id={pagado} cerrar={() => setPagado(undefined)} />}
    </>
  );
}

export function Pagado({ id, cerrar }: { id: number; cerrar: () => void }) {
  const { data, error } = useDatos<PedidoCompleto>(`/pedidos/${id}`);
  return (
    <Dialogo titulo="Comprobante" cerrar={cerrar}>
      <Fallo>{error}</Fallo>
      {data && <Comprobante pedido={data} />}
      <Button variant="outline" disabled={!data?.payment} onClick={() => print()}>
        Imprimir
      </Button>
    </Dialogo>
  );
}

function Cobro({ id, cerrada, alCobrar }: { id: number; cerrada: boolean; alCobrar: () => void }) {
  const { data: p, error } = useDatos<PedidoCompleto>(`/pedidos/${id}`);
  const { ocupado, ejecutar } = useAccion();
  const [method, setMethod] = useState<"card" | "cash">("card");
  const [recibido, setRecibido] = useState("");
  if (!p) return <Fallo>{error}</Fallo>;

  const monto = leerMonto(recibido);
  const vuelto = monto === null ? null : monto - p.total;
  const billetes = [...new Set([p.total, ...[5000, 10000, 20000].map((b) => Math.ceil(p.total / b) * b)])];
  const listo = !cerrada && !p.pending && !ocupado && (method === "card" || (vuelto !== null && vuelto >= 0));
  const cobrar = async () => {
    const r = await ejecutar(() => enviar(`/pedidos/${id}/cobro`, { method, received: monto }), `Cobrado: ${lugar(p)}, ${pesos(p.total)}`);
    if (r) alCobrar();
  };

  return (
    <Papel>
      <h2>{lugar(p)}</h2>
      <Cuenta items={p.items.filter((i) => i.status !== "cancelled")} total={p.total} />
      {p.pending > 0 && <p className="text-muted-foreground">Se puede cobrar cuando cocina termine.</p>}
      <Opciones etiqueta="Medio de pago" valor={method} opciones={Object.entries(metodo) as ["card" | "cash", string][]} cambiar={setMethod} />
      {method === "cash" && (
        <>
          <Campo etiqueta="Efectivo recibido" inputMode="numeric" value={recibido} onChange={(e) => setRecibido(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {billetes.map((b) => (
              <Button key={b} variant="outline" size="sm" onClick={() => setRecibido(String(b))}>
                {pesos(b)}
              </Button>
            ))}
          </div>
          {vuelto !== null && <Total etiqueta={vuelto < 0 ? "Falta" : "Vuelto"}>{pesos(Math.abs(vuelto))}</Total>}
        </>
      )}
      <Button disabled={!listo} onClick={cobrar}>
        Cobrar {pesos(p.total)}
      </Button>
      <Fallo>{error}</Fallo>
    </Papel>
  );
}
