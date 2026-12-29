import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import type { EstadoCompra, Hecho, ItemPedido, Resolucion } from "./api.ts";
import { avisar, useAccion } from "./avisos.ts";
import { Campo, Contador, Detalle, Total } from "./componentes.tsx";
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

export function Copiar({ texto, children }: { texto: string; children: string }) {
  const copiar = () =>
    navigator.clipboard.writeText(texto).then(
      () => avisar("Copiado"),
      () => avisar("No se pudo copiar", { tipo: "warning" }),
    );
  return (
    <Button variant="outline" onClick={copiar}>
      {children}
    </Button>
  );
}

type Linea = { id: number; qty: number; price: number };
type RespuestaPedido = { date: string; note: string; items: Linea[] };
type Props = {
  pedido: { delivery_date: string; confirmed_date: string | null; items: ItemPedido[] };
  nota: string;
  boton: string;
  botonCambios?: string;
  hecho: string;
  enviar: (r: RespuestaPedido) => Promise<Hecho>;
  alGuardar: () => void;
};

/** Formulario de respuesta. Lo usan el proveedor en su enlace y el dueño cuando le contestan por otro medio. */
export function Respuesta({ pedido, nota, boton, botonCambios = boton, hecho, enviar, alGuardar }: Props) {
  const { ocupado, ejecutar } = useAccion();
  const [lineas, setLineas] = useState(() => pedido.items.map((i) => ({ id: i.id, qty: i.confirmed_qty ?? i.qty, price: i.confirmed_price ?? i.price })));
  const [date, setDate] = useState(pedido.confirmed_date ?? pedido.delivery_date);
  const [note, setNote] = useState(nota);
  const cambiar = (id: number, c: Partial<Linea>) => setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...c } : l)));
  const cambios = date !== pedido.delivery_date || pedido.items.some((i) => lineas.some((l) => l.id === i.id && (l.qty !== i.qty || l.price !== i.price)));
  const mandar = async (e: FormEvent) => {
    e.preventDefault();
    if (await ejecutar(() => enviar({ date, note, items: lineas }), hecho)) alGuardar();
  };
  return (
    <form className="flex flex-col gap-4" onSubmit={mandar}>
      <ul>
        {pedido.items.map((i) => {
          const l = lineas.find((x) => x.id === i.id)!;
          return (
            <li key={i.id} className="flex flex-col gap-3 border-b py-3.5 first:pt-0">
              <span className="flex items-center justify-between gap-3">
                <span>
                  <strong>{i.name}</strong>
                  <Detalle>
                    Piden {envases(i.qty, i.pack)}, a {pesos(i.price)} por {i.pack}
                  </Detalle>
                </span>
                <Contador nombre={i.name} valor={l.qty} cambiar={(qty) => cambiar(i.id, { qty })} />
              </span>
              <Campo
                etiqueta="Precio sin IVA"
                aria-label={`Precio sin IVA de ${i.name}`}
                inputMode="numeric"
                value={l.price || ""}
                onChange={(e) => cambiar(i.id, { price: leerMonto(e.target.value) ?? 0 })}
              />
            </li>
          );
        })}
      </ul>
      <Campo etiqueta="Fecha de entrega" type="date" value={date} min={fechaEn(0)} onChange={(e) => setDate(e.target.value)} />
      <Campo etiqueta="Comentario (opcional)" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
      <Total etiqueta="Total sin IVA">{pesos(lineas.reduce((s, l) => s + l.qty * l.price, 0))}</Total>
      <Button type="submit" disabled={ocupado}>
        {cambios ? botonCambios : boton}
      </Button>
    </form>
  );
}
