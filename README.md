# Caso práctico CoWorker

Análisis y prototipo para el caso de Software Engineer en CoWorker (Haulmer).

**Estado:** investigación y plataforma base listas. Faltan la elección, el análisis y la función elegida.

## Documentos

| Documento | Contenido |
| --- | --- |
| [Ecosistema de Haulmer](docs/01-ecosistema-haulmer.md) | Productos, estrategia, competencia, restricciones e implicancias |
| [Arquitectura](docs/02-arquitectura.md) | Stack y estructura del repositorio |
| [Decisiones](docs/03-decisiones.md) | Matriz, elección y supuestos de la Parte A |

## Cómo correr el proyecto

Requiere Node 26 y Bun.

```sh
bun install
bun run dev
```

Abre la dirección que muestra la terminal y usa **Cargar datos de ejemplo**, al pie de la página. Todo corre en local, sin cuentas ni claves.

`bun test` prueba la API y `bun run typecheck` revisa los tipos.

## Actores incluidos

| Actor | Qué hace |
| --- | --- |
| Garzón | Toma el pedido de una mesa y lo envía a cocina |
| Cocina | Ve las comandas, con el plato en chino y español, y marca lo que está listo |
| Caja | Cobra la mesa con tarjeta o efectivo (simulado) |
| Dueño | Ve las ventas del día por plato y por garzón |

Son los actores de la plataforma base. La opción elegida puede sumar otros.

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
