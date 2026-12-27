import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

export type Idioma = "es" | "zh";
type Bilingue = { name_es: string; name_zh: string };

const Contexto = createContext<{ idioma: Idioma; setIdioma: (i: Idioma) => void }>({ idioma: "es", setIdioma: () => {} });

export function ProveedorIdioma({ children }: { children: ReactNode }) {
  const [idioma, setIdioma] = useState<Idioma>(() => (localStorage.getItem("idioma") === "zh" ? "zh" : "es"));
  useEffect(() => {
    localStorage.setItem("idioma", idioma);
    document.documentElement.lang = idioma === "zh" ? "zh-Hans" : "es-CL";
  }, [idioma]);
  return <Contexto value={{ idioma, setIdioma }}>{children}</Contexto>;
}

export function useIdioma() {
  const { idioma, setIdioma } = useContext(Contexto);
  return {
    idioma,
    setIdioma,
    t: (es: string, zh: string) => (idioma === "zh" ? zh : es),
    /** Nombre del plato en el idioma activo y, como apoyo, en el otro. */
    plato: (p: Bilingue) => (idioma === "zh" ? ([p.name_zh, p.name_es] as const) : ([p.name_es, p.name_zh] as const)),
  };
}

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
export const pesos = (n: number) => clp.format(n);
export const minutos = (desde: number) => Math.max(0, Math.floor((Date.now() - desde) / 60_000));
