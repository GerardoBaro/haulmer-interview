import "@fontsource-variable/schibsted-grotesk";
import "./estilos.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes } from "react-router";
import { enviar } from "./api.ts";
import { ProveedorIdioma, useIdioma } from "./idioma.tsx";
import { Caja } from "./pages/caja.tsx";
import { Cocina } from "./pages/cocina.tsx";
import { Dueno } from "./pages/dueno.tsx";
import { Comanda, Mesas } from "./pages/garzon.tsx";

function Marco() {
  const { t, idioma, setIdioma } = useIdioma();
  const [aviso, setAviso] = useState("");
  const reiniciar = async () => {
    if (!confirm(t("¿Borrar los pedidos y cargar los datos de ejemplo?", "清除订单并载入示例数据？"))) return;
    try {
      await enviar("/demo/reiniciar");
      location.reload();
    } catch (e) {
      setAviso((e as Error).message);
    }
  };
  return (
    <>
      <header className="barra">
        <p className="local">
          Jardín de Jade <span lang="zh-Hans">翠园</span>
        </p>
        <nav aria-label={t("Pantallas", "界面")}>
          <NavLink to="/garzon">{t("Garzón", "服务员")}</NavLink>
          <NavLink to="/cocina">{t("Cocina", "厨房")}</NavLink>
          <NavLink to="/caja">{t("Caja", "收银")}</NavLink>
          <NavLink to="/dueno">{t("Dueño", "老板")}</NavLink>
        </nav>
        <button type="button" className="idioma" lang={idioma === "es" ? "zh-Hans" : "es"} onClick={() => setIdioma(idioma === "es" ? "zh" : "es")}>
          {idioma === "es" ? "中文" : "Español"}
        </button>
      </header>
      <main>
        <Outlet />
      </main>
      <footer>
        <span>{t("Prototipo con datos ficticios. Los cobros son simulados.", "原型演示，数据为虚构，收款为模拟。")}</span>
        <button type="button" className="enlace" onClick={reiniciar}>
          {t("Cargar datos de ejemplo", "载入示例数据")}
        </button>
        {aviso && <span role="alert">{aviso}</span>}
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <ProveedorIdioma>
    <BrowserRouter>
      <Routes>
        <Route element={<Marco />}>
          <Route path="garzon" element={<Mesas />} />
          <Route path="garzon/mesa/:id" element={<Comanda />} />
          <Route path="cocina" element={<Cocina />} />
          <Route path="caja" element={<Caja />} />
          <Route path="dueno" element={<Dueno />} />
          <Route path="*" element={<Navigate to="/garzon" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </ProveedorIdioma>,
);
