import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { type Catalogo, leerDemo, type Persona, type Rol, useDatos } from "./api.ts";

/** Pantallas de cada rol. La primera es su inicio. Ordena la interfaz: sin login, no es un control de acceso. */
export const PANTALLAS: Record<Rol, string[]> = {
  garzon: ["/salon"],
  cocina: ["/cocina", "/recepcion", "/inventario", "/recetas", "/prediccion", "/carta"],
  caja: ["/caja", "/salon", "/delivery", "/turno", "/ventas"],
  dueno: [
    "/reportes",
    "/salon",
    "/delivery",
    "/cocina",
    "/caja",
    "/turno",
    "/ventas",
    "/compras",
    "/recepcion",
    "/inventario",
    "/prediccion",
    "/recetas",
    "/carta",
  ],
};
export const ROLES: Record<Rol, string> = { garzon: "Garzón", cocina: "Cocina", caja: "Caja", dueno: "Dueña" };

type Sesion = { yo: Persona; catalogo: Catalogo; cambiar: (id: number) => void; cargado: number | null };
const Contexto = createContext<Sesion | null>(null);

/** Antes de mostrar algo, espera a que existan los datos de ejemplo. */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [demo, setDemo] = useState<{ loaded_at: number | null }>();
  const [fallo, setFallo] = useState("");
  const { data: catalogo, error } = useDatos<Catalogo>("/catalogo");
  const [id, setId] = useState(() => Number(localStorage.getItem("persona")) || 6);
  useEffect(() => {
    leerDemo().then(setDemo, (e: Error) => setFallo(e.message));
  }, []);
  if (!catalogo || !demo) return <p className="p-8">{fallo || error || "Preparando los datos de ejemplo…"}</p>;
  const yo = catalogo.staff.find((s) => s.id === id) ?? catalogo.staff[0]!;
  const cambiar = (n: number) => {
    localStorage.setItem("persona", String(n));
    setId(n);
  };
  return <Contexto value={{ yo, catalogo, cambiar, cargado: demo.loaded_at }}>{children}</Contexto>;
}

export function useSesion() {
  const s = useContext(Contexto);
  if (!s) throw new Error("Falta ProveedorSesion");
  return s;
}
