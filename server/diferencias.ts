export type ItemCompra = {
  id: number;
  supply_id: number;
  name: string;
  pack: string;
  qty: number;
  price: number;
  confirmed_qty: number | null;
  confirmed_price: number | null;
  received_qty: number | null;
  rejected_qty: number | null;
  invoiced_qty: number | null;
  invoiced_price: number | null;
};

/**
 * Lo cobrado de más, en pesos sin IVA: lo que no llegó (o se rechazó), al precio confirmado, más el alza de precio.
 * Un valor negativo significa que cobraron de menos.
 */
export function diferencias(items: ItemCompra[]) {
  const lineas = items
    .filter((i) => i.invoiced_qty !== null)
    .map((i) => {
      const cantidad = i.invoiced_qty! - (i.received_qty ?? 0);
      const alza = i.invoiced_price === null ? 0 : i.invoiced_price - i.confirmed_price!;
      return { id: i.id, qty: cantidad, price: alza, amount: cantidad * i.confirmed_price! + alza * i.invoiced_qty! };
    })
    .filter((l) => l.qty || l.price);
  return { lines: lineas, amount: lineas.reduce((s, l) => s + l.amount, 0) };
}
