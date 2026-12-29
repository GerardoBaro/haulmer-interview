import { type FormEvent, useState } from "react";
import { enviar, type EstadoCaja, type Turno as DatosTurno, useAccion, useDatos } from "../api.ts";
import { Fallo, Titulo } from "../componentes.tsx";
import { aFecha, aHora, leerMonto, pesos } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

const diferencia = (n: number) => (n === 0 ? "Cuadrada" : n < 0 ? `Faltan ${pesos(-n)}` : `Sobran ${pesos(n)}`);

export function Turno() {
  const { data, error, recargar } = useDatos<EstadoCaja>("/caja");
  return (
    <>
      <Titulo>Turno de caja</Titulo>
      <Fallo>{error}</Fallo>
      {data && (
        <>
          {data.actual ? <Abierta turno={data.actual} movimientos={data.movimientos} recargar={recargar} /> : <Abrir recargar={recargar} />}
          <section className="bloque">
            <h2>Cierres anteriores</h2>
            {data.cierres.length ? (
              <div className="tabla">
                <table>
                  <thead>
                    <tr>
                      <th>Cierre</th>
                      <th>Responsable</th>
                      <th className="monto">Tarjeta</th>
                      <th className="monto">Efectivo esperado</th>
                      <th className="monto">Contado</th>
                      <th>Resultado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.cierres.map((c) => (
                      <tr key={c.id}>
                        <td>
                          {aFecha(c.closed_at!)}, {aHora(c.closed_at!)}
                        </td>
                        <td>{c.staff}</td>
                        <td className="monto">{pesos(c.card)}</td>
                        <td className="monto">{pesos(c.expected)}</td>
                        <td className="monto">{pesos(c.counted_amount!)}</td>
                        <td className={c.counted_amount! < c.expected ? "falta" : undefined}>{diferencia(c.counted_amount! - c.expected)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="vacio">Todavía no hay cierres.</p>
            )}
          </section>
        </>
      )}
    </>
  );
}

function Abrir({ recargar }: { recargar: () => Promise<void> }) {
  const { yo } = useSesion();
  const [amount, setAmount] = useState("");
  const { ocupado, fallo, ejecutar } = useAccion();
  const abrir = (e: FormEvent) => {
    e.preventDefault();
    ejecutar(async () => (await enviar("/caja/abrir", { staffId: yo.id, amount: leerMonto(amount) }), await recargar()));
  };
  return (
    <form className="papel angosto" onSubmit={abrir}>
      <h2>La caja está cerrada</h2>
      <label className="campo">
        Efectivo inicial
        <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <button className="principal" disabled={ocupado}>
        Abrir caja
      </button>
      <Fallo>{fallo}</Fallo>
    </form>
  );
}

type PropsAbierta = { turno: DatosTurno; movimientos: EstadoCaja["movimientos"]; recargar: () => Promise<void> };

function Abierta({ turno, movimientos, recargar }: PropsAbierta) {
  const mov = useAccion();
  const cierre = useAccion();
  const [kind, setKind] = useState("out");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [contado, setContado] = useState("");
  const counted = leerMonto(contado);

  const registrar = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await mov.ejecutar(async () => (await enviar("/caja/movimiento", { kind, amount: leerMonto(amount), reason }), await recargar()));
    if (ok) {
      setAmount("");
      setReason("");
    }
  };
  const cerrar = (e: FormEvent) => {
    e.preventDefault();
    if (counted !== null && !confirm(`¿Cerrar la caja con ${pesos(counted)}? ${diferencia(counted - turno.expected)}.`)) return;
    cierre.ejecutar(async () => (await enviar("/caja/cerrar", { counted }), await recargar()));
  };

  return (
    <div className="dos-columnas">
      <div>
        <p className="bajada">
          Abierta por {turno.staff} a las {aHora(turno.opened_at)}
        </p>
        <dl className="arqueo">
          <dt>Efectivo inicial</dt>
          <dd>{pesos(turno.opening_amount)}</dd>
          <dt>Ventas en efectivo</dt>
          <dd>{pesos(turno.cash)}</dd>
          <dt>Ingresos y retiros</dt>
          <dd>{pesos(turno.movements)}</dd>
          <dt>Efectivo esperado</dt>
          <dd>
            <strong>{pesos(turno.expected)}</strong>
          </dd>
          <dt>Ventas con tarjeta</dt>
          <dd>{pesos(turno.card)}</dd>
        </dl>
        <section className="bloque">
          <h2>Ingresos y retiros</h2>
          <form className="en-linea" onSubmit={registrar}>
            <label className="campo">
              Tipo
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="out">Retiro</option>
                <option value="in">Ingreso</option>
              </select>
            </label>
            <label className="campo">
              Monto
              <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            <label className="campo ancho">
              Motivo
              <input value={reason} maxLength={80} onChange={(e) => setReason(e.target.value)} />
            </label>
            <button disabled={mov.ocupado}>Registrar</button>
          </form>
          <Fallo>{mov.fallo}</Fallo>
          <ul className="ranking">
            {movimientos.map((m) => (
              <li key={m.id}>
                <span>
                  {m.reason} <small>{aHora(m.created_at)}</small>
                </span>
                <span className="monto">{pesos(m.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <form className="papel" onSubmit={cerrar}>
        <h2>Cerrar caja</h2>
        <label className="campo">
          Efectivo contado
          <input inputMode="numeric" value={contado} onChange={(e) => setContado(e.target.value)} />
        </label>
        {counted !== null && (
          <p className="total">
            <span>Resultado</span>
            <strong>{diferencia(counted - turno.expected)}</strong>
          </p>
        )}
        <button className="principal" disabled={cierre.ocupado}>
          Cerrar caja
        </button>
        <Fallo>{cierre.fallo}</Fallo>
      </form>
    </div>
  );
}
