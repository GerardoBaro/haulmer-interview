import { useState } from "react";
import { enviar, type ItemCocina, useDatos } from "../api.ts";
import { minutos, useIdioma } from "../idioma.tsx";

export function Cocina() {
  const { t } = useIdioma();
  const { data: items, error, recargar } = useDatos<ItemCocina[]>("/cocina");
  const [fallo, setFallo] = useState("");

  // Una comanda agrupa lo que una mesa envió al mismo tiempo.
  const comandas = Object.values(Object.groupBy(items ?? [], (i) => `${i.order_id}-${i.sent_at}`)) as ItemCocina[][];

  const listo = async (id: number) => {
    try {
      await enviar(`/cocina/${id}/listo`);
      setFallo("");
      await recargar();
    } catch (e) {
      setFallo((e as Error).message);
    }
  };

  return (
    <>
      <div className="titulo">
        <h1>{t("Cocina", "厨房")}</h1>
      </div>
      {(error || fallo) && <p role="alert">{error || fallo}</p>}
      {items && !items.length && <p className="vacio">{t("No hay platos pendientes.", "暂无待做菜品。")}</p>}
      <div className="comandas">
        {comandas.map((c) => {
          const primero = c[0]!;
          return (
            <article key={`${primero.order_id}-${primero.sent_at}`} className="papel comanda">
              <header>
                <h2>{t(`Mesa ${primero.table_name}`, `${primero.table_name} 号桌`)}</h2>
                <span>
                  {primero.waiter}, {minutos(primero.sent_at)} min
                </span>
              </header>
              <ul>
                {c.map((i) => (
                  <li key={i.id}>
                    <span className="cantidad">{i.qty}</span>
                    {/* En cocina el chino va siempre primero, sin importar el idioma elegido. */}
                    <span>
                      <b lang="zh-Hans">{i.name_zh}</b>
                      <small>{i.name_es}</small>
                      {i.note && <mark>{i.note}</mark>}
                    </span>
                    <button type="button" onClick={() => listo(i.id)} aria-label={t(`${i.name_es} listo`, `${i.name_zh}完成`)}>
                      {t("Listo", "完成")}
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </>
  );
}
