import { cn } from "cn";
import { type FormEvent, type ReactNode, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ItemGroup } from "@/components/ui/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Compra, type CompraResumen, enviar, type Hecho, type Resolucion, type Sugerencia, type Sugerencias, useDatos } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { Copiar, estadoCompra, Respuesta } from "../compras.tsx";
import { BotonEnlace, Campo, Contador, Detalle, Dialogo, DosColumnas, Fallo, FilaEnlace, Lineas, Monto, Papel, Seccion, Titulo, Total, Vacio } from "../componentes.tsx";
import { aFecha, envases, fechaEn, medida, pesos, plural, sumarDias, verFecha } from "../formato.ts";

const Volver = () => <BotonEnlace to="/compras">Volver a compras</BotonEnlace>;

function Pedidos({ pedidos }: { pedidos: CompraResumen[] }) {
  return (
    <ItemGroup className="gap-2">
      {pedidos.map((p) => {
        const estado = estadoCompra(p.status, p.resolution);
        return (
          <FilaEnlace key={p.id} to={`/compras/${p.id}`}>
            <span>
              <strong>{p.supplier}</strong>
              <Detalle>
                Pedido {p.id}, entrega {verFecha(p.delivery_date)}
              </Detalle>
            </span>
            <span>{p.status === "changed" || p.status === "received" ? <Badge variant="warning">{estado}</Badge> : estado}</span>
            <Monto>{pesos(p.total)}</Monto>
          </FilaEnlace>
        );
      })}
    </ItemGroup>
  );
}

export function Compras() {
  const { data: pedidos, error } = useDatos<CompraResumen[]>("/compras");
  const { data: s, error: errorS } = useDatos<Sugerencias>("/compras/sugerencias");
  const abierto = (p: CompraResumen) => p.status !== "closed" && p.status !== "cancelled";
  const curso = pedidos?.filter(abierto) ?? [];
  const anteriores = pedidos?.filter((p) => !abierto(p)) ?? [];
  return (
    <>
      <Titulo>Compras</Titulo>
      <Fallo>{error || errorS}</Fallo>
      <Seccion titulo="Pedidos sugeridos" className="mt-0">
        <ItemGroup className="gap-2">
          {s?.suppliers.map((p) => {
            const items = p.items.filter((i) => i.qty);
            return (
              <FilaEnlace key={p.id} to={`/compras/nueva/${p.id}`}>
                <strong>{p.name}</strong>
                <span>{items.length ? items.map((i) => i.name).join(", ") : "Nada por pedir"}</span>
                <Monto>{pesos(items.reduce((t, i) => t + i.qty * i.price, 0))}</Monto>
              </FilaEnlace>
            );
          })}
        </ItemGroup>
        {!!s?.without_recipe.length && (
          <p className="text-sm text-muted-foreground">
            {s.without_recipe.join(", ")}: sin receta. Sus ventas no descuentan inventario ni cuentan en la sugerencia.
          </p>
        )}
      </Seccion>
      <Seccion titulo="En curso">
        {pedidos && !curso.length && <Vacio>No hay pedidos en curso.</Vacio>}
        <Pedidos pedidos={curso} />
      </Seccion>
      {anteriores.length > 0 && (
        <Seccion titulo="Anteriores">
          <Pedidos pedidos={anteriores} />
        </Seccion>
      )}
    </>
  );
}

/** Explica de dónde sale la cantidad sugerida. */
function Porque({ i }: { i: Sugerencia }) {
  if (i.basis === "ultimo") return <Detalle>Repite el último pedido: aún no hay ventas con receta.</Detalle>;
  return (
    <>
      <Detalle>
        Se usarán {medida(i.expected, i.unit)} en {plural(i.days, "día")} + {medida(i.reserve, i.unit)} de reserva − quedan {medida(Math.max(0, i.stock), i.unit)}
        {i.incoming > 0 && ` − vienen ${medida(i.incoming, i.unit)}`}
      </Detalle>
      {i.frequent_losses && (
        <Detalle className="text-warning">
          Se perdió {i.losses} veces en 14 días ({pesos(i.loss_cost)}). Conviene comprar menos, más seguido: esto cubre {plural(i.days, "día")}.
        </Detalle>
      )}
    </>
  );
}

export function NuevaCompra() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { data, error } = useDatos<Sugerencias>("/compras/sugerencias");
  const [cambios, setCambios] = useState<Record<number, number>>({});
  const [deliveryDate, setFecha] = useState(() => fechaEn(1));
  const { ocupado, ejecutar } = useAccion();
  const p = data?.suppliers.find((x) => x.id === Number(id));
  if (!p) return <Fallo>{data ? "Ese proveedor no existe." : error}</Fallo>;
  const lineas = p.items.map((i) => ({ ...i, pedir: cambios[i.id] ?? i.qty }));
  const elegidas = lineas.filter((l) => l.pedir);
  const crear = async () => {
    const items = elegidas.map((l) => ({ supplyId: l.id, qty: l.pedir }));
    const r = await ejecutar(
      () => enviar<Hecho & { id: number }>("/compras", { supplierId: p.id, deliveryDate, items }),
      `Pedido creado. Avísale a ${p.contact}`,
      // El enlace ya existe y se pudo compartir, así que se cancela en vez de borrarse.
      ({ id: compra }) => ({ texto: "Cancelar", alTocar: () => ejecutar(() => enviar(`/compras/${compra}/cancelar`), "Pedido cancelado") }),
    );
    if (r) navegar(`/compras/${r.id}`);
  };
  return (
    <>
      <Titulo extra={<Volver />} bajada={`Entrega cada ${plural(p.delivery_days, "día")}. Ajusta lo que quieras antes de enviar.`}>
        {p.name}
      </Titulo>
      <DosColumnas>
        <ul>
          {lineas.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-4 border-b py-3 first:pt-0">
              <span>
                <strong>{l.name}</strong> {pesos(l.price)} por {l.pack}
                <Porque i={l} />
              </span>
              <Contador nombre={l.name} valor={l.pedir} cambiar={(n) => setCambios((c) => ({ ...c, [l.id]: n }))} />
            </li>
          ))}
        </ul>
        <Papel>
          <h2>Pedido</h2>
          {elegidas.length ? (
            <Lineas lineas={elegidas.map((l) => ({ id: l.id, qty: l.pedir, name: l.name, detalle: <Detalle>{l.pack}</Detalle>, monto: l.pedir * l.price }))} />
          ) : (
            <p className="text-muted-foreground">No hay nada por pedir. Agrega un insumo si lo necesitas.</p>
          )}
          <Total etiqueta="Total sin IVA">{pesos(elegidas.reduce((s, l) => s + l.pedir * l.price, 0))}</Total>
          <Campo etiqueta="Fecha de entrega" type="date" value={deliveryDate} min={fechaEn(0)} onChange={(e) => setFecha(e.target.value)} />
          <Button disabled={ocupado || !elegidas.length} onClick={crear}>
            Enviar a {p.contact}
          </Button>
          <Fallo>{error}</Fallo>
        </Papel>
      </DosColumnas>
    </>
  );
}

const avisoComoMensaje = (p: Compra, enlace: string) => `Hola, ${p.contact}. Jazmín Azul te envió un pedido. Confírmalo aquí:\n${enlace}`;

const pedidoComoMensaje = (p: Compra) =>
  [
    `Hola, ${p.contact}. Pedido de Jazmín Azul:`,
    ...p.items.map((i) => `- ${i.name}: ${envases(i.qty, i.pack)}`),
    `Entrega: ${verFecha(p.delivery_date)}`,
    "¿Me confirmas cantidades, precios y fecha? Gracias.",
  ].join("\n");

function reclamoComoMensaje(p: Compra) {
  const lineas = p.difference.lines.map((d) => {
    const i = p.items.find((x) => x.id === d.id)!;
    const partes = [];
    if (d.qty) partes.push(`cobraron ${i.invoiced_qty} y recibimos ${i.received_qty} en buen estado`);
    if (d.price) partes.push(`el precio confirmado era ${pesos(i.confirmed_price!)} y cobraron ${pesos(i.invoiced_price!)}`);
    return `- ${i.name} (${i.pack}): ${partes.join("; ")}`;
  });
  return [
    `Hola, ${p.contact}. Revisamos la factura ${p.invoice_number} de Jazmín Azul y encontramos diferencias:`,
    ...lineas,
    `Total a corregir: ${pesos(p.difference.amount)} más IVA. ¿Nos ayudas con una nota de crédito? Gracias.`,
  ].join("\n");
}

const Paso = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <Seccion titulo={titulo} className="max-w-3xl items-start">
    {children}
  </Seccion>
);
const Mensaje = ({ children }: { children: ReactNode }) => <p className="w-full rounded-lg bg-card px-4 py-3.5 wrap-anywhere whitespace-pre-line">{children}</p>;
const Botones = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap gap-2">{children}</div>;

/** Abre WhatsApp con el aviso escrito. Lo envía la persona, desde su propio número. */
function AbrirWhatsApp({ p, enlace }: { p: Compra; enlace: string }) {
  const { ocupado, ejecutar } = useAccion();
  const [phone, setPhone] = useState<string | null>(null);
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (await ejecutar(() => enviar(`/proveedores/${p.supplier_id}`, { phone }, "PATCH"), phone ? "Número guardado" : "Número borrado")) setPhone(null);
  };
  return (
    <>
      {p.phone && (
        <Button
          variant={p.status === "sent" ? "default" : "outline"}
          nativeButton={false}
          render={<a href={`https://wa.me/${p.phone}?text=${encodeURIComponent(avisoComoMensaje(p, enlace))}`} target="_blank" rel="noreferrer" />}
        >
          Abrir en WhatsApp
        </Button>
      )}
      <Button variant="outline" onClick={() => setPhone(p.phone && `+${p.phone}`)}>
        {p.phone ? "Cambiar número" : "Agregar número de WhatsApp"}
      </Button>
      {phone !== null && (
        <Dialogo titulo={`WhatsApp de ${p.contact}`} cerrar={() => setPhone(null)}>
          <form className="flex flex-col gap-4" onSubmit={guardar}>
            <Campo etiqueta="Número" type="tel" placeholder="+56 9 1234 5678" value={phone} maxLength={24} onChange={(e) => setPhone(e.target.value.trimStart())} />
            <Button type="submit" disabled={ocupado || (!phone && !p.phone)}>
              Guardar número
            </Button>
          </form>
        </Dialogo>
      )}
    </>
  );
}

function Tabla({ p }: { p: Compra }) {
  const recibido = p.status === "received" || p.status === "closed";
  const numero = (malo: boolean) => cn("text-right tabular-nums", malo && "font-bold text-destructive");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Insumo</TableHead>
          <TableHead className="text-right">Pedido</TableHead>
          <TableHead className="text-right">Confirmado</TableHead>
          {recibido && <TableHead className="text-right">Llegó bien</TableHead>}
          {p.invoice_number && <TableHead className="text-right">Facturado</TableHead>}
          <TableHead className="text-right">Precio</TableHead>
          {p.invoice_number && <TableHead className="text-right">Precio factura</TableHead>}
          {p.invoice_number && <TableHead className="text-right">Diferencia</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {p.items.map((i) => {
          const d = p.difference.lines.find((x) => x.id === i.id);
          const otroPrecio = i.confirmed_price !== null && i.confirmed_price !== i.price;
          return (
            <TableRow key={i.id}>
              <TableCell>
                {i.name}
                <Detalle>{i.pack}</Detalle>
              </TableCell>
              <TableCell className={numero(false)}>{i.qty}</TableCell>
              <TableCell className={numero(i.confirmed_qty !== null && i.confirmed_qty !== i.qty)}>{i.confirmed_qty ?? "—"}</TableCell>
              {recibido && (
                <TableCell className={numero(i.received_qty !== i.confirmed_qty)}>
                  {i.received_qty}
                  {!!i.rejected_qty && <Detalle>{plural(i.rejected_qty, "rechazado")}</Detalle>}
                </TableCell>
              )}
              {p.invoice_number && <TableCell className={numero(!!d?.qty)}>{i.invoiced_qty}</TableCell>}
              <TableCell className={numero(otroPrecio)}>
                {pesos(i.confirmed_price ?? i.price)}
                {otroPrecio && <Detalle>antes {pesos(i.price)}</Detalle>}
              </TableCell>
              {p.invoice_number && <TableCell className={numero(!!d?.price)}>{i.invoiced_price === null ? "—" : pesos(i.invoiced_price)}</TableCell>}
              {p.invoice_number && <TableCell className={numero(!!d)}>{pesos(d?.amount ?? 0)}</TableCell>}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export function VerCompra() {
  const { id } = useParams();
  const { data: p, error } = useDatos<Compra>(`/compras/${id}`);
  const { ocupado, ejecutar } = useAccion();
  const [anotando, setAnotando] = useState(false);
  if (!p) return <Fallo>{error}</Fallo>;
  const accion = (ruta: string, hecho: string, body: { repliedAt?: number | null; resolution?: Resolucion } = {}) =>
    ejecutar(() => enviar(`/compras/${id}/${ruta}`, body), hecho);
  const enlace = `${location.origin}/p/${p.token}`;
  const abierto = p.status === "sent" || p.status === "changed" || p.status === "confirmed";
  return (
    <>
      <Titulo
        extra={<Volver />}
        bajada={
          <>
            {estadoCompra(p.status, p.resolution)}. Entrega {verFecha(p.confirmed_date ?? p.delivery_date)}.{p.replied_by === "owner" && " Respuesta anotada por la dueña."}
          </>
        }
      >
        Pedido {p.id}, {p.supplier}
      </Titulo>
      <Fallo>{error}</Fallo>
      {p.supplier_note && (
        <blockquote className="mb-5 font-semibold">
          {p.contact}: “{p.supplier_note}”
        </blockquote>
      )}
      <Tabla p={p} />

      {p.status === "changed" && (
        <Paso titulo={`${p.contact} propuso cambios`}>
          <Button disabled={ocupado} onClick={() => accion("aceptar", "Cambios aceptados", { repliedAt: p.replied_at })}>
            Aceptar cambios
          </Button>
        </Paso>
      )}
      {p.status === "confirmed" && (
        <Paso titulo="Falta recibir la mercadería">
          <p>Cocina registra lo que llega en Recepción.</p>
          <BotonEnlace variant="default" to={`/recepcion/${p.id}`}>
            Registrar lo que llegó
          </BotonEnlace>
        </Paso>
      )}
      {abierto && (
        <Paso titulo={`Aviso a ${p.contact}`}>
          <Mensaje>
            Hola, {p.contact}. Jazmín Azul te envió un pedido. Confírmalo aquí:
            <br />
            <a className="text-primary underline" href={enlace} target="_blank" rel="noreferrer">
              {enlace}
            </a>
          </Mensaje>
          <Detalle>WhatsApp se abre con este mensaje escrito y tú lo envías. En el prototipo, el enlace solo abre en este computador.</Detalle>
          <Botones>
            <AbrirWhatsApp p={p} enlace={enlace} />
            <Copiar texto={enlace}>Copiar enlace</Copiar>
            <Copiar texto={pedidoComoMensaje(p)}>Copiar pedido como mensaje</Copiar>
            <Button variant="outline" onClick={() => setAnotando(true)}>
              Anotar su respuesta
            </Button>
            <Button variant="destructive" disabled={ocupado} onClick={() => accion("cancelar", "Pedido cancelado")}>
              Cancelar pedido
            </Button>
          </Botones>
        </Paso>
      )}
      {p.status === "received" && !p.invoice_number && (
        <Paso titulo="Falta la factura">
          <p>CoWorker la busca en Openfactura y la compara con lo que llegó. En este prototipo la factura es simulada.</p>
          <Botones>
            <Button disabled={ocupado} onClick={() => accion("factura", "Factura encontrada")}>
              Buscar factura
            </Button>
            <Button variant="outline" disabled={ocupado} onClick={() => accion("cerrar", "Pedido cerrado sin factura", { resolution: "no_invoice" })}>
              Cerrar sin factura
            </Button>
          </Botones>
        </Paso>
      )}
      {p.invoice_number && (
        <Factura p={p} ocupado={ocupado} cerrar={(resolution) => accion("cerrar", resolution === "claimed" ? "Reclamo registrado" : "Factura aceptada", { resolution })} />
      )}
      {anotando && (
        <Dialogo titulo={`Respuesta de ${p.contact}`} cerrar={() => setAnotando(false)}>
          <Respuesta
            pedido={p}
            nota={p.supplier_note}
            boton="Guardar respuesta"
            hecho={`Respuesta de ${p.contact} guardada`}
            enviar={(r) => enviar(`/compras/${id}/respuesta`, r)}
            alGuardar={() => setAnotando(false)}
          />
        </Dialogo>
      )}
    </>
  );
}

function Factura({ p, ocupado, cerrar }: { p: Compra; ocupado: boolean; cerrar: (r: "accepted" | "claimed") => void }) {
  const { lines, amount } = p.difference;
  const mensaje = reclamoComoMensaje(p);
  return (
    <Paso titulo={`Factura ${p.invoice_number}`}>
      <p className="flex flex-wrap items-baseline gap-x-4">
        <strong className="text-5xl font-bold tracking-tight">{pesos(Math.abs(amount))}</strong>
        <span>{!lines.length ? "La factura coincide con lo que llegó." : amount < 0 ? "cobrados de menos, sin IVA" : "cobrados de más, sin IVA"}</span>
      </p>
      {amount > 0 && p.resolution !== "accepted" && (
        <>
          <Mensaje>{mensaje}</Mensaje>
          <Copiar texto={mensaje}>Copiar reclamo</Copiar>
        </>
      )}
      {p.status === "received" && (
        <>
          {amount > 0 && <p>Plazo para reclamar en el SII: {aFecha(sumarDias(p.invoiced_at!, 8))}. CoWorker registra tu decisión, pero no reclama por ti.</p>}
          <Botones>
            {amount > 0 && (
              <Button disabled={ocupado} onClick={() => cerrar("claimed")}>
                Registrar reclamo
              </Button>
            )}
            <Button variant={amount > 0 ? "outline" : "default"} disabled={ocupado} onClick={() => cerrar("accepted")}>
              {lines.length ? "Aceptar de todas formas" : "Aceptar factura"}
            </Button>
          </Botones>
        </>
      )}
    </Paso>
  );
}
