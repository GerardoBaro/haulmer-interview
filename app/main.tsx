import "@fontsource-variable/schibsted-grotesk";
import "./estilos.css";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from "react-router";
import { enviar, useAccion } from "./api.ts";
import { Fallo } from "./componentes.tsx";
import { Caja } from "./pages/caja.tsx";
import { Carta } from "./pages/carta.tsx";
import { Compras, NuevaCompra, VerCompra } from "./pages/compras.tsx";
import { Cocina } from "./pages/cocina.tsx";
import { Inventario } from "./pages/inventario.tsx";
import { NuevoPedido, VerPedido } from "./pages/pedido.tsx";
import { Proveedor } from "./pages/proveedor.tsx";
import { Recepcion, Recepciones } from "./pages/recepcion.tsx";
import { Reportes } from "./pages/reportes.tsx";
import { Salon } from "./pages/salon.tsx";
import { Turno } from "./pages/turno.tsx";
import { Ventas } from "./pages/ventas.tsx";
import { PANTALLAS, ProveedorSesion, ROLES, useSesion } from "./sesion.tsx";

const NOMBRES: Record<string, string> = {
  "/reportes": "Reportes",
  "/salon": "Salón",
  "/cocina": "Cocina",
  "/caja": "Cobrar",
  "/turno": "Turno de caja",
  "/ventas": "Ventas",
  "/compras": "Compras",
  "/recepcion": "Recepción",
  "/inventario": "Inventario",
  "/carta": "Carta",
};

function Marco() {
  const { yo, catalogo, cambiar } = useSesion();
  const navegar = useNavigate();
  const { ocupado, fallo, ejecutar } = useAccion();
  const reiniciar = () => {
    if (!confirm("¿Borrar pedidos, ventas, compras e inventario, y cargar los datos de ejemplo?")) return;
    ejecutar(() => enviar("/demo/reiniciar"));
  };
  return (
    <div className="marco">
      <aside className="lateral">
        <p className="local">Jazmín Azul</p>
        <nav aria-label="Pantallas">
          {PANTALLAS[yo.role].map((ruta) => (
            <NavLink key={ruta} to={ruta}>
              {NOMBRES[ruta]}
            </NavLink>
          ))}
        </nav>
        <label className="persona">
          Usando como
          <select
            value={yo.id}
            onChange={(e) => {
              const p = catalogo.staff.find((s) => s.id === Number(e.target.value))!;
              cambiar(p.id);
              navegar(PANTALLAS[p.role][0]!);
            }}
          >
            {catalogo.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({ROLES[s.role]})
              </option>
            ))}
          </select>
        </label>
        <div className="demo">
          <small>Prototipo con datos ficticios. Los cobros son simulados.</small>
          <button type="button" className="enlace" disabled={ocupado} onClick={reiniciar}>
            Cargar datos de ejemplo
          </button>
          <Fallo>{fallo}</Fallo>
        </div>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

function Inicio() {
  return <Navigate to={PANTALLAS[useSesion().yo.role][0]!} replace />;
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Routes>
      <Route path="p/:token" element={<Proveedor />} />
      <Route
        element={
          <ProveedorSesion>
            <Marco />
          </ProveedorSesion>
        }
      >
        <Route path="reportes" element={<Reportes />} />
        <Route path="salon" element={<Salon />} />
        <Route path="pedido/nuevo" element={<NuevoPedido />} />
        <Route path="pedido/:id" element={<VerPedido />} />
        <Route path="cocina" element={<Cocina />} />
        <Route path="caja" element={<Caja />} />
        <Route path="turno" element={<Turno />} />
        <Route path="ventas" element={<Ventas />} />
        <Route path="compras" element={<Compras />} />
        <Route path="compras/nueva/:id" element={<NuevaCompra />} />
        <Route path="compras/:id" element={<VerCompra />} />
        <Route path="recepcion" element={<Recepciones />} />
        <Route path="recepcion/:id" element={<Recepcion />} />
        <Route path="inventario" element={<Inventario />} />
        <Route path="carta" element={<Carta />} />
        <Route path="*" element={<Inicio />} />
      </Route>
    </Routes>
  </BrowserRouter>,
);
