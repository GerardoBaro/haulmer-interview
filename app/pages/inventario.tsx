import { cn } from "cn";
import { TriangleAlertIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { enviar, type InsumoInventario, type Movimiento, useDatos } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { Campo, Detalle, Dialogo, Fallo, Lista, Monto, Opciones, Titulo, Vacio } from "../componentes.tsx";
import { aFecha, aHora, factor, haceDias, leerDecimal, medida, pesos, plural, unidadGrande } from "../formato.ts";

type Accion = "perdida" | "conteo" | "historial";
const MOTIVOS = ["Se pudrió", "Venció", "Se rompió o derramó", "Error de preparación", "Otro"];
const ACCIONES = [
  ["perdida", "Pérdida"],
  ["conteo", "Contar"],
  ["historial", "Historial"],
] as const;

const conteo = (i: InsumoInventario) => (i.days_since_count === null ? "nunca" : haceDias(i.days_since_count));

function alcanza(dias: number | null) {
  if (dias === null) return "—";
  return dias < 1 ? "< 1 día" : plural(Math.floor(dias), "día");
}

function resultado(diferencia: number, unit: InsumoInventario["unit"]) {
  if (diferencia === 0) return "Coincide con el inventario.";
  return `${diferencia < 0 ? "Faltan" : "Sobran"} ${medida(Math.abs(diferencia), unit)} sin explicar.`;
}

function origen(m: Movimiento) {
  if (m.kind === "use") return m.dish;
  return m.kind === "loss" ? `Pérdida: ${m.reason}` : m.reason;
}

export function Inventario() {
  const { data, error } = useDatos<InsumoInventario[]>("/inventario");
  const [abierto, setAbierto] = useState<{ id: number; accion: Accion }>();
  const [filtro, setFiltro] = useState<"todos" | "perecibles">("todos");
  const insumo = data?.find((i) => i.id === abierto?.id);
  const bajos = data?.filter((i) => i.stock < i.reserve).length ?? 0;
  const perdidas = data?.reduce((s, i) => s + i.loss_cost, 0) ?? 0;
  const porRevisar = data?.filter((i) => i.check_due) ?? [];
  const cerrar = () => setAbierto(undefined);
  return (
    <>
      <Titulo bajada={data && `${plural(bajos, "insumo")} bajo la reserva. Pérdidas registradas en 14 días: ${pesos(perdidas)}.`}>Inventario</Titulo>
      <Fallo>{error}</Fallo>
      {porRevisar.length > 0 && (
        <Alert variant="warning" className="mb-4">
          <TriangleAlertIcon />
          <AlertTitle>{plural(porRevisar.length, "perecible")} por revisar</AlertTitle>
          <AlertDescription className="flex flex-col gap-1">
            {porRevisar.map((i) => (
              <span key={i.id} className="flex flex-wrap items-center gap-x-3">
                {i.name}: último conteo {conteo(i)}, toca cada {plural(i.check_days!, "día")}.
                <Button variant="link" size="xs" className="px-0" aria-label={`Contar ahora ${i.name}`} onClick={() => setAbierto({ id: i.id, accion: "conteo" })}>
                  Contar ahora
                </Button>
              </span>
            ))}
          </AlertDescription>
        </Alert>
      )}
      <Opciones etiqueta="Mostrar" valor={filtro} opciones={[["todos", "Todos"], ["perecibles", "Perecibles"]] as const} cambiar={setFiltro} />
      <div className="mt-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Insumo</TableHead>
              <TableHead className="text-right">Queda</TableHead>
              <TableHead className="hidden text-right md:table-cell">Alcanza</TableHead>
              <TableHead>Último conteo</TableHead>
              <TableHead className="hidden text-right md:table-cell">Reserva</TableHead>
              <TableHead className="hidden text-right md:table-cell">Viene</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data
              ?.filter((i) => filtro === "todos" || i.check_days !== null)
              .map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="whitespace-normal">
                    {i.name}
                    {i.losses > 0 && (
                      <Detalle className="text-warning">
                        {plural(i.losses, "pérdida")}, {pesos(i.loss_cost)}
                      </Detalle>
                    )}
                  </TableCell>
                  <TableCell className={cn("text-right tabular-nums", i.stock < i.reserve && "font-bold text-destructive")}>{medida(i.stock, i.unit)}</TableCell>
                  <TableCell className="hidden text-right md:table-cell">{alcanza(i.days_left)}</TableCell>
                  <TableCell className="whitespace-normal">
                    {i.check_due ? <Badge variant="warning">{conteo(i)}</Badge> : conteo(i)}
                    {i.check_days !== null && <Detalle>perecible, cada {plural(i.check_days, "día")}</Detalle>}
                  </TableCell>
                  <TableCell className="hidden text-right md:table-cell">{medida(i.reserve, i.unit)}</TableCell>
                  <TableCell className="hidden text-right md:table-cell">{i.incoming ? medida(i.incoming, i.unit) : "—"}</TableCell>
                  <TableCell className="flex flex-col items-end md:table-cell md:text-right">
                    {ACCIONES.map(([accion, nombre]) => (
                      <Button key={accion} variant="link" size="sm" className="px-1 md:px-2" aria-label={`${nombre} de ${i.name}`} onClick={() => setAbierto({ id: i.id, accion })}>
                        {nombre}
                      </Button>
                    ))}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
      {insumo && abierto?.accion === "historial" && <Historial i={insumo} cerrar={cerrar} />}
      {insumo && abierto && abierto.accion !== "historial" && <Registrar i={insumo} perdida={abierto.accion === "perdida"} cerrar={cerrar} />}
    </>
  );
}

function Registrar({ i, perdida, cerrar }: { i: InsumoInventario; perdida: boolean; cerrar: () => void }) {
  const { ocupado, ejecutar } = useAccion();
  const grande = factor(i.unit);
  const [cantidad, setCantidad] = useState("");
  // Los envases chicos, como una lechuga, se registran más rápido por envase.
  const [por, setPor] = useState(perdida && i.pack_size < 1000 && i.unit !== "un" ? i.pack_size : grande);
  const [reason, setReason] = useState(MOTIVOS[0]!);
  const n = leerDecimal(cantidad);
  const base = n === null ? null : Math.round(n * por);
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const r = await (perdida
      ? ejecutar(() => enviar(`/inventario/${i.id}/perdida`, { qty: base, reason }), `Pérdida de ${i.name} registrada`)
      : ejecutar(() => enviar(`/inventario/${i.id}/conteo`, { counted: base }), `Conteo de ${i.name} guardado`));
    if (r) cerrar();
  };
  return (
    <Dialogo titulo={`${perdida ? "Pérdida" : "Conteo"} de ${i.name}`} cerrar={cerrar}>
      <form className="flex flex-col gap-4" onSubmit={guardar}>
        <p>Según CoWorker quedan {medida(i.stock, i.unit)}.</p>
        <div className="flex gap-3">
          <Campo etiqueta={perdida ? "Cantidad" : "Contaste"} inputMode="decimal" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
          <Lista etiqueta="Unidad" value={por} onChange={(e) => setPor(Number(e.target.value))}>
            <NativeSelectOption value={grande}>{unidadGrande(i.unit)}</NativeSelectOption>
            {i.pack_size !== grande && <NativeSelectOption value={i.pack_size}>{i.pack}</NativeSelectOption>}
          </Lista>
        </div>
        {perdida && (
          <Lista etiqueta="Motivo" value={reason} onChange={(e) => setReason(e.target.value)}>
            {MOTIVOS.map((m) => (
              <NativeSelectOption key={m}>{m}</NativeSelectOption>
            ))}
          </Lista>
        )}
        {base !== null && (
          <p>
            {perdida
              ? `Son ${medida(base, i.unit)}, cerca de ${pesos(Math.round((base * i.price) / i.pack_size))}.`
              : resultado(base - i.stock, i.unit)}
          </p>
        )}
        <Button type="submit" disabled={ocupado}>
          {perdida ? "Registrar pérdida" : "Guardar conteo"}
        </Button>
      </form>
    </Dialogo>
  );
}

function Historial({ i, cerrar }: { i: InsumoInventario; cerrar: () => void }) {
  const { data, error } = useDatos<Movimiento[]>(`/inventario/${i.id}`);
  return (
    <Dialogo titulo={`Historial de ${i.name}`} cerrar={cerrar}>
      <Fallo>{error}</Fallo>
      {data && !data.length && <Vacio>Sin movimientos.</Vacio>}
      <ul>
        {data?.map((m) => (
          <li key={m.id} className="flex justify-between gap-4 border-b py-2">
            <span>
              {origen(m)}
              <Detalle>
                {aFecha(m.created_at)}, {aHora(m.created_at)}
              </Detalle>
            </span>
            <Monto className={cn(m.kind === "loss" && "text-destructive")}>
              {m.qty > 0 && "+"}
              {medida(m.qty, i.unit)}
            </Monto>
          </li>
        ))}
      </ul>
    </Dialogo>
  );
}
