import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { enviar, type Item, type Mesa, type Persona, type Plato, useDatos } from "../api.ts";
import { Cuenta } from "../cuenta.tsx";
import { minutos, pesos } from "../formato.ts";

type Catalogo = { staff: Persona[]; dishes: Plato[] };

/** Garzón activo en este dispositivo. El prototipo no tiene login. */
function useGarzon() {
  const [id, setId] = useState(() => Number(localStorage.getItem("garzon")) || 1);
  return [id, (n: number) => (localStorage.setItem("garzon", String(n)), setId(n))] as const;
}

export function Mesas() {
  const { data: mesas, error } = useDatos<Mesa[]>("/mesas");
  const { data: catalogo } = useDatos<Catalogo>("/catalogo");
  const [garzon, setGarzon] = useGarzon();
  return (
    <>
      <div className="titulo">
        <h1>Mesas</h1>
        <label>
          Atiende
          <select value={garzon} onChange={(e) => setGarzon(Number(e.target.value))}>
            {catalogo?.staff.filter((s) => s.role === "garzon").map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <ul className="mesas">
        {mesas?.map((m) => (
          <li key={m.id}>
            <Link to={`/garzon/mesa/${m.id}`} className={m.order_id ? "mesa ocupada" : "mesa"}>
              <span className="numero">{m.name}</span>
              {m.order_id ? (
                <span className="detalle">
                  <strong>{pesos(m.total)}</strong>
                  <span>
                    {m.waiter}, {minutos(m.opened_at!)} min
                  </span>
                  <span>{m.pending ? "En cocina" : "Todo listo"}</span>
                </span>
              ) : (
                <span className="detalle">
                  <span>Libre</span>
                  <span>{`${m.seats} personas`}</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Comanda() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { data: catalogo, error } = useDatos<Catalogo>("/catalogo");
  const { data: enviados } = useDatos<Item[]>(`/mesas/${id}/items`);
  const [garzon] = useGarzon();
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const [notas, setNotas] = useState<Record<number, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState("");

  const cambiar = (dish: number, delta: number) =>
    setCantidades((c) => ({ ...c, [dish]: Math.min(99, Math.max(0, (c[dish] ?? 0) + delta)) }));

  const elegidos = catalogo?.dishes.filter((d) => cantidades[d.id]) ?? [];
  const total = elegidos.reduce((s, d) => s + d.price * cantidades[d.id]!, 0);
  const categorias = [...new Set(catalogo?.dishes.map((d) => d.category))];

  const mandar = async () => {
    setEnviando(true);
    setFallo("");
    try {
      const items = elegidos.map((d) => ({ dishId: d.id, qty: cantidades[d.id], note: notas[d.id] }));
      await enviar(`/mesas/${id}/items`, { waiterId: garzon, items });
      navegar("/garzon");
    } catch (e) {
      setFallo((e as Error).message);
      setEnviando(false);
    }
  };

  return (
    <>
      <div className="titulo">
        <h1>{`Mesa ${id}`}</h1>
        <Link to="/garzon">Volver a mesas</Link>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="dos-columnas">
        <div>
          {categorias.map((cat) => {
            const platos = catalogo!.dishes.filter((d) => d.category === cat);
            return (
              <section key={cat} className="categoria">
                <h2>{cat}</h2>
                <ul>
                  {platos.map((d) => {
                    const n = cantidades[d.id] ?? 0;
                    return (
                      <li key={d.id} className="plato">
                        <span>{d.name}</span>
                        <span className="monto">{pesos(d.price)}</span>
                        <span className="contador">
                          <button type="button" disabled={!n} onClick={() => cambiar(d.id, -1)} aria-label={`Quitar ${d.name}`}>
                            −
                          </button>
                          <output>{n}</output>
                          <button type="button" onClick={() => cambiar(d.id, 1)} aria-label={`Agregar ${d.name}`}>
                            +
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        <aside className="papel">
          <h2>Nueva comanda</h2>
          {elegidos.length ? (
            <>
              <ul className="lineas">
                {elegidos.map((d) => (
                  <li key={d.id}>
                    <span className="cantidad">{cantidades[d.id]}</span>
                    <span>
                      {d.name}
                      <input
                        value={notas[d.id] ?? ""}
                        maxLength={120}
                        onChange={(e) => setNotas((n) => ({ ...n, [d.id]: e.target.value }))}
                        placeholder="Nota para cocina"
                        aria-label={`Nota para ${d.name}`}
                      />
                    </span>
                    <span className="monto">{pesos(d.price * cantidades[d.id]!)}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="principal" disabled={enviando} onClick={mandar}>
                Enviar a cocina {pesos(total)}
              </button>
            </>
          ) : (
            <p className="vacio">Agrega platos de la carta.</p>
          )}
          {fallo && <p role="alert">{fallo}</p>}
          {!!enviados?.length && (
            <>
              <h2>Ya enviado</h2>
              <Cuenta items={enviados} />
            </>
          )}
        </aside>
      </div>
    </>
  );
}
