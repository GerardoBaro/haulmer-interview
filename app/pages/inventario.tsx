import { type FormEvent, useState } from "react";
import { enviar, type InsumoInventario, type Movimiento, useAccion, useDatos } from "../api.ts";
import { Dialogo, Fallo, Titulo } from "../componentes.tsx";
import { aFecha, aHora, factor, leerDecimal, medida, pesos, plural, unidadGrande } from "../formato.ts";

type Accion = "perdida" | "conteo" | "historial";
const MOTIVOS = ["Se pudrió", "Venció", "Se rompió o derramó", "Error de preparación", "Otro"];

export function Inventario() {
  const { data, error, recargar } = useDatos<InsumoInventario[]>("/inventario");
  const [abierto, setAbierto] = useState<{ id: number; accion: Accion }>();
  const insumo = data?.find((i) => i.id === abierto?.id);
  const bajos = data?.filter((i) => i.stock < i.reserve).length ?? 0;
  const perdidas = data?.reduce((s, i) => s + i.loss_cost, 0) ?? 0;
  const cerrar = () => setAbierto(undefined);
  return (
    <>
      <Titulo>Inventario</Titulo>
      <Fallo>{error}</Fallo>
      {data && (
        <p className="bajada">
          {plural(bajos, "insumo")} bajo la reserva. Pérdidas registradas en 14 días: {pesos(perdidas)}.
        </p>
      )}
      <div className="tabla inventario">
        <table>
          <thead>
            <tr>
              <th>Insumo</th>
              <th className="monto">Queda</th>
              <th className="monto">Alcanza</th>
              <th className="monto">Reserva</th>
              <th className="monto">Viene</th>
              <th>Último conteo</th>
              <th>
                <span className="oculto">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {data?.map((i) => (
              <tr key={i.id}>
                <td>
                  {i.name}
                  {i.losses > 0 && (
                    <small className="pendiente">
                      {plural(i.losses, "pérdida")}, {pesos(i.loss_cost)}
                    </small>
                  )}
                </td>
                <td className={i.stock < i.reserve ? "monto falta" : "monto"}>{medida(i.stock, i.unit)}</td>
                <td className="monto">{i.days_left === null ? "—" : i.days_left < 1 ? "menos de 1 día" : plural(Math.floor(i.days_left), "día")}</td>
                <td className="monto">{medida(i.reserve, i.unit)}</td>
                <td className="monto">{i.incoming ? medida(i.incoming, i.unit) : "—"}</td>
                <td>{i.counted_at ? aFecha(i.counted_at) : "Nunca"}</td>
                <td className="acciones-fila">
                  {(
                    [
                      ["perdida", "Pérdida"],
                      ["conteo", "Contar"],
                      ["historial", "Historial"],
                    ] as const
                  ).map(([accion, nombre]) => (
                    <button key={accion} type="button" className="enlace" aria-label={`${nombre} de ${i.name}`} onClick={() => setAbierto({ id: i.id, accion })}>
                      {nombre}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {insumo && abierto?.accion === "historial" && <Historial i={insumo} cerrar={cerrar} />}
      {insumo && abierto && abierto.accion !== "historial" && (
        <Registrar
          i={insumo}
          perdida={abierto.accion === "perdida"}
          cerrar={cerrar}
          alGuardar={async () => {
            await recargar();
            cerrar();
          }}
        />
      )}
    </>
  );
}

function Registrar({ i, perdida, cerrar, alGuardar }: { i: InsumoInventario; perdida: boolean; cerrar: () => void; alGuardar: () => Promise<void> }) {
  const { ocupado, fallo, ejecutar } = useAccion();
  const grande = factor(i.unit);
  const [cantidad, setCantidad] = useState("");
  // Los envases chicos, como una lechuga, se registran más rápido por envase.
  const [por, setPor] = useState(perdida && i.pack_size < 1000 && i.unit !== "un" ? i.pack_size : grande);
  const [reason, setReason] = useState(MOTIVOS[0]!);
  const n = leerDecimal(cantidad);
  const base = n === null ? null : Math.round(n * por);
  const guardar = (e: FormEvent) => {
    e.preventDefault();
    ejecutar(async () => {
      await enviar(`/inventario/${i.id}/${perdida ? "perdida" : "conteo"}`, perdida ? { qty: base, reason } : { counted: base });
      await alGuardar();
    });
  };
  const diferencia = base === null ? 0 : base - i.stock;
  return (
    <Dialogo titulo={`${perdida ? "Pérdida" : "Conteo"} de ${i.name}`} cerrar={cerrar}>
      <form className="formulario" onSubmit={guardar}>
        <p>Según CoWorker quedan {medida(i.stock, i.unit)}.</p>
        <div className="en-linea">
          <label className="campo">
            {perdida ? "Cantidad" : "Contaste"}
            <input inputMode="decimal" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
          </label>
          <label className="campo ancho">
            Unidad
            <select value={por} onChange={(e) => setPor(Number(e.target.value))}>
              <option value={grande}>{unidadGrande(i.unit)}</option>
              {i.pack_size !== grande && <option value={i.pack_size}>{i.pack}</option>}
            </select>
          </label>
        </div>
        {perdida && (
          <label className="campo">
            Motivo
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {MOTIVOS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        )}
        {base !== null && (
          <p>
            {perdida
              ? `Son ${medida(base, i.unit)}, cerca de ${pesos(Math.round((base * i.price) / i.pack_size))}.`
              : diferencia === 0
                ? "Coincide con el inventario."
                : `${diferencia < 0 ? "Faltan" : "Sobran"} ${medida(Math.abs(diferencia), i.unit)} sin explicar.`}
          </p>
        )}
        <button className="principal" disabled={ocupado}>
          {perdida ? "Registrar pérdida" : "Guardar conteo"}
        </button>
        <Fallo>{fallo}</Fallo>
      </form>
    </Dialogo>
  );
}

function Historial({ i, cerrar }: { i: InsumoInventario; cerrar: () => void }) {
  const { data, error } = useDatos<Movimiento[]>(`/inventario/${i.id}`);
  const nombre = (m: Movimiento) => (m.kind === "use" ? m.dish : m.kind === "loss" ? `Pérdida: ${m.reason}` : m.reason);
  return (
    <Dialogo titulo={`Historial de ${i.name}`} cerrar={cerrar}>
      <Fallo>{error}</Fallo>
      <ul className="ranking">
        {data?.map((m) => (
          <li key={m.id}>
            <span>
              {nombre(m)}
              <small>
                {aFecha(m.created_at)}, {aHora(m.created_at)}
              </small>
            </span>
            <span className={m.kind === "loss" ? "monto falta" : "monto"}>
              {m.qty > 0 && "+"}
              {medida(m.qty, i.unit)}
            </span>
          </li>
        ))}
      </ul>
    </Dialogo>
  );
}
