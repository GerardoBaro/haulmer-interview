import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { type Receta, useDatos } from "../api.ts";
import { Fallo, Monto, Seccion, Titulo } from "../componentes.tsx";
import { medida, pesos, plural } from "../formato.ts";

/** Solo lectura: crear y editar recetas queda para la siguiente etapa. */
export function Recetas() {
  const { data, error } = useDatos<Receta[]>("/recetas");
  const categorias = [...new Set(data?.map((r) => r.category))];
  const sinReceta = data?.filter((r) => !r.items.length).length ?? 0;
  return (
    <>
      <Titulo bajada="Insumos y costo de cada plato, al último precio pagado y sin IVA. Por ahora solo se pueden ver.">Recetas</Titulo>
      <Fallo>{error}</Fallo>
      {sinReceta > 0 && <p>{plural(sinReceta, "plato")} sin receta: su venta no descuenta inventario ni entra en la compra sugerida.</p>}
      {categorias.map((c) => (
        <Seccion key={c} titulo={c}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data!
              .filter((r) => r.category === c)
              .map((r) => (
                <Ficha key={r.id} receta={r} />
              ))}
          </div>
        </Seccion>
      ))}
    </>
  );
}

function Ficha({ receta: r }: { receta: Receta }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{r.name}</CardTitle>
        <CardDescription>Se vende a {pesos(r.net)} sin IVA</CardDescription>
        {!r.items.length && (
          <CardAction>
            <Badge variant="warning">Sin receta</Badge>
          </CardAction>
        )}
      </CardHeader>
      {r.items.length > 0 && (
        <>
          <CardContent className="flex-1">
            <ul className="flex flex-col gap-1">
              {r.items.map((i) => (
                <li key={i.name} className="grid grid-cols-[1fr_auto_4.5rem] gap-2">
                  <span>{i.name}</span>
                  <span className="text-muted-foreground">{i.unit === "un" ? medida(i.qty, "un") : `${i.qty} ${i.unit}`}</span>
                  <Monto>{pesos(i.cost)}</Monto>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="justify-between gap-2">
            <span>
              Costo <strong>{pesos(r.cost)}</strong>, {Math.round((r.cost / r.net) * 100)}% del precio
            </span>
            <span>
              Quedan <strong>{pesos(r.net - r.cost)}</strong>
            </span>
          </CardFooter>
        </>
      )}
    </Card>
  );
}
