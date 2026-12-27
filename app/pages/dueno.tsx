import { type Resumen, useDatos } from "../api.ts";
import { pesos, useIdioma } from "../idioma.tsx";

export function Dueno() {
  const { t, plato } = useIdioma();
  const { data: r, error } = useDatos<Resumen>("/resumen");
  const maximo = Math.max(1, ...(r?.dishes.map((d) => d.qty) ?? []));
  return (
    <>
      <div className="titulo">
        <h1>{t("Ventas de hoy", "今日营业")}</h1>
      </div>
      {error && <p role="alert">{error}</p>}
      {r && !r.orders && <p className="vacio">{t("Todavía no hay mesas pagadas hoy.", "今天还没有已付款的桌台。")}</p>}
      {r && r.orders > 0 && (
        <>
          <p className="resumen">
            <strong>{pesos(r.sales)}</strong>
            <span>
              {t(
                `en ${r.orders} ${r.orders === 1 ? "mesa" : "mesas"}, ${pesos(Math.round(r.sales / r.orders))} por mesa. Con tarjeta, ${pesos(r.card)}.`,
                `共 ${r.orders} 桌，平均每桌 ${pesos(Math.round(r.sales / r.orders))}。刷卡 ${pesos(r.card)}。`,
              )}
            </span>
          </p>
          <div className="dos-columnas">
            <section>
              <h2>{t("Platos vendidos", "菜品销量")}</h2>
              <ul className="ranking">
                {r.dishes.map((d) => (
                  <li key={d.name_es}>
                    <span>
                      {plato(d)[0]} <small>{plato(d)[1]}</small>
                    </span>
                    <span className="monto">{d.qty}</span>
                    <i style={{ width: `${(d.qty / maximo) * 100}%` }} />
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>{t("Por garzón", "按服务员")}</h2>
              <ul className="ranking">
                {r.waiters.map((w) => (
                  <li key={w.name}>
                    <span>
                      {w.name} <small>{t(`${w.orders} ${w.orders === 1 ? "mesa" : "mesas"}`, `${w.orders} 桌`)}</small>
                    </span>
                    <span className="monto">{pesos(w.sales)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  );
}
