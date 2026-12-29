import "@fontsource-variable/schibsted-grotesk";
import {
  BikeIcon,
  BookOpenIcon,
  ChartColumnIcon,
  ChefHatIcon,
  ClipboardListIcon,
  CreditCardIcon,
  type LucideIcon,
  PackageCheckIcon,
  PackageIcon,
  ReceiptTextIcon,
  ShoppingCartIcon,
  TrendingUpIcon,
  UtensilsIcon,
  WalletIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toast";
import { type InsumoInventario, useDatos } from "./api.ts";
import { avisar } from "./avisos.ts";
import { ControlDemo } from "./demo.tsx";
import "./estilos.css";
import { Caja } from "./pages/caja.tsx";
import { Carta } from "./pages/carta.tsx";
import { Cocina } from "./pages/cocina.tsx";
import { Compras, NuevaCompra, VerCompra } from "./pages/compras.tsx";
import { Delivery } from "./pages/delivery.tsx";
import { Inventario } from "./pages/inventario.tsx";
import { NuevoPedido, VerPedido } from "./pages/pedido.tsx";
import { Prediccion } from "./pages/prediccion.tsx";
import { Proveedor } from "./pages/proveedor.tsx";
import { Recepcion, Recepciones } from "./pages/recepcion.tsx";
import { Recetas } from "./pages/recetas.tsx";
import { Reportes } from "./pages/reportes.tsx";
import { Salon } from "./pages/salon.tsx";
import { Turno } from "./pages/turno.tsx";
import { Ventas } from "./pages/ventas.tsx";
import { PANTALLAS, ProveedorSesion, useSesion } from "./sesion.tsx";

const NOMBRES: Record<string, [string, LucideIcon]> = {
  "/reportes": ["Reportes", ChartColumnIcon],
  "/salon": ["Salón", UtensilsIcon],
  "/delivery": ["Delivery", BikeIcon],
  "/cocina": ["Cocina", ChefHatIcon],
  "/caja": ["Cobrar", CreditCardIcon],
  "/turno": ["Turno de caja", WalletIcon],
  "/ventas": ["Ventas", ReceiptTextIcon],
  "/compras": ["Compras", ShoppingCartIcon],
  "/recepcion": ["Recepción", PackageCheckIcon],
  "/inventario": ["Inventario", PackageIcon],
  "/prediccion": ["Predicción", TrendingUpIcon],
  "/recetas": ["Recetas", BookOpenIcon],
  "/carta": ["Carta", ClipboardListIcon],
};

/** Perecibles que ya deberían haberse contado. Avisa una vez al abrir. */
function usePorRevisar(activo: boolean) {
  const { data } = useDatos<InsumoInventario[]>(activo ? "/inventario" : null);
  const navegar = useNavigate();
  const avisado = useRef(false);
  const nombres = data?.filter((i) => i.check_due).map((i) => i.name) ?? [];
  const lista = nombres.join(", ");
  useEffect(() => {
    if (!lista || avisado.current) return;
    avisado.current = true;
    avisar("Perecibles por revisar", {
      tipo: "warning",
      detalle: lista,
      boton: { texto: "Ver", alTocar: () => navegar("/inventario") },
    });
  }, [lista, navegar]);
  return nombres.length;
}

function Menu() {
  const { yo } = useSesion();
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const rutas = PANTALLAS[yo.role];
  const porRevisar = usePorRevisar(rutas.includes("/inventario"));
  return (
    <Sidebar>
      <SidebarHeader className="px-4 pt-5">
        <strong className="text-xl">Jazmín Azul</strong>
      </SidebarHeader>
      <SidebarContent className="pb-60">
        <SidebarGroup>
          <nav aria-label="Pantallas">
            <SidebarMenu>
              {rutas.map((ruta) => {
                const [nombre, Icono] = NOMBRES[ruta]!;
                const activa = pathname === ruta || pathname.startsWith(`${ruta}/`);
                return (
                  <SidebarMenuItem key={ruta}>
                    <SidebarMenuButton
                      isActive={activa}
                      render={<Link to={ruta} aria-current={activa ? "page" : undefined} onClick={() => setOpenMobile(false)} />}
                    >
                      <Icono />
                      <span>{nombre}</span>
                    </SidebarMenuButton>
                    {ruta === "/inventario" && porRevisar > 0 && (
                      <SidebarMenuBadge title="Perecibles por revisar">{porRevisar}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function Marco() {
  return (
    <SidebarProvider>
      <Menu />
      <SidebarInset className="min-w-0">
        <div className="flex items-center gap-2 bg-sidebar px-2 py-1.5 text-sidebar-foreground md:hidden">
          <SidebarTrigger size="icon" />
          <strong className="text-lg">Jazmín Azul</strong>
        </div>
        <div className="w-full max-w-[1240px] px-4 pt-6 pb-24 md:px-8 md:pt-8">
          <Outlet />
        </div>
      </SidebarInset>
      <ControlDemo />
    </SidebarProvider>
  );
}

function Inicio() {
  return <Navigate to={PANTALLAS[useSesion().yo.role][0]!} replace />;
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Toaster>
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
          <Route path="delivery" element={<Delivery />} />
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
          <Route path="prediccion" element={<Prediccion />} />
          <Route path="recetas" element={<Recetas />} />
          <Route path="carta" element={<Carta />} />
          <Route path="*" element={<Inicio />} />
        </Route>
      </Routes>
    </Toaster>
  </BrowserRouter>,
);
