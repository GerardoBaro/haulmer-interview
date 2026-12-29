import { type ReactNode, useEffect, useRef } from "react";
import type { Item, PedidoCompleto } from "./api.ts";
import { aFecha, aHora, lugar, metodo, pesos } from "./formato.ts";

export function Titulo({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="titulo">
      <h1>{children}</h1>
      {extra}
    </div>
  );
}

export const Fallo = ({ children }: { children: string }) => (children ? <p role="alert">{children}</p> : null);

export function Dialogo({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={cerrar} aria-label={titulo}>
      <div className="titulo">
        <h2>{titulo}</h2>
        <button type="button" onClick={cerrar}>
          Cerrar
        </button>
      </div>
      {children}
    </dialog>
  );
}

/** Platos enviados. Con `anular`, permite quitar los que cocina no ha terminado. */
export function Cuenta({ items, total, anular }: { items: Item[]; total: number; anular?: (i: Item) => void }) {
  return (
    <>
      <ul className="lineas">
        {items.map((i) => (
          <li key={i.id} className={i.status === "cancelled" ? "anulado" : undefined}>
            <span className="cantidad">{i.qty}</span>
            <span>
              {i.name}
              {i.note && <small>{i.note}</small>}
              {i.status === "pending" && <small className="pendiente">En cocina</small>}
              {i.status === "cancelled" && <small>Anulado</small>}
              {anular && i.status === "pending" && (
                <button type="button" className="enlace" onClick={() => anular(i)} aria-label={`Anular ${i.name}`}>
                  Anular
                </button>
              )}
            </span>
            <span className="monto">{pesos(i.qty * i.unit_price)}</span>
          </li>
        ))}
      </ul>
      <p className="total">
        <span>Total</span>
        <strong>{pesos(total)}</strong>
      </p>
    </>
  );
}

/** Comprobante simulado. Los precios incluyen IVA, así que el neto se obtiene dividiendo por 1,19. */
export function Comprobante({ pedido }: { pedido: PedidoCompleto }) {
  const p = pedido.payment;
  if (!p) return null;
  const neto = Math.round(p.amount / 1.19);
  return (
    <div className="papel comprobante">
      <header>
        <strong>Jazmín Azul</strong>
        <span>Comprobante N.º {p.id}</span>
        <span>
          {aFecha(p.paid_at)}, {aHora(p.paid_at)}
        </span>
        <span>
          {lugar(pedido)}. Atendió {pedido.waiter}
        </span>
      </header>
      <Cuenta items={pedido.items.filter((i) => i.status !== "cancelled")} total={p.amount} />
      <dl>
        <dt>Neto</dt>
        <dd>{pesos(neto)}</dd>
        <dt>IVA 19%</dt>
        <dd>{pesos(p.amount - neto)}</dd>
        <dt>Pago</dt>
        <dd>{metodo[p.method]}</dd>
        {p.received !== null && (
          <>
            <dt>Recibido</dt>
            <dd>{pesos(p.received)}</dd>
            <dt>Vuelto</dt>
            <dd>{pesos(p.received - p.amount)}</dd>
          </>
        )}
      </dl>
      <small>Documento de prueba, sin validez tributaria.</small>
    </div>
  );
}
