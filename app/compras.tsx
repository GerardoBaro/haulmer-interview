import { type FormEvent, useState } from "react";
import { type EstadoCompra, type ItemPedido, type Resolucion, useAccion } from "./api.ts";
import { Fallo } from "./componentes.tsx";
import { envases, fechaEn, leerMonto, pesos } from "./formato.ts";

export const estadoCompra = (s: EstadoCompra, r: Resolucion | null = null) =>
  s === "closed"
    ? { accepted: "Factura aceptada", claimed: "Con reclamo", no_invoice: "Cerrado sin factura" }[r ?? "accepted"]
    : {
        sent: "Espera al proveedor",
        changed: "Cambios por revisar",
        confirmed: "Por recibir",
        received: "Revisar factura",
        cancelled: "Cancelado",
      }[s];

export function Contador({ nombre, valor, cambiar }: { nombre: string; valor: number; cambiar: (n: number) => void }) {
  const fijar = (n: number) => cambiar(Math.min(999, Math.max(0, n)));
  return (
    <span className="contador">
      <button type="button" disabled={!valor} aria-label={`Quitar ${nombre}`} onClick={() => fijar(valor - 1)}>
        −
      </button>
      <input inputMode="numeric" aria-label={`Cantidad de ${nombre}`} value={valor} onChange={(e) => fijar(leerMonto(e.target.value) ?? 0)} />
      <button type="button" aria-label={`Agregar ${nombre}`} onClick={() => fijar(valor + 1)}>
        +
      </button>
    </span>
  );
}

export function Copiar({ texto, children }: { texto: string; children: string }) {
  const [estado, setEstado] = useState("");
  const copiar = () =>
    navigator.clipboard.writeText(texto).then(
      () => setEstado("Copiado"),
      () => setEstado("No se pudo copiar"),
    );
  return (
    <button type="button" onClick={copiar} onBlur={() => setEstado("")}>
      <span aria-live="polite">{estado || children}</span>
    </button>
  );
}

type Pedido = { delivery_date: string; confirmed_date: string | null; items: ItemPedido[] };
type Linea = { id: number; qty: number; price: number };
type RespuestaPedido = { date: string; note: string; items: Linea[] };
type Props = { pedido: Pedido; nota: string; boton: string; botonCambios?: string; enviar: (r: RespuestaPedido) => Promise<unknown> };

/** Formulario de respuesta. Lo usan el proveedor en su enlace y el dueño cuando le contestan por otro medio. */
export function Respuesta({ pedido, nota, boton, botonCambios = boton, enviar }: Props) {
  const { ocupado, fallo, ejecutar } = useAccion();
  const [lineas, setLineas] = useState(() =>
    pedido.items.map((i) => ({ id: i.id, qty: i.confirmed_qty ?? i.qty, price: i.confirmed_price ?? i.price })),
  );
  const [date, setDate] = useState(pedido.confirmed_date ?? pedido.delivery_date);
  const [note, setNote] = useState(nota);
  const cambiar = (id: number, c: Partial<Linea>) => setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...c } : l)));
  const cambios =
    date !== pedido.delivery_date || pedido.items.some((i) => lineas.some((l) => l.id === i.id && (l.qty !== i.qty || l.price !== i.price)));
  const mandar = (e: FormEvent) => {
    e.preventDefault();
    ejecutar(() => enviar({ date, note, items: lineas }));
  };
  return (
    <form className="formulario" onSubmit={mandar}>
      <ul className="respuesta">
        {pedido.items.map((i) => {
          const l = lineas.find((x) => x.id === i.id)!;
          return (
            <li key={i.id}>
              <span>
                <strong>{i.name}</strong>
                <small>
                  Piden {envases(i.qty, i.pack)}, a {pesos(i.price)} por {i.pack}
                </small>
              </span>
              <Contador nombre={i.name} valor={l.qty} cambiar={(qty) => cambiar(i.id, { qty })} />
              <label className="campo">
                Precio sin IVA
                <input inputMode="numeric" value={l.price || ""} onChange={(e) => cambiar(i.id, { price: leerMonto(e.target.value) ?? 0 })} />
              </label>
            </li>
          );
        })}
      </ul>
      <label className="campo">
        Fecha de entrega
        <input type="date" value={date} min={fechaEn(0)} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="campo">
        Comentario (opcional)
        <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p className="total">
        <span>Total sin IVA</span>
        <strong>{pesos(lineas.reduce((s, l) => s + l.qty * l.price, 0))}</strong>
      </p>
      <button className="principal" disabled={ocupado}>
        {cambios ? botonCambios : boton}
      </button>
      <Fallo>{fallo}</Fallo>
    </form>
  );
}
