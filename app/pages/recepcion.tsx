import { type FormEvent, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Field, FieldTitle } from "@/components/ui/field";
import { ItemGroup } from "@/components/ui/item";
import { type Compra, type CompraResumen, enviar, useDatos } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { BotonEnlace, Contador, Detalle, Fallo, FilaEnlace, Titulo, Vacio } from "../componentes.tsx";
import { envases, verFecha } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

export function Recepciones() {
  const { data, error } = useDatos<CompraResumen[]>("/compras");
  const pedidos = data?.filter((p) => p.status === "confirmed") ?? [];
  return (
    <>
      <Titulo>Recepción</Titulo>
      <Fallo>{error}</Fallo>
      {data && !pedidos.length && <Vacio>No hay pedidos confirmados por recibir.</Vacio>}
      <ItemGroup className="gap-2">
        {pedidos.map((p) => (
          <FilaEnlace key={p.id} to={`/recepcion/${p.id}`}>
            <strong>{p.supplier}</strong>
            <span>Entrega {verFecha(p.delivery_date)}</span>
            <span>Pedido {p.id}</span>
          </FilaEnlace>
        ))}
      </ItemGroup>
    </>
  );
}

export function Recepcion() {
  const { id } = useParams();
  const { data: p, error } = useDatos<Compra>(`/compras/${id}`);
  if (!p) return <Fallo>{error}</Fallo>;
  return (
    <>
      <Titulo extra={<BotonEnlace to="/recepcion">Volver a recepción</BotonEnlace>} bajada="Corrige solo lo que sea distinto. Lo rechazado no entra al inventario.">
        Recibir de {p.supplier}
      </Titulo>
      {p.status === "confirmed" ? <Formulario p={p} /> : <Vacio>Este pedido no está listo para recibir.</Vacio>}
    </>
  );
}

function Formulario({ p }: { p: Compra }) {
  const { yo } = useSesion();
  const navegar = useNavigate();
  const { ocupado, ejecutar } = useAccion();
  const [lineas, setLineas] = useState(() => p.items.map((i) => ({ id: i.id, received: i.confirmed_qty ?? 0, rejected: 0 })));
  const cambiar = (id: number, c: { received?: number; rejected?: number }) => setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...c } : l)));
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const r = await ejecutar(() => enviar(`/compras/${p.id}/recepcion`, { items: lineas }), `Recibido: ${p.supplier}`);
    if (r) navegar(yo.role === "dueno" ? `/compras/${p.id}` : "/recepcion");
  };
  return (
    <form className="flex max-w-3xl flex-col items-start gap-5" onSubmit={guardar}>
      <ul className="w-full">
        {p.items.map((i) => {
          const l = lineas.find((x) => x.id === i.id)!;
          return (
            <li key={i.id} className="grid grid-cols-2 items-center gap-x-6 gap-y-3 border-b py-3.5 md:grid-cols-[1fr_auto_auto]">
              <span className="col-span-2 md:col-span-1">
                <strong>{i.name}</strong>
                <Detalle>Confirmado: {envases(i.confirmed_qty ?? 0, i.pack)}</Detalle>
              </span>
              <Field>
                <FieldTitle>Llegó bien</FieldTitle>
                <Contador nombre={`${i.name} que llegó bien`} valor={l.received} cambiar={(received) => cambiar(i.id, { received })} />
              </Field>
              <Field>
                <FieldTitle>En mal estado</FieldTitle>
                <Contador nombre={`${i.name} en mal estado`} valor={l.rejected} cambiar={(rejected) => cambiar(i.id, { rejected })} />
              </Field>
            </li>
          );
        })}
      </ul>
      <Button type="submit" disabled={ocupado}>
        Guardar recepción
      </Button>
    </form>
  );
}
