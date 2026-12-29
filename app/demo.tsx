import { ChevronDownIcon, FlaskConicalIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelectOption } from "@/components/ui/native-select";
import { enviar } from "./api.ts";
import { avisar, useAccion } from "./avisos.ts";
import { Detalle, Lista } from "./componentes.tsx";
import { aFecha } from "./formato.ts";
import { PANTALLAS, ROLES, useSesion } from "./sesion.tsx";

/** Control flotante de la demo: cambia de persona y reinicia los datos. No es parte del producto. */
export function ControlDemo() {
  const { yo, catalogo, cambiar, cargado } = useSesion();
  const navegar = useNavigate();
  const [abierto, setAbierto] = useState(() => innerWidth >= 768);
  const [confirmar, setConfirmar] = useState(false);
  const { ocupado, ejecutar } = useAccion();

  useEffect(() => {
    if (cargado && aFecha(cargado) === aFecha(Date.now())) return;
    avisar("Los datos de ejemplo no son de hoy", {
      tipo: "warning",
      detalle: "Reinícialos para ver un servicio en curso.",
      boton: { texto: "Reiniciar", alTocar: () => setConfirmar(true) },
    });
  }, [cargado]);

  const reiniciar = async () => {
    if (await ejecutar(() => enviar("/demo/reiniciar"), "Datos de ejemplo reiniciados")) setConfirmar(false);
  };
  return (
    <div className="fixed bottom-3 left-3 z-40">
      {abierto ? (
        <Card size="sm" className="w-54 shadow-lg">
          <CardHeader>
            <CardTitle>Demo</CardTitle>
            <CardAction>
              <Button variant="ghost" size="icon-xs" aria-label="Ocultar control de demo" onClick={() => setAbierto(false)}>
                <ChevronDownIcon />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Lista
              etiqueta="Usando como"
              value={yo.id}
              onChange={(e) => {
                const p = catalogo.staff.find((s) => s.id === Number(e.target.value))!;
                cambiar(p.id);
                navegar(PANTALLAS[p.role][0]!);
              }}
            >
              {catalogo.staff.map((s) => (
                <NativeSelectOption key={s.id} value={s.id}>
                  {s.name} ({ROLES[s.role]})
                </NativeSelectOption>
              ))}
            </Lista>
            <Button variant="outline" size="sm" onClick={() => setConfirmar(true)}>
              <RotateCcwIcon data-icon="inline-start" />
              Reiniciar datos
            </Button>
            <Detalle>Datos ficticios y cobros simulados.</Detalle>
          </CardContent>
        </Card>
      ) : (
        <Button variant="outline" className="shadow-lg" onClick={() => setAbierto(true)}>
          <FlaskConicalIcon data-icon="inline-start" />
          Demo
        </Button>
      )}
      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Reiniciar los datos de ejemplo?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borran pedidos, ventas, compras e inventario, y se cargan de nuevo. No se puede deshacer. La carta se mantiene.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction disabled={ocupado} onClick={reiniciar}>
              Reiniciar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
