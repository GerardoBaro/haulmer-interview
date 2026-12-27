import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { enviar, type EstadoCaja, type Pedido, type PedidoCompleto, useAccion, useDatos } from "../api.ts";
import { Comprobante, Cuenta, Dialogo, Fallo, Titulo } from "../componentes.tsx";
import { leerMonto, lugar, pesos } from "../formato.ts";

export function Caja() {
  const [params, setParams] = useSearchParams();
  const { data: abiertos, error, recargar } = useDatos<Pedido[]>("/pedidos/abiertos");
  const { data: caja } = useDatos<EstadoCaja>("/caja");
  const [pagado, setPagado] = useState<number>();
  const pedido = abiertos?.find((p) => p.id === Number(params.get("pedido"))) ?? abiertos?.[0];
  return (
    <>
      <Titulo>Cobrar</Titulo>
      <Fallo>{error}</Fallo>
      {caja && !caja.actual && (
        <p className="aviso">
          La caja está cerrada. <Link to="/turno">Ábrela</Link> para poder cobrar.
        </p>
      )}
      {abiertos && !pedido && <p className="vacio">No hay pedidos por cobrar.</p>}
      {pedido && (
        <div className="dos-columnas">
          <ul className="filas">
            {abiertos!.map((p) => (
              <li key={p.id}>
                <button type="button" aria-pressed={p.id === pedido.id} onClick={() => setParams({ pedido: String(p.id) }, { replace: true })}>
                  <strong>{lugar(p)}</strong>
                  <span>{p.pending ? "En cocina" : "Por cobrar"}</span>
                  <span className="monto">{pesos(p.total)}</span>
                </button>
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
              recargar();
            }}
          />
        </div>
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
      <button type="button" onClick={() => print()}>
        Imprimir
      </button>
    </Dialogo>
  );
}

function Cobro({ id, cerrada, alCobrar }: { id: number; cerrada: boolean; alCobrar: () => void }) {
  const { data: p, error } = useDatos<PedidoCompleto>(`/pedidos/${id}`);
  const { ocupado, fallo, ejecutar } = useAccion();
  const [method, setMethod] = useState<"card" | "cash">("card");
  const [recibido, setRecibido] = useState("");
  if (!p) return <Fallo>{error}</Fallo>;

  const monto = leerMonto(recibido);
  const vuelto = monto === null ? null : monto - p.total;
  const billetes = [...new Set([p.total, ...[5000, 10000, 20000].map((b) => Math.ceil(p.total / b) * b)])];
  const listo = !cerrada && !p.pending && !ocupado && (method === "card" || (vuelto !== null && vuelto >= 0));
  const cobrar = () => ejecutar(async () => (await enviar(`/pedidos/${id}/cobro`, { method, received: monto }), alCobrar()));

  return (
    <aside className="papel">
      <h2>{lugar(p)}</h2>
      <Cuenta items={p.items.filter((i) => i.status !== "cancelled")} total={p.total} />
      {p.pending > 0 && <p className="vacio">Se puede cobrar cuando cocina termine.</p>}
      <div className="opciones" role="group" aria-label="Medio de pago">
        <button type="button" aria-pressed={method === "card"} onClick={() => setMethod("card")}>
          Tarjeta
        </button>
        <button type="button" aria-pressed={method === "cash"} onClick={() => setMethod("cash")}>
          Efectivo
        </button>
      </div>
      {method === "cash" && (
        <>
          <label className="campo">
            Efectivo recibido
            <input inputMode="numeric" value={recibido} onChange={(e) => setRecibido(e.target.value)} />
          </label>
          <div className="opciones">
            {billetes.map((b) => (
              <button key={b} type="button" onClick={() => setRecibido(String(b))}>
                {pesos(b)}
              </button>
            ))}
          </div>
          {vuelto !== null && (
            <p className="total">
              <span>{vuelto < 0 ? "Falta" : "Vuelto"}</span>
              <strong>{pesos(Math.abs(vuelto))}</strong>
            </p>
          )}
        </>
      )}
      <button type="button" className="principal" disabled={!listo} onClick={cobrar}>
        Cobrar {pesos(p.total)}
      </button>
      <Fallo>{fallo || error}</Fallo>
    </aside>
  );
}
