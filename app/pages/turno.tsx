import { cn } from "cn";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { enviar, type EstadoCaja, type Turno as DatosTurno, useDatos } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { Campo, Detalle, DosColumnas, Fallo, Lista, Monto, Papel, Seccion, Titulo, Total, Vacio } from "../componentes.tsx";
import { aFecha, aHora, leerMonto, pesos } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

const diferencia = (n: number) => (n === 0 ? "Cuadrada" : n < 0 ? `Faltan ${pesos(-n)}` : `Sobran ${pesos(n)}`);

export function Turno() {
  const { data, error } = useDatos<EstadoCaja>("/caja");
  return (
    <>
      <Titulo bajada={data?.actual && `Abierta por ${data.actual.staff} a las ${aHora(data.actual.opened_at)}`}>Turno de caja</Titulo>
      <Fallo>{error}</Fallo>
      {data && (
        <>
          {data.actual ? <Abierta turno={data.actual} movimientos={data.movimientos} /> : <Abrir />}
          <Seccion titulo="Cierres anteriores">
            {data.cierres.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cierre</TableHead>
                    <TableHead>Responsable</TableHead>
                    <TableHead className="text-right">Tarjeta</TableHead>
                    <TableHead className="text-right">Efectivo esperado</TableHead>
                    <TableHead className="text-right">Contado</TableHead>
                    <TableHead>Resultado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.cierres.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        {aFecha(c.closed_at!)}, {aHora(c.closed_at!)}
                      </TableCell>
                      <TableCell>{c.staff}</TableCell>
                      <TableCell className="text-right tabular-nums">{pesos(c.card)}</TableCell>
                      <TableCell className="text-right tabular-nums">{pesos(c.expected)}</TableCell>
                      <TableCell className="text-right tabular-nums">{pesos(c.counted_amount!)}</TableCell>
                      <TableCell className={cn(c.counted_amount! < c.expected && "font-bold text-destructive")}>{diferencia(c.counted_amount! - c.expected)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Vacio>Todavía no hay cierres.</Vacio>
            )}
          </Seccion>
        </>
      )}
    </>
  );
}

function Abrir() {
  const { yo } = useSesion();
  const [amount, setAmount] = useState("");
  const { ocupado, ejecutar } = useAccion();
  const abrir = (e: FormEvent) => {
    e.preventDefault();
    ejecutar(() => enviar("/caja/abrir", { staffId: yo.id, amount: leerMonto(amount) }), "Caja abierta");
  };
  return (
    <form className="max-w-sm" onSubmit={abrir}>
      <Papel>
        <h2>La caja está cerrada</h2>
        <Campo etiqueta="Efectivo inicial" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Button type="submit" disabled={ocupado}>
          Abrir caja
        </Button>
      </Papel>
    </form>
  );
}

function Abierta({ turno, movimientos }: { turno: DatosTurno; movimientos: EstadoCaja["movimientos"] }) {
  const mov = useAccion();
  const cierre = useAccion();
  const [kind, setKind] = useState("out");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [contado, setContado] = useState("");
  const counted = leerMonto(contado);

  const registrar = async (e: FormEvent) => {
    e.preventDefault();
    const nombre = kind === "in" ? "Ingreso registrado" : "Retiro registrado";
    if (await mov.ejecutar(() => enviar("/caja/movimiento", { kind, amount: leerMonto(amount), reason }), nombre)) {
      setAmount("");
      setReason("");
    }
  };
  const cerrar = (e: FormEvent) => {
    e.preventDefault();
    cierre.ejecutar(() => enviar("/caja/cerrar", { counted }), `Caja cerrada. ${diferencia((counted ?? 0) - turno.expected)}`);
  };
  const arqueo = [
    ["Efectivo inicial", turno.opening_amount],
    ["Ventas en efectivo", turno.cash],
    ["Ingresos y retiros", turno.movements],
    ["Efectivo esperado", turno.expected],
    ["Ventas con tarjeta", turno.card],
  ] as const;

  return (
    <DosColumnas>
      <div>
        <dl className="max-w-md">
          {arqueo.map(([nombre, valor]) => (
            <div key={nombre} className={cn("flex justify-between border-b py-2", valor === turno.expected && nombre === "Efectivo esperado" && "font-bold")}>
              <dt>{nombre}</dt>
              <dd className="tabular-nums">{pesos(valor)}</dd>
            </div>
          ))}
        </dl>
        <Seccion titulo="Ingresos y retiros">
          <form className="flex flex-wrap items-end gap-3" onSubmit={registrar}>
            <Lista etiqueta="Tipo" className="w-32" value={kind} onChange={(e) => setKind(e.target.value)}>
              <NativeSelectOption value="out">Retiro</NativeSelectOption>
              <NativeSelectOption value="in">Ingreso</NativeSelectOption>
            </Lista>
            <Campo etiqueta="Monto" className="w-32" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <Campo etiqueta="Motivo" className="min-w-44 flex-1" value={reason} maxLength={80} onChange={(e) => setReason(e.target.value)} />
            <Button type="submit" variant="outline" disabled={mov.ocupado}>
              Registrar
            </Button>
          </form>
          <ul>
            {movimientos.map((m) => (
              <li key={m.id} className="flex justify-between gap-4 border-b py-2.5">
                <span>
                  {m.reason}
                  <Detalle>{aHora(m.created_at)}</Detalle>
                </span>
                <Monto>{pesos(m.amount)}</Monto>
              </li>
            ))}
          </ul>
        </Seccion>
      </div>
      <form onSubmit={cerrar}>
        <Papel>
          <h2>Cerrar caja</h2>
          <Campo etiqueta="Efectivo contado" inputMode="numeric" value={contado} onChange={(e) => setContado(e.target.value)} />
          {counted !== null && <Total etiqueta="Resultado">{diferencia(counted - turno.expected)}</Total>}
          <Button type="submit" disabled={cierre.ocupado}>
            Cerrar caja
          </Button>
        </Papel>
      </form>
    </DosColumnas>
  );
}
