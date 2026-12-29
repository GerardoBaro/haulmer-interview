# Caso práctico CoWorker

Análisis y prototipo de **pedidos a proveedores** para CoWorker (Haulmer). El restaurante arma el pedido, el proveedor lo confirma desde un enlace, cocina registra lo que llegó y CoWorker lo compara con la factura.

![Factura comparada con lo que llegó: $11.400 cobrados de más](docs/img/factura.png)

**Parte A, análisis en 2 páginas:** [PDF](docs/analisis.pdf) · [Markdown](docs/00-analisis.md)

## Cómo correr el proyecto

Requiere [Node 26](https://nodejs.org) o superior y [Bun](https://bun.sh).

```sh
bun install
bun run dev
```

Abre la dirección que muestra la terminal, normalmente `http://localhost:5173`. Todo corre en local, sin cuentas ni claves, y los datos de ejemplo se cargan solos.

El panel **Demo**, abajo a la izquierda, cambia de persona y reinicia los datos.

| Comando | Qué hace |
| --- | --- |
| `bun test` | Prueba la API y las reglas de negocio |
| `bun run typecheck` | Revisa los tipos |

La **presentación** está en `/presentacion/`, en la misma dirección. Avanza con las flechas y reinicia los datos de ejemplo al abrirla.

### Recorrido principal

1. Como **Sra. Chen**, entra a **Compras**, abre Distribuidora Central, sube el arroz a 2 sacos y envía el pedido.
2. Abre el enlace del aviso: es la página del **proveedor**. Confirma el pedido.
3. Como **Sr. Liang**, entra a **Recepción** y abre el pedido. Del pollo llegan 8 kg bien y 2 en mal estado.
4. Como **Sra. Chen**, abre el pedido en **Compras** y busca la factura. CoWorker muestra **$11.400** cobrados de más y prepara el reclamo.

## Actores

| Actor | Qué hace | Por qué está |
| --- | --- | --- |
| **Dueña** | Pide, acepta cambios y decide sobre la factura | Es quien compra |
| **Proveedor** | Confirma o cambia cantidad, precio y fecha, sin crear una cuenta | Sin su respuesta no hay con qué comparar la factura |
| **Cocina** | Recibe la mercadería, marca platos listos, registra pérdidas y cuenta | Sabe qué llegó y qué se usó |
| **Garzón y caja** | Toman pedidos, cobran y despachan delivery | Sus ventas alimentan el inventario y la compra sugerida |

<img src="docs/img/proveedor.png" alt="Página del proveedor en el teléfono" width="280">

**Qué es simulado:** la factura de Openfactura, el envío por WhatsApp, los cobros y Uber Direct. La página del proveedor funciona de verdad.

## Decisiones principales

| Decisión | Motivo |
| --- | --- |
| **El proveedor usa un enlace privado, sin cuenta** | No hay que convencerlo de registrarse. También se puede copiar el pedido como mensaje |
| **La primera versión tiene dos niveles** | Comprar con control ya sirve sin cargar recetas, que es lo que más cuesta |
| **CoWorker calcula y la dueña decide** | No envía pedidos, acepta cambios ni reclama facturas por su cuenta |
| **La sugerencia usa un promedio por día de la semana** | Se puede explicar en pantalla. Un modelo más complejo tendría que superarlo |
| **El inventario es la suma de sus movimientos** | Cada diferencia tiene una explicación: consumo, compra, pérdida o conteo |
| **Hay un POS alrededor del flujo** | El inventario baja con platos vendidos y cocinados, no con números escritos a mano |

**Límites:** no hay login, así que cambiar de persona cambia las pantallas, pero no controla el acceso. Las recetas se ven, pero no se editan. La lista de lo que falta está en [Decisiones](docs/03-decisiones.md#qué-se-construyó-y-qué-se-puede-mejorar).

## Uso de IA

Usé un agente de programación para investigar, escribir código, pruebas y documentos, y revisar las pantallas. Yo definí la opción, el alcance y el recorrido.

Tuve que corregir sobre todo el alcance, porque tendía a extenderse, el aviso al proveedor, que ahora lleva solo el enlace, y la interfaz, que pasó de componentes hechos a mano a shadcn/ui.

## Tiempo por etapa

| Etapa | Horas |
| --- | --- |
| Análisis: matriz y elección | 1,5 |
| Diseño del prototipo (qué construir y cómo) | 1 |
| Desarrollo del prototipo | 1 |
| README y preparación de la presentación | 0,5 |
| **Total** | **4** |

Tiempo mío; no incluye el trabajo autónomo del agente.

## Más detalle

| Documento | Contenido |
| --- | --- |
| [Arquitectura](docs/02-arquitectura.md) | Stack, estructura y reglas del código |
| [Decisiones](docs/03-decisiones.md) | Desarrollo completo del análisis, riesgos y mejoras |
| [Ecosistema de Haulmer](docs/01-ecosistema-haulmer.md) | Productos, competencia y restricciones, con fuentes |
| [Mercado de restaurantes](docs/04-mercado-restaurantes.md) | Cómo operan y compran, con nivel de confianza |
