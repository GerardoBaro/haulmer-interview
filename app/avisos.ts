import { useState } from "react";
import { toast } from "@/components/ui/toast";
import { enviar, ErrorApi, type Hecho } from "./api.ts";

type Boton = { texto: string; alTocar: () => unknown };
type Tipo = "success" | "warning" | "error";

/** Muestra un aviso breve. Con botón dura más, para alcanzar a tocarlo. */
export function avisar(titulo: string, { tipo = "success", detalle, boton }: { tipo?: Tipo; detalle?: string; boton?: Boton } = {}) {
  const id = toast.add({
    title: titulo,
    description: detalle,
    type: tipo,
    timeout: boton ? 10_000 : 5000,
    priority: tipo === "success" ? "low" : "high",
    actionProps: boton && {
      children: boton.texto,
      onClick: () => {
        toast.close(id);
        boton.alTocar();
      },
    },
  });
}

/** Lo que el servidor rechaza es una advertencia; lo que falla es un error. */
const avisarFallo = (e: unknown) =>
  avisar((e as Error).message, { tipo: e instanceof ErrorApi && e.estado >= 400 && e.estado < 500 ? "warning" : "error" });

async function deshacer(accion: number) {
  try {
    await enviar(`/acciones/${accion}/deshacer`);
    avisar("Acción deshecha");
  } catch (e) {
    avisarFallo(e);
  }
}

/** Ejecuta una acción, la confirma con un aviso que permite deshacerla y evita el doble clic. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  /** Devuelve la respuesta, o null si falló. */
  const ejecutar = async <T extends Hecho>(accion: () => Promise<T>, hecho: string, boton?: (r: T) => Boton): Promise<T | null> => {
    setOcupado(true);
    try {
      const r = await accion();
      const { accion: id } = r;
      avisar(hecho, { boton: boton?.(r) ?? (id ? { texto: "Deshacer", alTocar: () => deshacer(id) } : undefined) });
      return r;
    } catch (e) {
      avisarFallo(e);
      return null;
    } finally {
      setOcupado(false);
    }
  };
  return { ocupado, ejecutar };
}
