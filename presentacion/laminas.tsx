import type { CSSProperties } from "react";
import type { Escena } from "./pasos.ts";

const orden = (i: number) => ({ "--i": i }) as CSSProperties;

type Papel = { titulo: string; origen: string; filas: [insumo: string, cantidad: string, precio: string, mal?: "cantidad" | "precio"][] };
const PAPELES: Papel[] = [
  { titulo: "Pedido", origen: "Por WhatsApp", filas: [["Pollo", "10 kg", "$4.200"], ["Arroz", "2 sacos", "$28.000"]] },
  { titulo: "Entrega", origen: "En la puerta de la cocina", filas: [["Pollo", "8 kg buenos", "", "cantidad"], ["Arroz", "2 sacos", ""]] },
  { titulo: "Factura", origen: "Del proveedor", filas: [["Pollo", "10 kg", "$4.200", "cantidad"], ["Arroz", "2 sacos", "$29.500", "precio"]] },
];

/** Los tres papeles de una compra. Parten vacíos, se llenan y al final muestran dónde no calzan. */
function Papeles({ fase }: { fase: string }) {
  return (
    <div className="papeles" data-fase={fase}>
      {PAPELES.map((p, i) => (
        <article key={p.titulo} style={orden(i)} data-final={p.titulo === "Factura" || undefined}>
          <h2>{p.titulo}</h2>
          <p>{p.origen}</p>
          <ul>
            {p.filas.map(([insumo, cantidad, precio, mal]) => (
              <li key={insumo}>
                <span>{insumo}</span>
                <b data-mal={mal === "cantidad" || undefined}>{cantidad}</b>
                {precio && <b data-mal={mal === "precio" || undefined}>{precio}</b>}
              </li>
            ))}
          </ul>
          <div className="duda">¿Viene el detalle por producto?</div>
        </article>
      ))}
      <p className="sobra">
        <strong>$11.400</strong> cobrados de más en este ejemplo
      </p>
    </div>
  );
}

export const CRITERIOS = ["Facilita el trabajo", "Vende más", "Ahorra tiempo", "Aporta al ecosistema"];
const OPCIONES: [nombre: string, puntos: number[]][] = [
  ["Carta impresa", [3, 1, 3, 1]],
  ["Garzón con máquina", [4, 3, 4, 5]],
  ["Turnos del personal", [3, 1, 3, 1]],
  ["Delivery propio", [3, 3, 3, 5]],
  ["Pedidos a proveedores", [5, 1, 4, 4]],
  ["Clientes frecuentes", [2, 4, 2, 3]],
  ["Restaurante en tu mano", [4, 2, 4, 2]],
  ["Reservas y espera", [3, 2, 3, 3]],
];
const ELEGIDAS: Record<number, [y: number, etiqueta: string, porque: string]> = {
  5: [44, "Me caso", "Conecta lo que se vende con lo que se compra."],
  2: [158, "Pololeo", "Cuando cobrar en la mesa sea habitual y haya acuerdo por las propinas."],
  3: [272, "Mato", "Es genérica y se queda dentro del local."],
};

function Matriz({ fase }: { fase: string }) {
  let resto = 0;
  return (
    <ol className="matriz" data-fase={fase}>
      {OPCIONES.map(([nombre, puntos], i) => {
        const elegida = ELEGIDAS[i + 1];
        const y = fase === "puntajes" ? 46 + i * 72 : elegida ? elegida[0] : 414 + resto++ * 44;
        return (
          <li key={nombre} style={{ ...orden(i), transform: `translateY(${y}px)` }} data-elegida={elegida?.[1]}>
            <span className="nombre">
              {i + 1}. {nombre}
            </span>
            <span className="barra">
              {puntos.map((n, c) => (
                <i key={CRITERIOS[c]} data-criterio={c} style={{ width: `${n * 5}%` }}>
                  {n}
                </i>
              ))}
            </span>
            <strong>{puntos.reduce((s, n) => s + n, 0)}</strong>
            {elegida && (
              <span className="porque">
                <b>{elegida[1]}.</b> {elegida[2]}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

const NODOS: [id: string, x: number, y: number, titulo: string, detalle: string, futuro?: true][] = [
  ["ventas", 70, 110, "Ventas", "Qué platos salen"],
  ["inventario", 400, 110, "Inventario", "Qué insumos quedan"],
  ["compras", 730, 110, "Compras", "Qué se pidió y qué llegó"],
  ["tuu", 70, 440, "TUU", "Lo que entró por ventas", true],
  ["andco", 400, 440, "AndCo.", "Pagar al proveedor", true],
  ["openfactura", 730, 440, "Openfactura", "Lo que cobraron"],
];
const LINEAS: [d: string, futuro?: true][] = [
  ["M310 170H400"],
  ["M640 170H730"],
  ["M850 440V230"],
  ["M190 230V440", true],
  ["M310 500H400", true],
  ["M730 500H640", true],
];

function Ecosistema({ fase }: { fase: string }) {
  return (
    <div className="ecosistema" data-fase={fase}>
      <div className="grupo">CoWorker</div>
      <svg viewBox="0 0 1040 660" aria-hidden="true">
        {LINEAS.map(([d, futuro], i) => (
          <g key={d} data-futuro={futuro} style={orden(i)}>
            <path d={d} />
            <circle r="8" style={{ offsetPath: `path("${d}")` }} />
          </g>
        ))}
      </svg>
      {NODOS.map(([id, x, y, titulo, detalle, futuro], i) => (
        <div key={id} className="nodo" data-futuro={futuro} style={{ ...orden(i), left: x, top: y }}>
          <strong>{titulo}</strong>
          <span>{detalle}</span>
        </div>
      ))}
    </div>
  );
}

function Piloto() {
  return (
    <dl className="piloto">
      <div>
        <dt>Uso</dt>
        <dd>
          <strong>70%</strong> de lo facturado se pidió por CoWorker, en la semana 8
          <span className="medida">
            <i style={{ width: "70%" }} />
          </span>
        </dd>
      </div>
      <div>
        <dt>Valor</dt>
        <dd>
          <strong>5 de 10</strong> restaurantes encuentran un cobro que no calza
          <span className="locales">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} style={orden(i)} data-si={i < 5 || undefined} />
            ))}
          </span>
        </dd>
      </div>
      <div>
        <dt>Retención</dt>
        <dd>
          <strong>90 días</strong> después, siguen más restaurantes con la función que sin ella
        </dd>
      </div>
    </dl>
  );
}

export function Lamina({ escena }: { escena: Extract<Escena, { lamina: string }> }) {
  if (escena.lamina === "papeles") return <Papeles fase={escena.fase} />;
  if (escena.lamina === "matriz") return <Matriz fase={escena.fase} />;
  if (escena.lamina === "ecosistema") return <Ecosistema fase={escena.fase} />;
  return <Piloto />;
}
