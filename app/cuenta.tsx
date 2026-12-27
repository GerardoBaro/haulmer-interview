import type { Item } from "./api.ts";
import { pesos } from "./formato.ts";

/** Platos ya enviados de una mesa, con su estado en cocina. */
export function Cuenta({ items }: { items: Item[] }) {
  const total = items.reduce((s, i) => s + i.qty * i.unit_price, 0);
  return (
    <>
      <ul className="lineas">
        {items.map((i) => (
          <li key={i.id}>
            <span className="cantidad">{i.qty}</span>
            <span>
              {i.name}
              {i.note && <small>{i.note}</small>}
              {i.status === "pending" && <small className="pendiente">En cocina</small>}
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
