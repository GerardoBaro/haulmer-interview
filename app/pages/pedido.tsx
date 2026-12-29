import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelectOption } from "@/components/ui/native-select";
import { enviar, type Hecho, type Item, type Pedido, type PedidoCompleto, useDatos } from "../api.ts";
import { useAccion } from "../avisos.ts";
import { BotonEnlace, Campo, Comprobante, Contador, Cuenta, Detalle, DosColumnas, Fallo, Lista, Monto, Opciones, Papel, Titulo, Vacio } from "../componentes.tsx";
import { lugar, minutos, pesos, plural } from "../formato.ts";
import { useSesion } from "../sesion.tsx";

const Volver = ({ delivery }: { delivery?: boolean }) =>
  delivery ? <BotonEnlace to="/delivery">Volver a delivery</BotonEnlace> : <BotonEnlace to="/salon">Volver al salón</BotonEnlace>;

type Linea = { dishId: number; qty: number; note: string };

function useComanda() {
  const { dishes } = useSesion().catalogo;
  const [lineas, setLineas] = useState<Linea[]>([]);
  return {
    lineas,
    total: lineas.reduce((s, l) => s + l.qty * (dishes.find((d) => d.id === l.dishId)?.price ?? 0), 0),
    vaciar: () => setLineas([]),
    anotar: (dishId: number, note: string) => setLineas((ls) => ls.map((l) => (l.dishId === dishId ? { ...l, note } : l))),
    fijar: (dishId: number, qty: number) =>
      setLineas((ls) =>
        ls.some((l) => l.dishId === dishId)
          ? ls.map((l) => (l.dishId === dishId ? { ...l, qty: Math.min(99, qty) } : l)).filter((l) => l.qty > 0)
          : [...ls, { dishId, qty, note: "" }],
      ),
  };
}
type Comanda = ReturnType<typeof useComanda>;

const TODO = "Todo";

function Selector({ comanda }: { comanda: Comanda }) {
  const { dishes } = useSesion().catalogo;
  const categorias = [TODO, ...new Set(dishes.map((d) => d.category))];
  const [categoria, setCategoria] = useState(TODO);
  const [busqueda, setBusqueda] = useState("");
  const simple = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const texto = simple(busqueda.trim());
  const visibles = dishes.filter((d) => (texto ? simple(d.name).includes(texto) : categoria === TODO || d.category === categoria));
  return (
    <div className="flex flex-col gap-3">
      <Input type="search" placeholder="Buscar plato" aria-label="Buscar plato" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      <Opciones
        etiqueta="Categorías"
        valor={texto ? null : categoria}
        opciones={categorias.map((c) => [c, c] as const)}
        cambiar={(c) => {
          setCategoria(c);
          setBusqueda("");
        }}
      />
      {!visibles.length && <Vacio>Ningún plato coincide con la búsqueda.</Vacio>}
      <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
        {visibles.map((d) => {
          const n = comanda.lineas.find((l) => l.dishId === d.id)?.qty ?? 0;
          return (
            <li key={d.id}>
              <Button
                variant="outline"
                className="h-full min-h-23 w-full flex-col items-stretch justify-between p-3 text-left whitespace-normal"
                disabled={!d.available}
                onClick={() => comanda.fijar(d.id, n + 1)}
              >
                <span>{d.name}</span>
                <span className="flex min-h-6 items-center justify-between font-normal text-muted-foreground">
                  {d.available ? pesos(d.price) : "Agotado"}
                  {n > 0 && <Badge>{n}</Badge>}
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function NuevaComanda({ comanda, ocupado, mandar }: { comanda: Comanda; ocupado: boolean; mandar: () => void }) {
  const { dishes } = useSesion().catalogo;
  if (!comanda.lineas.length) return <p className="text-muted-foreground">Toca un plato para agregarlo.</p>;
  return (
    <>
      <ul className="flex flex-col">
        {comanda.lineas.map((l) => {
          const d = dishes.find((x) => x.id === l.dishId);
          if (!d) return null;
          return (
            <li key={d.id} className="flex flex-col gap-2 border-b py-3">
              <span className="flex justify-between gap-2">
                {d.name}
                <Monto>{pesos(d.price * l.qty)}</Monto>
              </span>
              <span className="flex items-center gap-2">
                <Input
                  value={l.note}
                  maxLength={120}
                  placeholder="Nota"
                  aria-label={`Nota para cocina de ${d.name}`}
                  onChange={(e) => comanda.anotar(d.id, e.target.value)}
                />
                <Contador nombre={d.name} valor={l.qty} max={99} cambiar={(n) => comanda.fijar(d.id, n)} />
              </span>
            </li>
          );
        })}
      </ul>
      <Button disabled={ocupado} onClick={mandar}>
        Enviar a cocina, {pesos(comanda.total)}
      </Button>
    </>
  );
}

export function NuevoPedido() {
  const { yo, catalogo } = useSesion();
  const [params] = useSearchParams();
  const mesa = catalogo.tables.find((t) => t.id === Number(params.get("mesa")));
  const delivery = !mesa && params.get("tipo") === "delivery";
  const navegar = useNavigate();
  const comanda = useComanda();
  const { ocupado, ejecutar } = useAccion();
  const [customer, setCustomer] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [guests, setGuests] = useState(mesa ? Math.min(2, mesa.seats) : 1);
  const mandar = async () => {
    const cliente = mesa ? {} : delivery ? { customer, delivery, address, phone } : { customer };
    const body = { staffId: yo.id, tableId: mesa?.id ?? null, guests, items: comanda.lineas, ...cliente };
    const r = await ejecutar(() => enviar<Hecho & { id: number }>("/pedidos", body), "Pedido enviado a cocina");
    if (r) navegar(mesa ? "/salon" : delivery ? "/delivery" : `/pedido/${r.id}`);
  };
  return (
    <>
      <Titulo extra={<Volver delivery={delivery} />}>{mesa ? `Mesa ${mesa.name}` : delivery ? "Nuevo delivery" : "Para llevar"}</Titulo>
      <DosColumnas>
        <Selector comanda={comanda} />
        <Papel>
          <h2>Pedido nuevo</h2>
          {mesa ? (
            <Lista etiqueta="Personas" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
              {Array.from({ length: mesa.seats + 2 }, (_, i) => (
                <NativeSelectOption key={i} value={i + 1}>
                  {i + 1}
                </NativeSelectOption>
              ))}
            </Lista>
          ) : (
            <Campo etiqueta={delivery ? "Nombre del cliente" : "Nombre de quien retira"} value={customer} maxLength={60} onChange={(e) => setCustomer(e.target.value)} />
          )}
          {delivery && (
            <>
              <Campo etiqueta="Dirección" value={address} maxLength={120} onChange={(e) => setAddress(e.target.value)} />
              <Campo etiqueta="Teléfono" type="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
            </>
          )}
          <NuevaComanda comanda={comanda} ocupado={ocupado} mandar={mandar} />
        </Papel>
      </DosColumnas>
    </>
  );
}

export function VerPedido() {
  const { id } = useParams();
  const { yo, catalogo } = useSesion();
  const { data: p, error } = useDatos<PedidoCompleto>(`/pedidos/${id}`);
  const { data: abiertos } = useDatos<Pedido[]>("/pedidos/abiertos");
  const comanda = useComanda();
  const { ocupado, ejecutar } = useAccion();
  if (!p) {
    return error ? (
      <>
        <Fallo>{error}</Fallo>
        <Volver />
      </>
    ) : null;
  }

  if (p.status !== "open") {
    return (
      <>
        <Titulo extra={<Volver delivery={!!p.address} />}>{lugar(p)}</Titulo>
        {p.payment ? <Comprobante pedido={p} /> : <Vacio>Este pedido fue anulado.</Vacio>}
      </>
    );
  }

  const libres = catalogo.tables.filter((t) => !abiertos?.some((o) => o.table_id === t.id));
  const anular = (i: Item) => ejecutar(() => enviar(`/items/${i.id}/anular`), `${i.qty} ${i.name} anulado`);
  const agregar = async () => {
    if (await ejecutar(() => enviar(`/pedidos/${id}/items`, { items: comanda.lineas }), "Platos enviados a cocina")) comanda.vaciar();
  };
  const cambiarMesa = (tableId: number) => ejecutar(() => enviar(`/pedidos/${id}/mesa`, { tableId }), `Pedido en la mesa ${catalogo.tables.find((t) => t.id === tableId)?.name}`);
  return (
    <>
      <Titulo
        extra={<Volver delivery={!!p.address} />}
        bajada={
          <>
            Atiende {p.waiter}, {p.table_id !== null && `${plural(p.guests, "persona")}, `}
            {minutos(p.opened_at)} min
          </>
        }
      >
        {lugar(p)}
      </Titulo>
      <Fallo>{error}</Fallo>
      <DosColumnas>
        <Selector comanda={comanda} />
        <Papel>
          {p.address && (
            <Detalle>
              {p.address}. {p.phone}
            </Detalle>
          )}
          {comanda.lineas.length > 0 && (
            <>
              <h2>Agregar al pedido</h2>
              <NuevaComanda comanda={comanda} ocupado={ocupado} mandar={agregar} />
            </>
          )}
          <h2>Cuenta</h2>
          <Cuenta items={p.items} total={p.total} anular={anular} />
          {(yo.role === "caja" || yo.role === "dueno") && <BotonEnlace to={`/caja?pedido=${p.id}`}>Ir a cobrar</BotonEnlace>}
          {p.table_id !== null && (
            <Lista etiqueta="Cambiar de mesa" value="" disabled={ocupado} onChange={(e) => cambiarMesa(Number(e.target.value))}>
              <NativeSelectOption value="" disabled>
                Elegir mesa libre
              </NativeSelectOption>
              {libres.map((t) => (
                <NativeSelectOption key={t.id} value={t.id}>
                  Mesa {t.name}, {t.seats} puestos
                </NativeSelectOption>
              ))}
            </Lista>
          )}
        </Papel>
      </DosColumnas>
    </>
  );
}
