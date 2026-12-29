import { createContext, type ReactNode, useContext, useState } from "react";
import { type Catalogo, type Persona, type Rol, useDatos } from "./api.ts";

/** Pantallas de cada rol. La primera es su inicio. Ordena la interfaz: sin login, no es un control de acceso. */
export const PANTALLAS: Record<Rol, string[]> = {
  garzon: ["/salon"],
  cocina: ["/cocina", "/recepcion", "/inventario", "/carta"],
  caja: ["/caja", "/salon", "/turno", "/ventas"],
  dueno: ["/reportes", "/salon", "/cocina", "/caja", "/turno", "/ventas", "/compras", "/recepcion", "/inventario", "/carta"],
};
export const ROLES: Record<Rol, string> = { garzon: "Garzón", cocina: "Cocina", caja: "Caja", dueno: "Dueña" };

type Sesion = { yo: Persona; catalogo: Catalogo; cambiar: (id: number) => void; recargar: () => Promise<void> };
const Contexto = createContext<Sesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const { data: catalogo, error, recargar } = useDatos<Catalogo>("/catalogo");
  const [id, setId] = useState(() => Number(localStorage.getItem("persona")) || 6);
  if (!catalogo) return <p className="cargando">{error || "Cargando…"}</p>;
  const yo = catalogo.staff.find((s) => s.id === id) ?? catalogo.staff[0]!;
  const cambiar = (n: number) => {
    localStorage.setItem("persona", String(n));
    setId(n);
  };
  return <Contexto value={{ yo, catalogo, cambiar, recargar }}>{children}</Contexto>;
}

export function useSesion() {
  const s = useContext(Contexto);
  if (!s) throw new Error("Falta ProveedorSesion");
  return s;
}
