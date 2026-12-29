import { type FormEvent, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { type Compra, type CompraResumen, enviar, useAccion, useDatos } from "../api.ts";
import { Contador } from "../compras.tsx";
import { Fallo, Titulo } from "../componentes.tsx";
import { envases, verFecha } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

export function Recepciones() {
  const { data, error } = useDatos<CompraResumen[]>("/compras");
  const pedidos = data?.filter((p) => p.status === "confirmed") ?? [];
  return (
    <>
      <Titulo>Recepción</Titulo>
      <Fallo>{error}</Fallo>
      {data && !pedidos.length && <p className="vacio">No hay pedidos confirmados por recibir.</p>}
      <ul className="filas">
        {pedidos.map((p) => (
          <li key={p.id}>
            <Link to={`/recepcion/${p.id}`}>
              <strong>{p.supplier}</strong>
              <span>Entrega {verFecha(p.delivery_date)}</span>
              <span>Pedido {p.id}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Recepcion() {
  const { id } = useParams();
  const { data: p, error } = useDatos<Compra>(`/compras/${id}`);
  if (!p) return <Fallo>{error}</Fallo>;
  return (
    <>
      <Titulo
        extra={
          <Link className="boton" to="/recepcion">
            Volver a recepción
          </Link>
        }
      >
        Recibir de {p.supplier}
      </Titulo>
      {p.status === "confirmed" ? <Formulario p={p} /> : <p className="vacio">Este pedido no está listo para recibir.</p>}
    </>
  );
}

function Formulario({ p }: { p: Compra }) {
  const { yo } = useSesion();
  const navegar = useNavigate();
  const { ocupado, fallo, ejecutar } = useAccion();
  const [lineas, setLineas] = useState(() => p.items.map((i) => ({ id: i.id, received: i.confirmed_qty ?? 0, rejected: 0 })));
  const cambiar = (id: number, c: { received?: number; rejected?: number }) => setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...c } : l)));
  const guardar = (e: FormEvent) => {
    e.preventDefault();
    ejecutar(async () => {
      await enviar(`/compras/${p.id}/recepcion`, { items: lineas });
      navegar(yo.role === "dueno" ? `/compras/${p.id}` : "/recepcion");
    });
  };
  return (
    <form onSubmit={guardar}>
      <p className="bajada">Corrige solo lo que sea distinto. Lo rechazado no entra al inventario.</p>
      <ul className="respuesta recibir">
        {p.items.map((i) => {
          const l = lineas.find((x) => x.id === i.id)!;
          return (
            <li key={i.id}>
              <span>
                <strong>{i.name}</strong>
                <small>
                  Confirmado: {envases(i.confirmed_qty ?? 0, i.pack)}
                </small>
              </span>
              <div className="campo">
                Llegó bien
                <Contador nombre={`${i.name} que llegó bien`} valor={l.received} cambiar={(received) => cambiar(i.id, { received })} />
              </div>
              <div className="campo">
                En mal estado
                <Contador nombre={`${i.name} en mal estado`} valor={l.rejected} cambiar={(rejected) => cambiar(i.id, { rejected })} />
              </div>
            </li>
          );
        })}
      </ul>
      <button className="principal" disabled={ocupado}>
        Guardar recepción
      </button>
      <Fallo>{fallo}</Fallo>
    </form>
  );
}
