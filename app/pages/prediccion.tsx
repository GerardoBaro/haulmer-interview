import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Prediccion as Datos, useDatos } from "../api.ts";
import { Barras, BotonEnlace, Fallo, Seccion, Titulo, Vacio } from "../componentes.tsx";
import { medida, plural, verFecha } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

export function Prediccion() {
  const { yo } = useSesion();
  const { data: p, error } = useDatos<Datos>("/prediccion");
  const proximos = p?.days.filter((d) => d.expected !== null) ?? [];
  return (
    <>
      <Titulo bajada={p && `Hoy y los próximos 6 días. Usa el promedio de cada día de la semana en ${plural(p.history_days, "día")} de ventas.`}>Predicción</Titulo>
      <Fallo>{error}</Fallo>
      {p && !p.dishes.length && <Vacio>Faltan ventas de días anteriores para predecir.</Vacio>}
      {p && p.dishes.length > 0 && (
        <>
          <Seccion titulo="Platos por día" className="mt-0">
            <p className="text-muted-foreground">
              Lleno: vendidos. Punteado: esperados.
              {p.error !== null && ` En la última semana, la predicción se desvió ${Math.round(p.error * 100)}% del total vendido por día.`}
            </p>
            <Barras barras={p.days.map((d) => ({ etiqueta: verFecha(d.date).split(" ").slice(0, 2).join(" ").replace(",", ""), valor: d.sold ?? d.expected ?? 0, texto: String(d.sold ?? d.expected), estimada: d.sold === null }))} />
          </Seccion>
          <Seccion titulo="Insumos para los 7 días">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Insumo</TableHead>
                  <TableHead className="text-right">Se usará</TableHead>
                  <TableHead className="text-right">Queda</TableHead>
                  <TableHead className="text-right">Viene</TableHead>
                  <TableHead>Se acaba</TableHead>
                  {yo.role === "dueno" && (
                    <TableHead>
                      <span className="sr-only">Comprar</span>
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.supplies.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{medida(i.need, i.unit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{medida(i.stock, i.unit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{i.incoming ? medida(i.incoming, i.unit) : "—"}</TableCell>
                    <TableCell>{i.runs_out ? <Badge variant="warning">{verFecha(i.runs_out)}</Badge> : "Alcanza"}</TableCell>
                    {yo.role === "dueno" && (
                      <TableCell className="text-right">
                        {i.runs_out && (
                          <BotonEnlace variant="link" size="xs" to={`/compras/nueva/${i.supplier_id}`} aria-label={`Comprar ${i.name}`}>
                            Comprar
                          </BotonEnlace>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="text-sm text-muted-foreground">“Se acaba” no cuenta lo que viene en camino.</p>
          </Seccion>
          <Seccion titulo="Unidades por plato">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plato</TableHead>
                  {proximos.map((d) => (
                    <TableHead key={d.date} className="text-right">
                      {verFecha(d.date)}
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.dishes.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      {d.name} {!d.recipe && <Badge variant="warning">Sin receta</Badge>}
                    </TableCell>
                    {d.days.map((n, i) => (
                      <TableCell key={proximos[i]!.date} className="text-right tabular-nums">
                        {Math.round(n)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right font-semibold tabular-nums">{d.total}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Seccion>
        </>
      )}
    </>
  );
}
