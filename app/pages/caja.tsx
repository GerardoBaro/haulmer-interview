import { useState } from "react";
import { enviar, type Item, type Mesa, useDatos } from "../api.ts";
import { Cuenta } from "../cuenta.tsx";
import { pesos } from "../formato.ts";

export function Caja() {
  const { data: mesas, error, recargar } = useDatos<Mesa[]>("/mesas");
  const [elegida, setElegida] = useState<number>();
  const [aviso, setAviso] = useState("");
  const abiertas = mesas?.filter((m) => m.order_id) ?? [];
  const mesa = abiertas.find((m) => m.id === elegida) ?? abiertas[0];

  return (
    <>
      <div className="titulo">
        <h1>Caja</h1>
      </div>
      {error && <p role="alert">{error}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {mesas && !mesa && <p className="vacio">No hay mesas por cobrar.</p>}
      {mesa && (
        <div className="dos-columnas">
          <ul className="por-cobrar">
            {abiertas.map((m) => (
              <li key={m.id}>
                <button type="button" aria-pressed={m.id === mesa.id} onClick={() => setElegida(m.id)}>
                  <span className="numero">{m.name}</span>
                  <span>
                    {m.waiter}
                    <small>{m.pending ? "En cocina" : "Lista para cobrar"}</small>
                  </span>
                  <span className="monto">{pesos(m.total)}</span>
                </button>
              </li>
            ))}
          </ul>
          <Cobro
            key={mesa.order_id}
            mesa={mesa}
            alCobrar={() => {
              setAviso(`Mesa ${mesa.name} pagada: ${pesos(mesa.total)}.`);
              setElegida(undefined);
              recargar();
            }}
          />
        </div>
      )}
    </>
  );
}

function Cobro({ mesa, alCobrar }: { mesa: Mesa; alCobrar: () => void }) {
  const { data: items } = useDatos<Item[]>(`/mesas/${mesa.id}/items`);
  const [cobrando, setCobrando] = useState(false);
  const [fallo, setFallo] = useState("");

  const cobrar = async (method: "card" | "cash") => {
    setCobrando(true);
    try {
      await enviar(`/pedidos/${mesa.order_id}/cobro`, { method });
      alCobrar();
    } catch (e) {
      setFallo((e as Error).message);
      setCobrando(false);
    }
  };
  const bloqueado = cobrando || mesa.pending > 0;

  return (
    <aside className="papel">
      <h2>{`Mesa ${mesa.name}`}</h2>
      {items && <Cuenta items={items} />}
      {mesa.pending > 0 && <p className="vacio">Se puede cobrar cuando cocina termine.</p>}
      <div className="acciones">
        <button type="button" className="principal" disabled={bloqueado} onClick={() => cobrar("card")}>
          Cobrar con tarjeta
        </button>
        <button type="button" disabled={bloqueado} onClick={() => cobrar("cash")}>
          Cobrar en efectivo
        </button>
      </div>
      {fallo && <p role="alert">{fallo}</p>}
    </aside>
  );
}
