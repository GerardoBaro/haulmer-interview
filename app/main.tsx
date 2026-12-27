import "@fontsource-variable/schibsted-grotesk";
import "./estilos.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes } from "react-router";
import { enviar } from "./api.ts";
import { Caja } from "./pages/caja.tsx";
import { Cocina } from "./pages/cocina.tsx";
import { Dueno } from "./pages/dueno.tsx";
import { Comanda, Mesas } from "./pages/garzon.tsx";

function Marco() {
  const [aviso, setAviso] = useState("");
  const reiniciar = async () => {
    if (!confirm("¿Borrar los pedidos y cargar los datos de ejemplo?")) return;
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
          Jazmín Azul
        </p>
        <nav aria-label="Pantallas">
          <NavLink to="/garzon">Garzón</NavLink>
          <NavLink to="/cocina">Cocina</NavLink>
          <NavLink to="/caja">Caja</NavLink>
          <NavLink to="/dueno">Dueño</NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer>
        <span>Prototipo con datos ficticios. Los cobros son simulados.</span>
        <button type="button" className="enlace" onClick={reiniciar}>
          Cargar datos de ejemplo
        </button>
        {aviso && <span role="alert">{aviso}</span>}
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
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
);
