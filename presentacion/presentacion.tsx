import { MaximizeIcon } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type Camara, espera, Marco } from "./actor.ts";
import { prepararDatos, ultimaCompra } from "./datos.ts";
import { CRITERIOS, Lamina } from "./laminas.tsx";
import { CAPITULOS, FLUJO, type Lugar, type NombreMarco, PASOS } from "./pasos.ts";

const LIENZO = { w: 1040, h: 660 };
const MARCOS: NombreMarco[] = ["duena", "cocina", "proveedor"];
const TITULOS: Record<NombreMarco, string> = { duena: "Pantalla de la dueña", cocina: "Pantalla de cocina", proveedor: "Teléfono del proveedor" };
/** Dónde espera cada marco mientras no se usa. El teléfono entra desde la derecha. */
const FUERA: Record<NombreMarco, Lugar> = {
  duena: { x: 0, y: 0, w: 1040, h: 660, ancho: 1040 },
  cocina: { x: 0, y: 0, w: 1040, h: 660, ancho: 1040 },
  proveedor: { x: 860, y: 0, w: 318, h: 660, ancho: 390 },
};

const leerPaso = () => Math.min(PASOS.length, Math.max(1, Number(location.hash.slice(1)) || 1)) - 1;
const enPaso = (i: number) => {
  const { escena } = PASOS[i]!;
  return "marcos" in escena ? escena.marcos : {};
};

/** Encuadre que acerca un elemento sin mostrar nada fuera de la pantalla. */
function encuadre(c: Camara | undefined, l: Lugar): string {
  const base = l.w / l.ancho;
  if (!c) return `scale(${base})`;
  const zoom = base * c.zoom;
  const lugar = (inicio: number, largo: number, visible: number) => Math.min(0, Math.max(visible - visible * c.zoom, visible / 2 - (inicio + largo / 2) * zoom));
  return `translate(${lugar(c.rect.left, c.rect.width, l.w)}px, ${lugar(c.rect.top, c.rect.height, l.h)}px) scale(${zoom})`;
}

function pantallaCompleta() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
}

export function Presentacion() {
  const [indice, setIndice] = useState(leerPaso);
  const [marcos, setMarcos] = useState<Record<NombreMarco, Marco>>();
  const [camara, setCamara] = useState<{ marco: NombreMarco; c: Camara }>();
  const [escala, setEscala] = useState(0.1);
  const [fallo, setFallo] = useState("");
  const iframes = useRef<Partial<Record<NombreMarco, HTMLIFrameElement>>>({});
  const visor = useRef<HTMLDivElement>(null);
  const ultimo = useRef({ indice: -1, hecho: false });
  // Preparar datos toma varias llamadas: un paso no parte hasta que el anterior deje de escribir.
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const paso = PASOS[indice]!;

  const tecla = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    const mover = (n: number) => setIndice((i) => Math.min(PASOS.length - 1, Math.max(0, i + n)));
    if (["ArrowRight", "PageDown", " "].includes(e.key)) mover(1);
    else if (["ArrowLeft", "PageUp"].includes(e.key)) mover(-1);
    else if (e.key.toLowerCase() === "f") pantallaCompleta();
    else return false;
    return true;
  };

  useEffect(() => {
    const oir = (e: KeyboardEvent) => {
      if (tecla(e)) e.preventDefault();
    };
    const irAlHash = () => setIndice(leerPaso());
    addEventListener("keydown", oir);
    addEventListener("hashchange", irAlHash);
    const medir = new ResizeObserver(([e]) => setEscala(Math.min(e!.contentRect.width / LIENZO.w, e!.contentRect.height / LIENZO.h)));
    medir.observe(visor.current!);
    return () => {
      removeEventListener("keydown", oir);
      removeEventListener("hashchange", irAlHash);
      medir.disconnect();
    };
  }, []);

  // Carga las tres pantallas una sola vez. La persona se lee al abrir, así que la dueña y cocina cargan por turno.
  useEffect(() => {
    const cargar = async (nombre: NombreMarco, ruta: string, persona?: number) => {
      const antes = localStorage.getItem("persona");
      if (persona) localStorage.setItem("persona", String(persona));
      const iframe = iframes.current[nombre]!;
      iframe.src = ruta;
      await new Promise((r) => iframe.addEventListener("load", r, { once: true }));
      const m = new Marco(iframe, tecla);
      const lista = await m.hasta("h1", undefined, () => true, 20_000);
      if (persona) {
        if (antes === null) localStorage.removeItem("persona");
        else localStorage.setItem("persona", antes);
      }
      if (!lista) throw new Error(ruta);
      return m;
    };
    const partir = async () => {
      await prepararDatos("enviado");
      const { token } = await ultimaCompra();
      const duena = await cargar("duena", "/carta", 6);
      const cocina = await cargar("cocina", "/carta", 4);
      setMarcos({ duena, cocina, proveedor: await cargar("proveedor", `/p/${token}`) });
    };
    partir().catch(() => setFallo("El prototipo no respondió. Revisa que siga corriendo y recarga la página."));
  }, []);

  useEffect(() => {
    history.replaceState(null, "", `#${indice + 1}`);
  }, [indice]);

  // Lleva las pantallas al paso actual y ejecuta sus acciones.
  useEffect(() => {
    if (!marcos) return;
    let activo = true;
    const vigente = () => activo;
    const previo = ultimo.current;
    const continua = !!paso.sigue && previo.indice === indice - 1 && previo.hecho;
    ultimo.current = { indice, hecho: false };
    setCamara(undefined);
    for (const m of MARCOS) marcos[m].limpiar();

    const mostrar = async () => {
      if (!vigente()) return;
      const usados = Object.entries(enPaso(indice)) as [NombreMarco, Lugar & { ruta: string }][];
      for (const m of MARCOS) marcos[m].avisos(false);
      if (usados.length) {
        if (!continua) await prepararDatos(paso.etapa ?? "inicio");
        const compra = await ultimaCompra();
        for (const [m, { ruta }] of usados) await marcos[m].abrir(ruta.replace(":id", String(compra.id)).replace(":token", compra.token), !continua);
      }
    };
    const correr = async () => {
      const turno = cola.current.then(mostrar);
      cola.current = turno.catch(() => {});
      await turno;
      const usados = Object.keys(enPaso(indice)) as NombreMarco[];
      for (const m of usados) await marcos[m].hasta("main h1", undefined, vigente);
      if (!usados.length) return;
      await espera(900);
      if (!vigente()) return;
      for (const m of usados) marcos[m].avisos(true);
      for (const a of paso.actos ?? []) {
        if (!(await marcos[a[0]].actuar(a, vigente, (c) => setCamara({ marco: a[0], c })))) return;
      }
      for (const m of usados) marcos[m].marcar(paso.marcas?.filter((x) => x.marco === m) ?? []);
      ultimo.current.hecho = true;
    };
    correr().catch(() => vigente() && setFallo("El prototipo no respondió. Vuelve un paso y avanza de nuevo."));
    return () => {
      activo = false;
      setFallo("");
    };
  }, [marcos, indice, paso]);

  return (
    <div className="mazo">
      <header>CoWorker, caso práctico</header>
      <main aria-live="polite" data-portada={paso.portada}>
        <div key={indice}>
          <h1>{paso.titulo}</h1>
          <p>{fallo || paso.texto}</p>
          {paso.porProbar && (
            <div className="probar">
              <h2>Por comprobar</h2>
              <ul>
                {paso.porProbar.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {paso.criterios && (
          <ul className="leyenda">
            {CRITERIOS.map((c, i) => (
              <li key={c} data-activo="">
                <i data-criterio={i} />
                {c}
              </li>
            ))}
          </ul>
        )}
        {paso.flujo !== undefined && (
          <ol className="leyenda">
            {FLUJO.map(([nombre, quien], i) => (
              <li key={nombre} data-activo={i === paso.flujo ? "" : undefined} data-hecho={i < paso.flujo! ? "" : undefined}>
                <i />
                {nombre} <span>{quien}</span>
              </li>
            ))}
          </ol>
        )}
      </main>
      <div ref={visor} className="visor">
        <div className="espacio" style={{ width: LIENZO.w * escala, height: LIENZO.h * escala }}>
          <div className="lienzo" style={{ transform: `scale(${escala})` }}>
            {MARCOS.map((m) => {
              const lugar = enPaso(indice)[m];
              const l = lugar ?? FUERA[m];
              const estilo: CSSProperties = { left: l.x, top: l.y, width: l.w, height: l.h };
              return (
                <div key={m} className="ventana" data-visible={lugar && marcos ? "" : undefined} style={estilo} inert={!lugar}>
                  <iframe
                    ref={(e) => {
                      iframes.current[m] = e ?? undefined;
                    }}
                    title={TITULOS[m]}
                    style={{ width: l.ancho, height: (l.h * l.ancho) / l.w, transform: encuadre(camara?.marco === m ? camara.c : undefined, l) }}
                  />
                </div>
              );
            })}
            {"lamina" in paso.escena && (
              <div key={paso.escena.lamina} className="ventana lamina" data-visible="">
                <Lamina escena={paso.escena} />
              </div>
            )}
          </div>
        </div>
      </div>
      <footer>
        <div className="avance" role="img" aria-label={`${CAPITULOS[paso.capitulo]}, paso ${indice + 1} de ${PASOS.length}`}>
          {CAPITULOS.map((nombre, c) => (
            <div key={nombre} data-activo={paso.capitulo === c ? "" : undefined} style={{ flexGrow: PASOS.filter((p) => p.capitulo === c).length }}>
              <span>{nombre}</span>
              <div>
                {PASOS.map((p, i) => p.capitulo === c && <i key={p.titulo} data-hecho={i <= indice ? "" : undefined} data-ahora={i === indice ? "" : undefined} />)}
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          aria-label="Pantalla completa"
          title="Pantalla completa (F)"
          onClick={(e) => {
            e.currentTarget.blur();
            pantallaCompleta();
          }}
        >
          <MaximizeIcon />
        </button>
      </footer>
    </div>
  );
}
