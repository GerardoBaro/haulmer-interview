import { type FormEvent, useState } from "react";
import { enviar, type Plato, useAccion } from "../api.ts";
import { Dialogo, Fallo, Titulo } from "../componentes.tsx";
import { leerMonto, pesos, plural } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

export function Carta() {
  const { yo, catalogo, recargar } = useSesion();
  const editable = yo.role === "dueno";
  const [editar, setEditar] = useState<Plato | "nuevo">();
  const { ocupado, fallo, ejecutar } = useAccion();
  const categorias = [...new Set(catalogo.dishes.map((d) => d.category))];
  const agotados = catalogo.dishes.filter((d) => !d.available).length;
  const alternar = (d: Plato) => ejecutar(async () => (await enviar(`/platos/${d.id}`, { available: !d.available }, "PATCH"), await recargar()));
  return (
    <>
      <Titulo
        extra={
          editable && (
            <button type="button" className="principal" onClick={() => setEditar("nuevo")}>
              Agregar plato
            </button>
          )
        }
      >
        Carta
      </Titulo>
      <p className="bajada">
        {plural(catalogo.dishes.length, "plato")}, {plural(agotados, "agotado")}
      </p>
      <Fallo>{fallo}</Fallo>
      {categorias.map((c) => (
        <section key={c} className="bloque">
          <h2>{c}</h2>
          <ul className="carta">
            {catalogo.dishes
              .filter((d) => d.category === c)
              .map((d) => (
                <li key={d.id}>
                  <span>{d.name}</span>
                  {editable ? (
                    <button type="button" className="enlace monto" onClick={() => setEditar(d)} aria-label={`Cambiar precio de ${d.name}`}>
                      {pesos(d.price)}
                    </button>
                  ) : (
                    <span className="monto">{pesos(d.price)}</span>
                  )}
                  <label className="disponible">
                    <input type="checkbox" checked={!!d.available} disabled={ocupado} onChange={() => alternar(d)} aria-label={`${d.name} disponible`} />
                    {d.available ? "Disponible" : "Agotado"}
                  </label>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {editar && <Editar plato={editar === "nuevo" ? undefined : editar} categorias={categorias} cerrar={() => setEditar(undefined)} />}
    </>
  );
}

function Editar({ plato, categorias, cerrar }: { plato?: Plato; categorias: string[]; cerrar: () => void }) {
  const { recargar } = useSesion();
  const { ocupado, fallo, ejecutar } = useAccion();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categorias[0] ?? "");
  const [price, setPrice] = useState(plato ? String(plato.price) : "");
  const guardar = (e: FormEvent) => {
    e.preventDefault();
    ejecutar(async () => {
      const p = leerMonto(price) ?? 0;
      await (plato ? enviar(`/platos/${plato.id}`, { price: p }, "PATCH") : enviar("/platos", { name, category, price: p }));
      await recargar();
      cerrar();
    });
  };
  return (
    <Dialogo titulo={plato?.name ?? "Agregar plato"} cerrar={cerrar}>
      <form className="formulario" onSubmit={guardar}>
        {!plato && (
          <>
            <label className="campo">
              Nombre
              <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="campo">
              Categoría
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {categorias.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <label className="campo">
          Precio con IVA
          <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <button className="principal" disabled={ocupado}>
          Guardar
        </button>
        <Fallo>{fallo}</Fallo>
      </form>
    </Dialogo>
  );
}
