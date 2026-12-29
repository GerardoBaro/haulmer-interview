import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { type Compra, type CompraResumen, enviar, type Resolucion, type Sugerencia, type Sugerencias, useAccion, useDatos } from "../api.ts";
import { Contador, Copiar, estadoCompra, Respuesta } from "../compras.tsx";
import { Dialogo, Fallo, Titulo } from "../componentes.tsx";
import { aFecha, envases, fechaEn, medida, pesos, plural, sumarDias, verFecha } from "../formato.ts";

const Volver = () => (
  <Link className="boton" to="/compras">
    Volver a compras
  </Link>
);

function Pedidos({ pedidos }: { pedidos: CompraResumen[] }) {
  return (
    <ul className="filas">
      {pedidos.map((p) => (
        <li key={p.id}>
          <Link to={`/compras/${p.id}`}>
            <span>
              <strong>{p.supplier}</strong>
              <small>
                Pedido {p.id}, entrega {verFecha(p.delivery_date)}
              </small>
            </span>
            <span className={p.status === "changed" || p.status === "received" ? "pendiente" : undefined}>{estadoCompra(p.status, p.resolution)}</span>
            <span className="monto">{pesos(p.total)}</span>
          </Link>
        </li>
      ))}
    </ul>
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
      <section>
        <h2>Pedidos sugeridos</h2>
        <ul className="filas bajo-titulo">
          {s?.suppliers.map((p) => {
            const items = p.items.filter((i) => i.qty);
            return (
              <li key={p.id}>
                <Link to={`/compras/nueva/${p.id}`}>
                  <strong>{p.name}</strong>
                  <span>{items.length ? items.map((i) => i.name).join(", ") : "Nada por pedir"}</span>
                  <span className="monto">{pesos(items.reduce((t, i) => t + i.qty * i.price, 0))}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {!!s?.without_recipe.length && (
          <p className="nota">
            {s.without_recipe.join(", ")}: sin receta. Sus ventas no descuentan inventario ni cuentan en la sugerencia.
          </p>
        )}
      </section>
      <section className="bloque">
        <h2>En curso</h2>
        {pedidos && !curso.length && <p className="vacio">No hay pedidos en curso.</p>}
        <Pedidos pedidos={curso} />
      </section>
      {anteriores.length > 0 && (
        <section className="bloque">
          <h2>Anteriores</h2>
          <Pedidos pedidos={anteriores} />
        </section>
      )}
    </>
  );
}

/** Explica de dónde sale la cantidad sugerida. */
function Porque({ i }: { i: Sugerencia }) {
  if (i.basis === "ultimo") return <small>Repite el último pedido: aún no hay ventas con receta.</small>;
  return (
    <>
      <small>
        Se usarán {medida(i.expected, i.unit)} en {plural(i.days, "día")} + {medida(i.reserve, i.unit)} de reserva − quedan{" "}
        {medida(Math.max(0, i.stock), i.unit)}
        {i.incoming > 0 && ` − vienen ${medida(i.incoming, i.unit)}`}
      </small>
      {i.frequent_losses && (
        <small className="pendiente">
          Se perdió {i.losses} veces en 14 días ({pesos(i.loss_cost)}). Conviene comprar menos, más seguido: esto cubre {plural(i.days, "día")}.
        </small>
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
  const { ocupado, fallo, ejecutar } = useAccion();
  const p = data?.suppliers.find((x) => x.id === Number(id));
  if (!p) return <Fallo>{data ? "Ese proveedor no existe." : error}</Fallo>;
  const lineas = p.items.map((i) => ({ ...i, pedir: cambios[i.id] ?? i.qty }));
  const elegidas = lineas.filter((l) => l.pedir);
  const crear = () =>
    ejecutar(async () => {
      const items = elegidas.map((l) => ({ supplyId: l.id, qty: l.pedir }));
      const r = await enviar<{ id: number }>("/compras", { supplierId: p.id, deliveryDate, items });
      navegar(`/compras/${r.id}`);
    });
  return (
    <>
      <Titulo extra={<Volver />}>{p.name}</Titulo>
      <p className="bajada">Entrega cada {plural(p.delivery_days, "día")}. Ajusta lo que quieras antes de enviar.</p>
      <div className="dos-columnas">
        <ul className="sugerencias">
          {lineas.map((l) => (
            <li key={l.id}>
              <span>
                <strong>{l.name}</strong> {pesos(l.price)} por {l.pack}
                <Porque i={l} />
              </span>
              <Contador nombre={l.name} valor={l.pedir} cambiar={(n) => setCambios((c) => ({ ...c, [l.id]: n }))} />
            </li>
          ))}
        </ul>
        <aside className="papel">
          <h2>Pedido</h2>
          {elegidas.length ? (
            <ul className="lineas">
              {elegidas.map((l) => (
                <li key={l.id}>
                  <span className="cantidad">{l.pedir}</span>
                  <span>
                    {l.name}
                    <small>{l.pack}</small>
                  </span>
                  <span className="monto">{pesos(l.pedir * l.price)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="vacio">No hay nada por pedir. Agrega un insumo si lo necesitas.</p>
          )}
          <p className="total">
            <span>Total sin IVA</span>
            <strong>{pesos(elegidas.reduce((s, l) => s + l.pedir * l.price, 0))}</strong>
          </p>
          <label className="campo">
            Fecha de entrega
            <input type="date" value={deliveryDate} min={fechaEn(0)} onChange={(e) => setFecha(e.target.value)} />
          </label>
          <button type="button" className="principal" disabled={ocupado || !elegidas.length} onClick={crear}>
            Enviar a {p.contact}
          </button>
          <Fallo>{fallo || error}</Fallo>
        </aside>
      </div>
    </>
  );
}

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

export function VerCompra() {
  const { id } = useParams();
  const { data: p, error, recargar } = useDatos<Compra>(`/compras/${id}`);
  const { ocupado, fallo, ejecutar } = useAccion();
  const [anotando, setAnotando] = useState(false);
  if (!p) return <Fallo>{error}</Fallo>;
  const accion = (ruta: string, body: { repliedAt?: number | null; resolution?: Resolucion } = {}) => ejecutar(async () => (await enviar(`/compras/${id}/${ruta}`, body), await recargar()));
  const enlace = `${location.origin}/p/${p.token}`;
  const abierto = p.status === "sent" || p.status === "changed" || p.status === "confirmed";
  const recibido = p.status === "received" || p.status === "closed";
  return (
    <>
      <Titulo extra={<Volver />}>
        Pedido {p.id}, {p.supplier}
      </Titulo>
      <p className="bajada">
        {estadoCompra(p.status, p.resolution)}. Entrega {verFecha(p.confirmed_date ?? p.delivery_date)}.
        {p.replied_by === "owner" && " Respuesta anotada por la dueña."}
      </p>
      <Fallo>{fallo || error}</Fallo>
      {p.supplier_note && (
        <blockquote>
          {p.contact}: “{p.supplier_note}”
        </blockquote>
      )}
      <div className="tabla">
        <table>
          <thead>
            <tr>
              <th>Insumo</th>
              <th className="monto">Pedido</th>
              <th className="monto">Confirmado</th>
              {recibido && <th className="monto">Llegó bien</th>}
              {p.invoice_number && <th className="monto">Facturado</th>}
              <th className="monto">Precio</th>
              {p.invoice_number && <th className="monto">Precio factura</th>}
              {p.invoice_number && <th className="monto">Diferencia</th>}
            </tr>
          </thead>
          <tbody>
            {p.items.map((i) => {
              const d = p.difference.lines.find((x) => x.id === i.id);
              const distinto = (malo: boolean) => (malo ? "monto falta" : "monto");
              return (
                <tr key={i.id}>
                  <td>
                    {i.name}
                    <small>{i.pack}</small>
                  </td>
                  <td className="monto">{i.qty}</td>
                  <td className={distinto(i.confirmed_qty !== null && i.confirmed_qty !== i.qty)}>{i.confirmed_qty ?? "—"}</td>
                  {recibido && (
                    <td className={distinto(i.received_qty !== i.confirmed_qty)}>
                      {i.received_qty}
                      {!!i.rejected_qty && <small>{plural(i.rejected_qty, "rechazado")}</small>}
                    </td>
                  )}
                  {p.invoice_number && <td className={distinto(!!d?.qty)}>{i.invoiced_qty}</td>}
                  <td className={distinto(i.confirmed_price !== null && i.confirmed_price !== i.price)}>
                    {pesos(i.confirmed_price ?? i.price)}
                    {i.confirmed_price !== null && i.confirmed_price !== i.price && <small>antes {pesos(i.price)}</small>}
                  </td>
                  {p.invoice_number && <td className={distinto(!!d?.price)}>{i.invoiced_price === null ? "—" : pesos(i.invoiced_price)}</td>}
                  {p.invoice_number && <td className={distinto(!!d)}>{pesos(d?.amount ?? 0)}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {p.status === "changed" && (
        <section className="paso">
          <h2>{p.contact} propuso cambios</h2>
          <div className="opciones">
            <button type="button" className="principal" disabled={ocupado} onClick={() => accion("aceptar", { repliedAt: p.replied_at })}>
              Aceptar cambios
            </button>
          </div>
        </section>
      )}
      {p.status === "confirmed" && (
        <section className="paso">
          <h2>Falta recibir la mercadería</h2>
          <p>Cocina registra lo que llega en Recepción.</p>
          <Link className="boton principal" to={`/recepcion/${p.id}`}>
            Registrar lo que llegó
          </Link>
        </section>
      )}
      {abierto && (
        <section className="paso">
          <h2>Aviso a {p.contact}</h2>
          <p className="mensaje">
            Hola, {p.contact}. Jazmín Azul te envió un pedido. Confírmalo aquí:
            <br />
            <a href={enlace} target="_blank" rel="noreferrer">
              {enlace}
            </a>
          </p>
          <small>Envío por WhatsApp simulado. El enlace sí funciona: ábrelo para responder como proveedor.</small>
          <div className="opciones">
            <Copiar texto={enlace}>Copiar enlace</Copiar>
            <Copiar texto={pedidoComoMensaje(p)}>Copiar pedido como mensaje</Copiar>
            <button type="button" onClick={() => setAnotando(true)}>
              Anotar su respuesta
            </button>
            <button type="button" disabled={ocupado} onClick={() => confirm("¿Cancelar este pedido?") && accion("cancelar")}>
              Cancelar pedido
            </button>
          </div>
        </section>
      )}
      {p.status === "received" && !p.invoice_number && (
        <section className="paso">
          <h2>Falta la factura</h2>
          <p>CoWorker la busca en Openfactura y la compara con lo que llegó. En este prototipo la factura es simulada.</p>
          <div className="opciones">
            <button type="button" className="principal" disabled={ocupado} onClick={() => accion("factura")}>
              Buscar factura
            </button>
            <button type="button" disabled={ocupado} onClick={() => accion("cerrar", { resolution: "no_invoice" })}>
              Cerrar sin factura
            </button>
          </div>
        </section>
      )}
      {p.invoice_number && <Factura p={p} ocupado={ocupado} cerrar={(resolution) => accion("cerrar", { resolution })} />}
      {anotando && (
        <Dialogo titulo={`Respuesta de ${p.contact}`} cerrar={() => setAnotando(false)}>
          <Respuesta
            pedido={p}
            nota={p.supplier_note}
            boton="Guardar respuesta"
            enviar={async (r) => {
              await enviar(`/compras/${id}/respuesta`, r);
              await recargar();
              setAnotando(false);
            }}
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
    <section className="paso">
      <h2>Factura {p.invoice_number}</h2>
      <p className="resumen">
        <strong>{pesos(Math.abs(amount))}</strong>
        <span>{!lines.length ? "La factura coincide con lo que llegó." : amount < 0 ? "cobrados de menos, sin IVA" : "cobrados de más, sin IVA"}</span>
      </p>
      {amount > 0 && p.resolution !== "accepted" && (
        <>
          <p className="mensaje">{mensaje}</p>
          <Copiar texto={mensaje}>Copiar reclamo</Copiar>
        </>
      )}
      {p.status === "received" && (
        <>
          {amount > 0 && <p>Plazo para reclamar en el SII: {aFecha(sumarDias(p.invoiced_at!, 8))}. CoWorker registra tu decisión, pero no reclama por ti.</p>}
          <div className="opciones">
            {amount > 0 && (
              <button type="button" className="principal" disabled={ocupado} onClick={() => cerrar("claimed")}>
                Registrar reclamo
              </button>
            )}
            <button type="button" className={amount > 0 ? undefined : "principal"} disabled={ocupado} onClick={() => cerrar("accepted")}>
              {lines.length ? "Aceptar de todas formas" : "Aceptar factura"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
