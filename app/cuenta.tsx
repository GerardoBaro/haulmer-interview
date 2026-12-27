import type { Item } from "./api.ts";
import { pesos, useIdioma } from "./idioma.tsx";

/** Platos ya enviados de una mesa, con su estado en cocina. */
export function Cuenta({ items }: { items: Item[] }) {
  const { t, plato } = useIdioma();
  const total = items.reduce((s, i) => s + i.qty * i.unit_price, 0);
  return (
    <>
      <ul className="lineas">
        {items.map((i) => (
          <li key={i.id}>
            <span className="cantidad">{i.qty}</span>
            <span>
              {plato(i)[0]}
              {i.note && <small>{i.note}</small>}
              {i.status === "pending" && <small className="pendiente">{t("En cocina", "制作中")}</small>}
            </span>
            <span className="monto">{pesos(i.qty * i.unit_price)}</span>
          </li>
        ))}
      </ul>
      <p className="total">
        <span>{t("Total", "合计")}</span>
        <strong>{pesos(total)}</strong>
      </p>
    </>
  );
}
