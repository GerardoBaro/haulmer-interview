import { useState } from "react";
import { useDatos, type Venta } from "../api.ts";
import { Fallo, Titulo } from "../componentes.tsx";
import { aFecha, aHora, lugar, metodo, pesos, plural } from "../formato.ts";
import { Pagado } from "./caja.tsx";
import { Periodo } from "./reportes.tsx";

export function Ventas() {
  const [dias, setDias] = useState(1);
  const [medio, setMedio] = useState("");
  const [ver, setVer] = useState<number>();
  const { data, error } = useDatos<Venta[]>(`/ventas?dias=${dias}`);
  const ventas = data?.filter((v) => !medio || v.method === medio) ?? [];
  return (
    <>
      <Titulo extra={<Periodo dias={dias} setDias={setDias} />}>Ventas</Titulo>
      <Fallo>{error}</Fallo>
      <div className="opciones" role="group" aria-label="Medio de pago">
        {[["", "Todas"], ...Object.entries(metodo)].map(([k, n]) => (
          <button key={k} type="button" aria-pressed={medio === k} onClick={() => setMedio(k!)}>
            {n}
          </button>
        ))}
      </div>
      {data && (
        <p className="bajada">
          {plural(ventas.length, "venta")}, {pesos(ventas.reduce((s, v) => s + v.amount, 0))}
        </p>
      )}
      {ventas.length > 0 && (
        <div className="tabla">
          <table>
            <thead>
              <tr>
                <th>N.º</th>
                <th>Hora</th>
                <th>Pedido</th>
                <th>Atendió</th>
                <th>Pago</th>
                <th className="monto">Total</th>
                <th>
                  <span className="oculto">Comprobante</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ventas.map((v) => (
                <tr key={v.receipt}>
                  <td>{v.receipt}</td>
                  <td>
                    {dias > 1 && `${aFecha(v.paid_at)}, `}
                    {aHora(v.paid_at)}
                  </td>
                  <td>{lugar(v)}</td>
                  <td>{v.waiter}</td>
                  <td>{metodo[v.method]}</td>
                  <td className="monto">{pesos(v.amount)}</td>
                  <td className="monto">
                    <button type="button" className="enlace" onClick={() => setVer(v.id)} aria-label={`Ver comprobante ${v.receipt}`}>
                      Ver
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {ver && <Pagado id={ver} cerrar={() => setVer(undefined)} />}
    </>
  );
}
