import { useState } from "react";
import { enviar, type Item, type Mesa, useDatos } from "../api.ts";
import { Cuenta } from "../cuenta.tsx";
import { pesos, useIdioma } from "../idioma.tsx";

export function Caja() {
  const { t } = useIdioma();
  const { data: mesas, error, recargar } = useDatos<Mesa[]>("/mesas");
  const [elegida, setElegida] = useState<number>();
  const [aviso, setAviso] = useState("");
  const abiertas = mesas?.filter((m) => m.order_id) ?? [];
  const mesa = abiertas.find((m) => m.id === elegida) ?? abiertas[0];

  return (
    <>
      <div className="titulo">
        <h1>{t("Caja", "收银")}</h1>
      </div>
      {error && <p role="alert">{error}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {mesas && !mesa && <p className="vacio">{t("No hay mesas por cobrar.", "暂无待收款桌台。")}</p>}
      {mesa && (
        <div className="dos-columnas">
          <ul className="por-cobrar">
            {abiertas.map((m) => (
              <li key={m.id}>
                <button type="button" aria-pressed={m.id === mesa.id} onClick={() => setElegida(m.id)}>
                  <span className="numero">{m.name}</span>
                  <span>
                    {m.waiter}
                    <small>{m.pending ? t("En cocina", "制作中") : t("Lista para cobrar", "可收款")}</small>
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
              setAviso(t(`Mesa ${mesa.name} pagada: ${pesos(mesa.total)}.`, `${mesa.name} 号桌已付款：${pesos(mesa.total)}`));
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
  const { t } = useIdioma();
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
      <h2>{t(`Mesa ${mesa.name}`, `${mesa.name} 号桌`)}</h2>
      {items && <Cuenta items={items} />}
      {mesa.pending > 0 && <p className="vacio">{t("Se puede cobrar cuando cocina termine.", "厨房完成后方可收款。")}</p>}
      <div className="acciones">
        <button type="button" className="principal" disabled={bloqueado} onClick={() => cobrar("card")}>
          {t("Cobrar con tarjeta", "刷卡收款")}
        </button>
        <button type="button" disabled={bloqueado} onClick={() => cobrar("cash")}>
          {t("Cobrar en efectivo", "现金收款")}
        </button>
      </div>
      {fallo && <p role="alert">{fallo}</p>}
    </aside>
  );
}
