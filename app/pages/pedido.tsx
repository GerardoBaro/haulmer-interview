import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { enviar, type Item, type Pedido, type PedidoCompleto, useAccion, useDatos } from "../api.ts";
import { Comprobante, Cuenta, Fallo, Titulo } from "../componentes.tsx";
import { lugar, minutos, pesos, plural } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

const Volver = () => (
  <Link className="boton" to="/salon">
    Volver al salón
  </Link>
);

type Linea = { dishId: number; qty: number; note: string };

function useComanda() {
  const { dishes } = useSesion().catalogo;
  const [lineas, setLineas] = useState<Linea[]>([]);
  return {
    lineas,
    total: lineas.reduce((s, l) => s + l.qty * (dishes.find((d) => d.id === l.dishId)?.price ?? 0), 0),
    vaciar: () => setLineas([]),
    anotar: (dishId: number, note: string) => setLineas((ls) => ls.map((l) => (l.dishId === dishId ? { ...l, note } : l))),
    sumar: (dishId: number, delta: number) =>
      setLineas((ls) =>
        ls.some((l) => l.dishId === dishId)
          ? ls.map((l) => (l.dishId === dishId ? { ...l, qty: Math.min(99, l.qty + delta) } : l)).filter((l) => l.qty > 0)
          : [...ls, { dishId, qty: 1, note: "" }],
      ),
  };
}
type Comanda = ReturnType<typeof useComanda>;

function Selector({ comanda }: { comanda: Comanda }) {
  const { dishes } = useSesion().catalogo;
  const categorias = [...new Set(dishes.map((d) => d.category))];
  const [categoria, setCategoria] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const simple = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const visibles = dishes.filter((d) =>
    busqueda.trim() ? simple(d.name).includes(simple(busqueda.trim())) : !categoria || d.category === categoria,
  );
  return (
    <div>
      <input type="search" placeholder="Buscar plato" aria-label="Buscar plato" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      <div className="opciones" role="group" aria-label="Categorías">
        {["", ...categorias].map((c) => (
          <button key={c} type="button" aria-pressed={!busqueda && c === categoria} onClick={() => (setCategoria(c), setBusqueda(""))}>
            {c || "Todo"}
          </button>
        ))}
      </div>
      {!visibles.length && <p className="vacio">Ningún plato coincide con la búsqueda.</p>}
      <ul className="platos">
        {visibles.map((d) => {
          const n = comanda.lineas.find((l) => l.dishId === d.id)?.qty;
          return (
            <li key={d.id}>
              <button type="button" disabled={!d.available} onClick={() => comanda.sumar(d.id, 1)}>
                <span>{d.name}</span>
                <span className="pie">
                  {d.available ? pesos(d.price) : "Agotado"}
                  {n && <b>{n}</b>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function NuevaComanda({ comanda, ocupado, mandar }: { comanda: Comanda; ocupado: boolean; mandar: () => void }) {
  const { dishes } = useSesion().catalogo;
  if (!comanda.lineas.length) return <p className="vacio">Toca un plato para agregarlo.</p>;
  return (
    <>
      <ul className="lineas">
        {comanda.lineas.map((l) => {
          const d = dishes.find((x) => x.id === l.dishId);
          if (!d) return null;
          return (
            <li key={d.id} className="editable">
              <span>{d.name}</span>
              <span className="monto">{pesos(d.price * l.qty)}</span>
              <input
                value={l.note}
                maxLength={120}
                placeholder="Nota para cocina"
                aria-label={`Nota para ${d.name}`}
                onChange={(e) => comanda.anotar(d.id, e.target.value)}
              />
              <span className="contador">
                <button type="button" aria-label={`Quitar ${d.name}`} onClick={() => comanda.sumar(d.id, -1)}>
                  −
                </button>
                <output>{l.qty}</output>
                <button type="button" aria-label={`Agregar ${d.name}`} onClick={() => comanda.sumar(d.id, 1)}>
                  +
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <button type="button" className="principal" disabled={ocupado} onClick={mandar}>
        Enviar a cocina, {pesos(comanda.total)}
      </button>
    </>
  );
}

export function NuevoPedido() {
  const { yo, catalogo } = useSesion();
  const [params] = useSearchParams();
  const mesa = catalogo.tables.find((t) => t.id === Number(params.get("mesa")));
  const navegar = useNavigate();
  const comanda = useComanda();
  const { ocupado, fallo, ejecutar } = useAccion();
  const [customer, setCustomer] = useState("");
  const [guests, setGuests] = useState(mesa ? Math.min(2, mesa.seats) : 1);
  const mandar = () =>
    ejecutar(async () => {
      const body = { staffId: yo.id, tableId: mesa?.id ?? null, customer: mesa ? "" : customer, guests, items: comanda.lineas };
      const { id } = await enviar<{ id: number }>("/pedidos", body);
      navegar(mesa ? "/salon" : `/pedido/${id}`);
    });
  return (
    <>
      <Titulo extra={<Volver />}>{mesa ? `Mesa ${mesa.name}` : "Para llevar"}</Titulo>
      <div className="dos-columnas">
        <Selector comanda={comanda} />
        <aside className="papel">
          <h2>Pedido nuevo</h2>
          {mesa ? (
            <label className="campo">
              Personas
              <select value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                {Array.from({ length: mesa.seats + 2 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="campo">
              Nombre de quien retira
              <input value={customer} maxLength={60} onChange={(e) => setCustomer(e.target.value)} />
            </label>
          )}
          <NuevaComanda comanda={comanda} ocupado={ocupado} mandar={mandar} />
          <Fallo>{fallo}</Fallo>
        </aside>
      </div>
    </>
  );
}

export function VerPedido() {
  const { id } = useParams();
  const { yo, catalogo } = useSesion();
  const { data: p, error, recargar } = useDatos<PedidoCompleto>(`/pedidos/${id}`);
  const { data: abiertos } = useDatos<Pedido[]>("/pedidos/abiertos");
  const comanda = useComanda();
  const { ocupado, fallo, ejecutar } = useAccion();
  if (!p) return <Fallo>{error}</Fallo>;

  if (p.status !== "open") {
    return (
      <>
        <Titulo extra={<Volver />}>{lugar(p)}</Titulo>
        {p.payment ? <Comprobante pedido={p} /> : <p className="vacio">Este pedido fue anulado.</p>}
      </>
    );
  }

  const libres = catalogo.tables.filter((t) => !abiertos?.some((o) => o.table_id === t.id));
  const actuar = (accion: () => Promise<unknown>) => ejecutar(async () => (await accion(), await recargar()));
  const anular = (i: Item) => {
    if (confirm(`¿Anular ${i.qty} ${i.name}?`)) actuar(() => enviar(`/items/${i.id}/anular`));
  };
  return (
    <>
      <Titulo extra={<Volver />}>{lugar(p)}</Titulo>
      <p className="bajada">
        Atiende {p.waiter}, {p.table_id !== null && `${plural(p.guests, "persona")}, `}
        {minutos(p.opened_at)} min
      </p>
      <div className="dos-columnas">
        <Selector comanda={comanda} />
        <aside className="papel">
          {comanda.lineas.length > 0 && (
            <>
              <h2>Agregar al pedido</h2>
              <NuevaComanda
                comanda={comanda}
                ocupado={ocupado}
                mandar={() => actuar(async () => (await enviar(`/pedidos/${id}/items`, { items: comanda.lineas }), comanda.vaciar()))}
              />
            </>
          )}
          <h2>Cuenta</h2>
          <Cuenta items={p.items} total={p.total} anular={anular} />
          {(yo.role === "caja" || yo.role === "dueno") && (
            <Link className="boton" to={`/caja?pedido=${p.id}`}>
              Ir a cobrar
            </Link>
          )}
          {p.table_id !== null && (
            <label className="campo">
              Cambiar de mesa
              <select value="" disabled={ocupado} onChange={(e) => actuar(() => enviar(`/pedidos/${id}/mesa`, { tableId: Number(e.target.value) }))}>
                <option value="" disabled>
                  Elegir mesa libre
                </option>
                {libres.map((t) => (
                  <option key={t.id} value={t.id}>
                    Mesa {t.name}, {t.seats} puestos
                  </option>
                ))}
              </select>
            </label>
          )}
          <Fallo>{fallo || error}</Fallo>
        </aside>
      </div>
    </>
  );
}
