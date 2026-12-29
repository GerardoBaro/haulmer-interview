import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDatos, type Venta } from "../api.ts";
import { Fallo, Opciones, Titulo, Vacio } from "../componentes.tsx";
import { aFecha, aHora, lugar, metodo, pesos, plural } from "../formato.ts";
import { Pagado } from "./caja.tsx";
import { Periodo } from "./reportes.tsx";

type Medio = "todas" | "card" | "cash";

export function Ventas() {
  const [dias, setDias] = useState(1);
  const [medio, setMedio] = useState<Medio>("todas");
  const [ver, setVer] = useState<number>();
  const { data, error } = useDatos<Venta[]>(`/ventas?dias=${dias}`);
  const ventas = data?.filter((v) => medio === "todas" || v.method === medio) ?? [];
  return (
    <>
      <Titulo
        extra={<Periodo dias={dias} setDias={setDias} />}
        bajada={data && `${plural(ventas.length, "venta")}, ${pesos(ventas.reduce((s, v) => s + v.amount, 0))}`}
      >
        Ventas
      </Titulo>
      <Fallo>{error}</Fallo>
      <Opciones etiqueta="Medio de pago" valor={medio} opciones={[["todas", "Todas"], ["card", metodo.card], ["cash", metodo.cash]] as const} cambiar={setMedio} />
      {data && !ventas.length && (
        <div className="mt-4">
          <Vacio>No hay ventas en este período.</Vacio>
        </div>
      )}
      {ventas.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N.º</TableHead>
                <TableHead>Hora</TableHead>
                <TableHead>Pedido</TableHead>
                <TableHead>Atendió</TableHead>
                <TableHead>Pago</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>
                  <span className="sr-only">Comprobante</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ventas.map((v) => (
                <TableRow key={v.receipt}>
                  <TableCell>{v.receipt}</TableCell>
                  <TableCell>
                    {dias > 1 && `${aFecha(v.paid_at)}, `}
                    {aHora(v.paid_at)}
                  </TableCell>
                  <TableCell>{lugar(v)}</TableCell>
                  <TableCell>{v.waiter}</TableCell>
                  <TableCell>{metodo[v.method]}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{pesos(v.amount)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="link" size="xs" onClick={() => setVer(v.id)} aria-label={`Ver comprobante ${v.receipt}`}>
                      Ver
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {ver && <Pagado id={ver} cerrar={() => setVer(undefined)} />}
    </>
  );
}
