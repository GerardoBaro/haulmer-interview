export type LineaFactura = { id: number; qty: number; price: number };
type Compra = { id: number; supplier_id: number; items: { id: number; confirmed_qty: number; confirmed_price: number }[] };

const PROVEEDOR_CON_ALZA = 1;

/**
 * SIMULADO. En el producto leería los documentos recibidos de Openfactura y asociaría sus líneas a los insumos.
 * Factura lo que el proveedor confirmó, sin saber qué llegó. Distribuidora Central además sube cerca de 5% su
 * producto más caro, para mostrar un cambio de precio.
 */
export async function buscarFactura(c: Compra): Promise<{ number: number; lines: LineaFactura[] }> {
  const lineas = c.items.filter((i) => i.confirmed_qty > 0);
  const caro = Math.max(...lineas.map((i) => i.confirmed_price));
  return {
    number: 48200 + c.id,
    lines: lineas.map((i) => ({
      id: i.id,
      qty: i.confirmed_qty,
      price:
        c.supplier_id === PROVEEDOR_CON_ALZA && i.confirmed_price === caro
          ? Math.ceil((caro * 1.05) / 500) * 500
          : i.confirmed_price,
    })),
  };
}
