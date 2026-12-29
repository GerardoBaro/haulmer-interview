import { useState } from "react";
import { useParams } from "react-router";
import { enviar, type PedidoProveedor, useDatos } from "../api.ts";
import { Respuesta } from "../compras.tsx";
import { Fallo } from "../componentes.tsx";
import { pesos, verFecha } from "../formato.ts";

/** Página pública del proveedor. No usa la sesión del restaurante. */
export function Proveedor() {
  const { token } = useParams();
  const { data: p, error, recargar } = useDatos<PedidoProveedor>(`/proveedor/${token}`);
  const [editando, setEditando] = useState(false);
  if (!p) return <main className="publica">{error ? <Fallo>{error}</Fallo> : <p>Cargando…</p>}</main>;
  const responder = p.editable && (!p.replied_at || editando);
  const estado = {
    sent: "",
    changed: `Enviaste tu respuesta con cambios. ${p.restaurant} debe aceptarla antes del despacho.`,
    confirmed: "Pedido confirmado.",
    received: "El restaurante ya recibió este pedido.",
    closed: "Este pedido está cerrado.",
    cancelled: "El restaurante canceló este pedido.",
  }[p.status];
  return (
    <main className="publica">
      <p className="local">{p.restaurant}</p>
      <h1>Pedido para {p.supplier}</h1>
      <p>
        {responder
          ? `Hola, ${p.contact}. Confirma el pedido o cambia lo que haga falta. Entrega pedida: ${verFecha(p.delivery_date)}.`
          : estado}
      </p>
      <div className="papel">
        {responder ? (
          <Respuesta
            pedido={p}
            nota={p.note}
            boton="Confirmar pedido"
            botonCambios="Enviar con cambios"
            enviar={async (r) => {
              await enviar(`/proveedor/${token}`, r);
              await recargar();
              setEditando(false);
            }}
          />
        ) : (
          <>
            <ul className="lineas">
              {p.items.map((i) => (
                <li key={i.id}>
                  <span className="cantidad">{i.confirmed_qty ?? i.qty}</span>
                  <span>
                    {i.name}
                    <small>{i.pack}</small>
                  </span>
                  <span className="monto">{pesos((i.confirmed_qty ?? i.qty) * (i.confirmed_price ?? i.price))}</span>
                </li>
              ))}
            </ul>
            <p>Entrega: {verFecha(p.confirmed_date ?? p.delivery_date)}</p>
            {p.editable && (
              <button type="button" onClick={() => setEditando(true)}>
                Cambiar mi respuesta
              </button>
            )}
          </>
        )}
      </div>
      <Fallo>{error}</Fallo>
      <small>Enlace privado de este pedido. No lo compartas. Prototipo con datos ficticios.</small>
    </main>
  );
}
