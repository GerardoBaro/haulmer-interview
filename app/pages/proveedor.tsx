import { useState } from "react";
import { useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { enviar, type PedidoProveedor, useDatos } from "../api.ts";
import { Respuesta } from "../compras.tsx";
import { Detalle, Fallo, Lineas, Papel } from "../componentes.tsx";
import { verFecha } from "../formato.ts";

/** Página pública del proveedor. No usa la sesión del restaurante. */
export function Proveedor() {
  const { token } = useParams();
  const { data: p, error } = useDatos<PedidoProveedor>(`/proveedor/${token}`);
  const [editando, setEditando] = useState(false);
  if (!p) return <main className="mx-auto max-w-xl p-4">{error ? <Fallo>{error}</Fallo> : <p>Cargando…</p>}</main>;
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
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-6 pb-24">
      <strong className="text-xl text-primary">{p.restaurant}</strong>
      <h1>Pedido para {p.supplier}</h1>
      <p>{responder ? `Hola, ${p.contact}. Confirma el pedido o cambia lo que haga falta. Entrega pedida: ${verFecha(p.delivery_date)}.` : estado}</p>
      <Papel>
        {responder ? (
          <Respuesta
            pedido={p}
            nota={p.note}
            boton="Confirmar pedido"
            botonCambios="Enviar con cambios"
            hecho="Respuesta enviada"
            enviar={(r) => enviar(`/proveedor/${token}`, r)}
            alGuardar={() => setEditando(false)}
          />
        ) : (
          <>
            <Lineas
              lineas={p.items.map((i) => ({
                id: i.id,
                qty: i.confirmed_qty ?? i.qty,
                name: i.name,
                detalle: <Detalle>{i.pack}</Detalle>,
                monto: (i.confirmed_qty ?? i.qty) * (i.confirmed_price ?? i.price),
              }))}
            />
            <p>Entrega: {verFecha(p.confirmed_date ?? p.delivery_date)}</p>
            {p.editable && (
              <Button variant="outline" onClick={() => setEditando(true)}>
                Cambiar mi respuesta
              </Button>
            )}
          </>
        )}
      </Papel>
      <Fallo>{error}</Fallo>
      <Detalle>Enlace privado de este pedido. No lo compartas. Prototipo con datos ficticios.</Detalle>
    </main>
  );
}
