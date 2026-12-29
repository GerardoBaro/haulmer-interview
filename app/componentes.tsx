import { cn } from "cn";
import { MinusIcon, PlusIcon, TriangleAlertIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useId } from "react";
import { Link } from "react-router";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item as Fila } from "@/components/ui/item";
import { NativeSelect } from "@/components/ui/native-select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Item, PedidoCompleto } from "./api.ts";
import { aFecha, aHora, leerMonto, lugar, metodo, pesos } from "./formato.ts";

export function Titulo({ children, bajada, extra }: { children: ReactNode; bajada?: ReactNode; extra?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h1>{children}</h1>
        {bajada && <p className="text-muted-foreground">{bajada}</p>}
      </div>
      {extra && <div className="flex flex-wrap gap-2">{extra}</div>}
    </header>
  );
}

export function Seccion({ titulo, children, className }: { titulo: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("mt-8 flex flex-col gap-3", className)}>
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}

/** Error al leer una pantalla. Lo que falla al hacer algo se muestra como aviso. */
export const Fallo = ({ children }: { children: string }) =>
  children ? (
    <Alert variant="destructive" className="mb-4">
      <TriangleAlertIcon />
      <AlertTitle>{children}</AlertTitle>
    </Alert>
  ) : null;

export const Vacio = ({ children }: { children: ReactNode }) => (
  <Empty className="flex-none border">
    <EmptyHeader>
      <EmptyDescription>{children}</EmptyDescription>
    </EmptyHeader>
  </Empty>
);

export const BotonEnlace = ({ to, ...props }: Omit<ComponentProps<typeof Button>, "render"> & { to: string }) => (
  <Button variant="outline" {...props} render={<Link to={to} />} nativeButton={false} />
);

/** Tarjeta con borde de comanda cortada. */
export const Papel = ({ children, className, ...props }: ComponentProps<typeof Card>) => (
  <Card className={cn("papel", className)} {...props}>
    <CardContent className="flex flex-col gap-4">{children}</CardContent>
  </Card>
);

/** Contenido a la izquierda y la comanda a la derecha. */
export const DosColumnas = ({ children }: { children: ReactNode }) => (
  <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">{children}</div>
);

export const FilaEnlace = ({ to, children }: { to: string; children: ReactNode }) => (
  <Fila variant="outline" className="grid min-h-15 grid-cols-[1.2fr_1fr_minmax(5.5rem,auto)] gap-4 px-4" render={<Link to={to} />}>
    {children}
  </Fila>
);

export const Monto = ({ className, ...props }: ComponentProps<"span">) => (
  <span className={cn("text-right font-semibold whitespace-nowrap tabular-nums", className)} {...props} />
);

export const Total = ({ etiqueta = "Total", children }: { etiqueta?: string; children: ReactNode }) => (
  <p className="flex items-baseline justify-between gap-4 border-t-2 border-dashed pt-3">
    <span>{etiqueta}</span>
    <strong className="text-right text-2xl font-bold tabular-nums">{children}</strong>
  </p>
);

export function Campo({ etiqueta, className, ...props }: ComponentProps<typeof Input> & { etiqueta: string }) {
  const id = useId();
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <Input id={id} {...props} />
    </Field>
  );
}

export function Lista({ etiqueta, className, ...props }: ComponentProps<typeof NativeSelect> & { etiqueta: string }) {
  const id = useId();
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <NativeSelect id={id} {...props} />
    </Field>
  );
}

/** Elige una de pocas opciones. Siempre queda una elegida. */
export function Opciones<T extends string>(p: { etiqueta: string; valor: T | null; opciones: readonly (readonly [T, string])[]; cambiar: (v: T) => void }) {
  return (
    <ToggleGroup variant="outline" aria-label={p.etiqueta} className="flex-wrap" value={p.valor === null ? [] : [p.valor]} onValueChange={([v]) => v && p.cambiar(v as T)}>
      {p.opciones.map(([valor, nombre]) => (
        <ToggleGroupItem key={valor} value={valor}>
          {nombre}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Cantidad con botones. Con `max` corto también se puede escribir. */
export function Contador({ nombre, valor, cambiar, max = 999 }: { nombre: string; valor: number; cambiar: (n: number) => void; max?: number }) {
  const fijar = (n: number) => cambiar(Math.min(max, Math.max(0, n)));
  return (
    <span className="flex items-center gap-1">
      <Button type="button" variant="outline" size="icon" disabled={!valor} aria-label={`Quitar ${nombre}`} onClick={() => fijar(valor - 1)}>
        <MinusIcon />
      </Button>
      <Input
        className="w-14 border-transparent bg-transparent px-1 text-center font-bold tabular-nums"
        inputMode="numeric"
        aria-label={`Cantidad de ${nombre}`}
        value={valor}
        onChange={(e) => fijar(leerMonto(e.target.value) ?? 0)}
      />
      <Button type="button" variant="outline" size="icon" aria-label={`Agregar ${nombre}`} onClick={() => fijar(valor + 1)}>
        <PlusIcon />
      </Button>
    </span>
  );
}

/** Se monta abierto. Quien lo usa lo quita al cerrar. */
export function Dialogo({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && cerrar()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

type Barra = { etiqueta: string; valor: number; texto: string; estimada?: boolean };

/** Barras verticales. Las estimadas se ven más claras. */
export function Barras({ barras }: { barras: Barra[] }) {
  const maximo = Math.max(1, ...barras.map((b) => b.valor));
  return (
    <ol className="flex items-end gap-2 overflow-x-auto">
      {barras.map((b) => (
        <li key={b.etiqueta} className="flex max-w-28 min-w-13 flex-1 flex-col gap-1 text-center text-[0.8125rem]">
          <span className="font-semibold tabular-nums">{b.texto}</span>
          <span
            className={cn("min-h-0.5 rounded-t-sm border border-primary", b.estimada ? "border-dashed bg-primary/20" : "bg-primary")}
            style={{ height: `${(b.valor / maximo) * 140}px` }}
          />
          <span className="whitespace-nowrap">{b.etiqueta}</span>
        </li>
      ))}
    </ol>
  );
}

type LineaPapel = { id: number; qty: number; name: string; detalle?: ReactNode; monto: number; anulada?: boolean };

/** Líneas de una comanda: cantidad, nombre y monto. */
export const Lineas = ({ lineas }: { lineas: LineaPapel[] }) => (
  <ul className="flex flex-col gap-2.5">
    {lineas.map((l) => (
      <li key={l.id} className={cn("grid grid-cols-[1.75rem_1fr_auto] gap-1", l.anulada && "text-muted-foreground line-through")}>
        <span className="font-bold tabular-nums">{l.qty}</span>
        <span className="flex flex-col items-start">
          {l.name}
          {l.detalle}
        </span>
        <Monto>{pesos(l.monto)}</Monto>
      </li>
    ))}
  </ul>
);

export const Detalle = ({ className, ...props }: ComponentProps<"small">) => (
  <small className={cn("block text-[0.8125rem] font-normal text-muted-foreground", className)} {...props} />
);

/** Platos enviados. Con `anular`, permite quitar los que cocina no ha terminado. */
export function Cuenta({ items, total, anular }: { items: Item[]; total: number; anular?: (i: Item) => void }) {
  return (
    <>
      <Lineas
        lineas={items.map((i) => ({
          id: i.id,
          qty: i.qty,
          name: i.name,
          monto: i.qty * i.unit_price,
          anulada: i.status === "cancelled",
          detalle: (
            <>
              {i.note && <Detalle>{i.note}</Detalle>}
              {i.status === "pending" && <Detalle className="text-warning">En cocina</Detalle>}
              {i.status === "cancelled" && <Detalle>Anulado</Detalle>}
              {anular && i.status === "pending" && (
                <Button type="button" variant="link" size="xs" className="px-0" onClick={() => anular(i)} aria-label={`Anular ${i.name}`}>
                  Anular
                </Button>
              )}
            </>
          ),
        }))}
      />
      <Total>{pesos(total)}</Total>
    </>
  );
}

/** Comprobante simulado. Los precios incluyen IVA, así que el neto se obtiene dividiendo por 1,19. */
export function Comprobante({ pedido }: { pedido: PedidoCompleto }) {
  const p = pedido.payment;
  if (!p) return <Vacio>Este cobro se deshizo.</Vacio>;
  const neto = Math.round(p.amount / 1.19);
  const datos = [
    ["Neto", pesos(neto)],
    ["IVA 19%", pesos(p.amount - neto)],
    ["Pago", metodo[p.method]],
    ...(p.received === null
      ? []
      : [
          ["Recibido", pesos(p.received)],
          ["Vuelto", pesos(p.received - p.amount)],
        ]),
  ];
  return (
    <Papel className="comprobante max-w-md ring-0">
      <header className="flex flex-col">
        <strong className="text-xl">Jazmín Azul</strong>
        <span>Comprobante N.º {p.id}</span>
        <span>
          {aFecha(p.paid_at)}, {aHora(p.paid_at)}
        </span>
        <span>
          {lugar(pedido)}. Atendió {pedido.waiter}
        </span>
      </header>
      <Cuenta items={pedido.items.filter((i) => i.status !== "cancelled")} total={p.amount} />
      <dl className="grid grid-cols-2">
        {datos.map(([nombre, valor]) => (
          <div key={nombre} className="col-span-2 flex justify-between">
            <dt>{nombre}</dt>
            <dd className="tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      <Detalle>Documento de prueba, sin validez tributaria.</Detalle>
    </Papel>
  );
}
