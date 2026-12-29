# Caso práctico CoWorker

Análisis y prototipo para el caso de Software Engineer en CoWorker (Haulmer).

**Estado:** investigación, elección y prototipo listos. Nos casamos con la opción 5, pedidos a proveedores. Faltan el análisis final y la presentación.

## Documentos

| Documento | Contenido |
| --- | --- |
| [Ecosistema de Haulmer](docs/01-ecosistema-haulmer.md) | Productos, estrategia, competencia, restricciones e implicancias |
| [Mercado de restaurantes](docs/04-mercado-restaurantes.md) | Cómo operan y compran los restaurantes, con nivel de confianza |
| [Arquitectura](docs/02-arquitectura.md) | Stack y estructura del repositorio |
| [Decisiones](docs/03-decisiones.md) | Matriz, elección y supuestos de la Parte A |

## Cómo correr el proyecto

Requiere Node 26 y Bun.

```sh
bun install
bun run dev
```

Abre la dirección que muestra la terminal. Los datos de ejemplo se cargan solos la primera vez. Todo corre en local, sin cuentas ni claves.

El control flotante **Demo**, abajo a la izquierda, cambia de persona (**Usando como**) y reinicia los datos. Conviene reiniciarlos el día de la demo, para ver un servicio en curso.

### Recorrido principal

1. Como **Sra. Chen**, entra a **Compras**, abre Distribuidora Central, sube el arroz a 2 sacos y envía el pedido.
2. Abre el enlace del aviso: es la página del **proveedor**. Confirma el pedido.
3. Como **Sr. Liang**, entra a **Recepción**: del pollo llegan 8 kg bien y 2 en mal estado.
4. Como **Sra. Chen**, abre el pedido y busca la factura. CoWorker muestra **$11.400** cobrados de más y prepara el reclamo.

La factura de Openfactura y el envío por WhatsApp son simulados. La página del proveedor funciona de verdad.

### También se puede ver

- **Delivery**: pedidos con dirección, de cocina a la entrega, con reparto propio o Uber Direct (simulado).
- **Predicción**: platos e insumos esperados para 7 días, y cuánto se desvió la última semana.
- **Recetas**: insumos y costo por plato. Solo lectura.
- **Inventario**: avisa qué perecibles llevan demasiado tiempo sin contarse.
- **Deshacer**: las acciones del personal se confirman con un aviso y se pueden deshacer mientras nada posterior dependa de ellas. Un pedido ya enviado al proveedor se cancela.

`bun test` prueba la API y `bun run typecheck` revisa los tipos.

## Actores incluidos

| Actor | Qué hace |
| --- | --- |
| Garzón | Ve el salón, abre mesas o pedidos para llevar, envía comandas, anula platos pendientes y cambia de mesa |
| Cocina | Ve las comandas por orden de llegada, marca lo que está listo y avisa qué platos se agotaron. Recibe la mercadería, registra pérdidas y cuenta el inventario |
| Caja | Abre y cierra la caja, registra ingresos y retiros, cobra con tarjeta o efectivo (simulado), despacha delivery y revisa ventas |
| Proveedor | Abre un enlace privado, sin cuenta, y confirma o cambia cantidad, precio y fecha |
| Dueña | Pide a proveedores, acepta sus cambios y revisa facturas. Ve los reportes, administra la carta y puede entrar a todas las pantallas |

El proveedor entra por su enlace. Las demás personas se cambian en **Usando como**, en el control Demo. El cliente y el repartidor del delivery no tienen pantalla propia. Eso ordena las pantallas de cada rol, pero no es un control de acceso: el prototipo no tiene login.

## Decisiones principales

Pendiente.

## Uso de IA

Pendiente: en qué se usó y qué hubo que corregir.

## Tiempo por etapa

| Etapa | Tiempo |
| --- | --- |
| Análisis: matriz y elección | |
| Diseño del prototipo (qué construir y cómo) | |
| Desarrollo del prototipo | |
| README y preparación de la presentación | |
| **Total** | |
