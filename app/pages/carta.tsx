import { type FormEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { enviar, type Plato } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { Campo, Dialogo, Lista, Monto, Seccion, Titulo } from "../componentes.tsx";
import { leerMonto, pesos, plural } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

export function Carta() {
  const { yo, catalogo } = useSesion();
  const editable = yo.role === "dueno";
  const [editar, setEditar] = useState<Plato | "nuevo">();
  const categorias = [...new Set(catalogo.dishes.map((d) => d.category))];
  const agotados = catalogo.dishes.filter((d) => !d.available).length;
  return (
    <>
      <Titulo
        bajada={`${plural(catalogo.dishes.length, "plato")}, ${plural(agotados, "agotado")}`}
        extra={editable && <Button onClick={() => setEditar("nuevo")}>Agregar plato</Button>}
      >
        Carta
      </Titulo>
      {categorias.map((c) => (
        <Seccion key={c} titulo={c}>
          <ul>
            {catalogo.dishes
              .filter((d) => d.category === c)
              .map((d) => (
                <Fila key={d.id} plato={d} editar={editable ? () => setEditar(d) : undefined} />
              ))}
          </ul>
        </Seccion>
      ))}
      {editar && <Editar plato={editar === "nuevo" ? undefined : editar} categorias={categorias} cerrar={() => setEditar(undefined)} />}
    </>
  );
}

function Fila({ plato: d, editar }: { plato: Plato; editar?: () => void }) {
  const id = useId();
  const { ocupado, ejecutar } = useAccion();
  const alternar = (available: boolean) => ejecutar(() => enviar(`/platos/${d.id}`, { available }, "PATCH"), `${d.name}: ${available ? "disponible" : "agotado"}`);
  return (
    <li className="grid min-h-12 grid-cols-[1fr_auto_8rem] items-center gap-3 border-b md:gap-6">
      <span>{d.name}</span>
      {editar ? (
        <Button variant="link" onClick={editar} aria-label={`Cambiar precio de ${d.name}`}>
          {pesos(d.price)}
        </Button>
      ) : (
        <Monto>{pesos(d.price)}</Monto>
      )}
      <span className="flex items-center gap-2">
        <Switch id={id} checked={!!d.available} disabled={ocupado} onCheckedChange={alternar} aria-label={`${d.name} disponible`} />
        <Label htmlFor={id}>{d.available ? "Disponible" : "Agotado"}</Label>
      </span>
    </li>
  );
}

function Editar({ plato, categorias, cerrar }: { plato?: Plato; categorias: string[]; cerrar: () => void }) {
  const { ocupado, ejecutar } = useAccion();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categorias[0] ?? "");
  const [price, setPrice] = useState(plato ? String(plato.price) : "");
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const p = leerMonto(price) ?? 0;
    const r = await (plato
      ? ejecutar(() => enviar(`/platos/${plato.id}`, { price: p }, "PATCH"), `${plato.name}: ${pesos(p)}`)
      : ejecutar(() => enviar("/platos", { name, category, price: p }), `${name} agregado a la carta`));
    if (r) cerrar();
  };
  return (
    <Dialogo titulo={plato?.name ?? "Agregar plato"} cerrar={cerrar}>
      <form className="flex flex-col gap-4" onSubmit={guardar}>
        {!plato && (
          <>
            <Campo etiqueta="Nombre" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            <Lista etiqueta="Categoría" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categorias.map((c) => (
                <NativeSelectOption key={c}>{c}</NativeSelectOption>
              ))}
            </Lista>
          </>
        )}
        <Campo etiqueta="Precio con IVA" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
        <Button type="submit" disabled={ocupado}>
          Guardar
        </Button>
      </form>
    </Dialogo>
  );
}
