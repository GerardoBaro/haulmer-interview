# Caso práctico CoWorker

Análisis y prototipo para el caso de Software Engineer en CoWorker (Haulmer).

**Estado:** investigación, elección y plataforma base listas. Nos casamos con la opción 5, pedidos a proveedores. Faltan construir esa función y el análisis final.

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

Abre la dirección que muestra la terminal y usa **Cargar datos de ejemplo**, en el menú. Todo corre en local, sin cuentas ni claves.

`bun test` prueba la API y `bun run typecheck` revisa los tipos.

## Actores incluidos

| Actor | Qué hace |
| --- | --- |
| Garzón | Ve el salón, abre mesas o pedidos para llevar, envía comandas, anula platos pendientes y cambia de mesa |
| Cocina | Ve las comandas por orden de llegada, marca lo que está listo y avisa qué platos se agotaron |
| Caja | Abre y cierra la caja, registra ingresos y retiros, cobra con tarjeta o efectivo (simulado) y revisa ventas |
| Dueña | Ve los reportes, administra la carta y puede entrar a todas las pantallas |

Se cambia de persona en **Usando como**. Eso ordena las pantallas de cada rol, pero no es un control de acceso: el prototipo no tiene login.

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
