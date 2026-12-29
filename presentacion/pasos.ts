import type { Accion, Marca } from "./actor.ts";
import type { Etapa } from "./datos.ts";

export type NombreMarco = "duena" | "cocina" | "proveedor";
/** Posición en el lienzo de 1040 × 660. `ancho` es el ancho de la pantalla que se simula dentro. */
export type Lugar = { x: number; y: number; w: number; h: number; ancho: number };
export type Escena =
  | { lamina: "papeles"; fase: "portada" | "problema" | "riesgo" }
  | { lamina: "matriz"; fase: "puntajes" | "eleccion" }
  | { lamina: "ecosistema"; fase: "hoy" | "despues" }
  | { lamina: "piloto"; fase: "metas" }
  | { marcos: Partial<Record<NombreMarco, Lugar & { ruta: string }>> };

export type Paso = {
  capitulo: number;
  titulo: string;
  texto: string;
  escena: Escena;
  portada?: boolean;
  /** Etapa de la compra que se necesita antes de actuar. */
  etapa?: Etapa;
  /** Si se viene del paso anterior ya terminado, sigue desde ahí en vez de rehacer los datos. */
  sigue?: boolean;
  actos?: Accion[];
  marcas?: Marca[];
  criterios?: boolean;
  /** Parte del flujo principal que se muestra: 0 pedir, 1 confirmar, 2 recibir, 3 comparar. */
  flujo?: number;
  porProbar?: string[];
};

export const CAPITULOS = ["Problema", "Elección", "Prototipo", "Pedidos a proveedores", "Haulmer", "Piloto"];
export const FLUJO = [
  ["Pedir", "Dueña"],
  ["Confirmar", "Proveedor"],
  ["Recibir", "Cocina"],
  ["Comparar", "Dueña"],
] as const;

const entera = (ruta: string) => ({ x: 0, y: 0, w: 1040, h: 660, ancho: 1040, ruta });
const mitad = (x: number, ruta: string) => ({ x, y: 0, w: 508, h: 660, ancho: 508, ruta });
const conTelefono = {
  duena: { x: 0, y: 0, w: 690, h: 660, ancho: 740, ruta: "/compras/:id" },
  proveedor: { x: 722, y: 0, w: 318, h: 660, ancho: 390, ruta: "/p/:token" },
};
const celda = (fila: number, columna: number) => `tbody tr:nth-child(${fila}) td:nth-child(${columna})`;

export const PASOS: Paso[] = [
  {
    capitulo: 0,
    portada: true,
    titulo: "Pedidos a proveedores",
    texto: "Caso práctico CoWorker. Gerardo Baro.",
    escena: { lamina: "papeles", fase: "portada" },
  },
  {
    capitulo: 0,
    titulo: "Lo pedido, lo que llega y lo cobrado no siempre calzan",
    texto: "Mi hipótesis: el dueño pide por WhatsApp, en un idioma que no es el suyo, y nadie compara la factura con lo que llegó.",
    escena: { lamina: "papeles", fase: "problema" },
  },
  {
    capitulo: 1,
    titulo: "Ocho opciones, cuatro criterios",
    texto: "Medí cuánto agrega cada una a lo que CoWorker ya hace.",
    escena: { lamina: "matriz", fase: "puntajes" },
    criterios: true,
  },
  {
    capitulo: 1,
    titulo: "Me caso con la 5, aunque la 2 sumó más",
    texto: "El sitio de CoWorker ya anuncia cobrar en la mesa, que es casi todo el valor de la 2. La 5 agrega algo que hoy no está.",
    escena: { lamina: "matriz", fase: "eleccion" },
    criterios: true,
  },
  {
    capitulo: 2,
    titulo: "Primero, un restaurante funcionando",
    texto: "Construí un POS alrededor de la idea: salón, delivery, cocina, caja y reportes, con las pantallas de cada rol.",
    escena: { marcos: { duena: entera("/reportes") } },
    etapa: "inicio",
    actos: [
      ["duena", "clic", "nav a", "Salón"],
      ["duena", "espera", 1300],
      ["duena", "clic", "nav a", "Delivery"],
      ["duena", "espera", 1300],
      ["duena", "clic", "nav a", "Cobrar"],
      ["duena", "espera", 900],
    ],
  },
  {
    capitulo: 2,
    titulo: "Cada plato listo descuenta sus insumos",
    texto: "A la izquierda, cocina. A la derecha, el inventario: baja según la receta de cada plato.",
    escena: { marcos: { cocina: mitad(0, "/cocina"), duena: mitad(532, "/inventario") } },
    etapa: "inicio",
    actos: [
      ["duena", "ver", "tbody tr", "Arroz", "instantaneo"],
      ["cocina", "clic", "button", "Todo listo"],
      ["duena", "cambio", `${celda(2, 2)}`],
    ],
    marcas: [{ marco: "duena", sel: celda(2, 2) }],
  },
  {
    capitulo: 2,
    titulo: "Con las ventas se predice qué va a faltar",
    texto: "Usa el promedio de cada día de la semana. Es simple a propósito: se puede explicar.",
    escena: { marcos: { duena: entera("/prediccion") } },
    etapa: "inicio",
    marcas: [
      { marco: "duena", sel: celda(1, 5) },
      { marco: "duena", sel: celda(4, 5) },
    ],
  },
  {
    capitulo: 3,
    flujo: 0,
    titulo: "CoWorker arma el pedido",
    texto: "Propone cuánto comprar y muestra el porqué: lo que se usará, más la reserva, menos lo que queda.",
    escena: { marcos: { duena: entera("/compras/nueva/1") } },
    etapa: "inicio",
    actos: [["duena", "camara", "h2", 1.2, "Pedido"]],
    marcas: [{ marco: "duena", sel: "li small", texto: "Se usarán" }],
  },
  {
    capitulo: 3,
    flujo: 0,
    titulo: "La dueña lo ajusta y lo envía",
    texto: "Sube el arroz a dos sacos. Al proveedor le llega un enlace privado por WhatsApp, que aquí está simulado.",
    escena: { marcos: { duena: entera("/compras/nueva/1") } },
    etapa: "inicio",
    actos: [
      ["duena", "clic", 'button[aria-label="Agregar Arroz"]'],
      ["duena", "espera", 500],
      ["duena", "clic", "button", "Enviar a Marcela"],
      ["duena", "camara", "section", 1.25, "Aviso a Marcela"],
    ],
    marcas: [{ marco: "duena", sel: 'a[href*="/p/"]' }],
  },
  {
    capitulo: 3,
    flujo: 1,
    titulo: "El proveedor confirma sin crear una cuenta",
    texto: "Abre el enlace en su teléfono y confirma, o cambia cantidad, precio y fecha. La dueña lo ve al instante.",
    escena: { marcos: conTelefono },
    etapa: "enviado",
    sigue: true,
    actos: [
      ["proveedor", "espera", 900],
      ["proveedor", "ver", "button", "Confirmar pedido"],
      ["proveedor", "clic", "button", "Confirmar pedido"],
      ["duena", "aparece", "h2", "Falta recibir"],
      ["proveedor", "ver", "h1"],
    ],
    marcas: [
      { marco: "duena", sel: celda(1, 3) },
      { marco: "duena", sel: celda(2, 3) },
      { marco: "proveedor", sel: "main > p", texto: "Pedido confirmado", ajustar: true },
    ],
  },
  {
    capitulo: 3,
    flujo: 2,
    titulo: "Cocina anota lo que llegó de verdad",
    texto: "Dos kilos de pollo vienen en mal estado. Se rechazan y no entran al inventario.",
    escena: { marcos: { cocina: entera("/recepcion/:id") } },
    etapa: "confirmado",
    sigue: true,
    actos: [
      ["cocina", "camara", "form li", 1.2, "Pollo"],
      ["cocina", "clic", 'button[aria-label="Quitar Pollo que llegó bien"]'],
      ["cocina", "clic", 'button[aria-label="Quitar Pollo que llegó bien"]'],
      ["cocina", "clic", 'button[aria-label="Agregar Pollo en mal estado"]'],
      ["cocina", "clic", 'button[aria-label="Agregar Pollo en mal estado"]'],
    ],
    marcas: [{ marco: "cocina", sel: "form li", texto: "Pollo" }],
  },
  {
    capitulo: 3,
    flujo: 3,
    titulo: "La factura se compara sola",
    texto: "Cobraron 10 kilos de pollo y llegaron 8 buenos. El arroz subió sin aviso. Son $11.400 de más.",
    escena: { marcos: { duena: entera("/compras/:id") } },
    etapa: "recibido",
    actos: [
      ["duena", "ver", "button", "Buscar factura"],
      ["duena", "clic", "button", "Buscar factura"],
      ["duena", "aparece", "strong", "$11.400"],
      ["duena", "ver", "h1", undefined, "instantaneo"],
    ],
    marcas: [
      { marco: "duena", sel: celda(1, 4), tono: "rojo" },
      { marco: "duena", sel: celda(1, 5), tono: "rojo" },
      { marco: "duena", sel: celda(2, 7), tono: "rojo" },
      { marco: "duena", sel: "strong", texto: "$11.400", tono: "rojo", ajustar: true },
    ],
  },
  {
    capitulo: 3,
    flujo: 3,
    titulo: "CoWorker prepara, la dueña decide",
    texto: "El reclamo queda escrito para copiarlo y enviarlo. Si se equivoca, puede deshacer.",
    escena: { marcos: { duena: entera("/compras/:id") } },
    etapa: "facturado",
    sigue: true,
    actos: [
      ["duena", "ver", "button", "Registrar reclamo"],
      ["duena", "espera", 1200],
      ["duena", "clic", "button", "Registrar reclamo"],
      ["duena", "aparece", '[data-slot="toast"]', "Reclamo registrado"],
      ["duena", "camara", '[data-slot="toast"]', 1.25, "Reclamo registrado"],
    ],
  },
  {
    capitulo: 4,
    titulo: "Un restaurante puede empezar sin cambiar su caja",
    texto: "Basta con pedir a sus proveedores de siempre. Openfactura, que ya es de Haulmer, trae lo que cobraron.",
    escena: { lamina: "ecosistema", fase: "hoy" },
  },
  {
    capitulo: 4,
    titulo: "Después, también el dinero",
    texto: "Con lo cobrado en TUU se podría pagar una factura aprobada desde AndCo. Es una propuesta: todavía no está construida.",
    escena: { lamina: "ecosistema", fase: "despues" },
  },
  {
    capitulo: 5,
    titulo: "Ocho semanas con diez restaurantes",
    texto: "Son metas mías, no datos del rubro. No hay evidencia directa de que esto atraiga restaurantes: el piloto debe probarlo.",
    escena: { lamina: "piloto", fase: "metas" },
  },
  {
    capitulo: 5,
    titulo: "Lo primero que probaría",
    texto: "Sin el detalle por producto, no hay comparación. Lo revisaría con facturas reales antes de construir.",
    escena: { lamina: "papeles", fase: "riesgo" },
    porProbar: ["Que Openfactura entregue el detalle", "Que el proveedor abra el enlace", "Que pedir aquí sea más rápido que por WhatsApp"],
  },
];
