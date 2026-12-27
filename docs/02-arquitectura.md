# Arquitectura

**Estado: propuesta.** Falta confirmar la opción elegida y el stack. No hay código todavía.

## Estructura del repositorio

```text
.
├── README.md        # Entrega: cómo correrlo, actores, decisiones, IA y tiempos
├── docs/            # Investigación, análisis y arquitectura
├── server/          # API, reglas de negocio y base de datos
│   ├── src/
│   │   ├── domain/        # Reglas puras, sin HTTP ni SQL
│   │   ├── routes/        # Endpoints de Express
│   │   ├── integrations/  # Servicios externos simulados
│   │   └── db/            # Esquema, consultas y datos de prueba
│   └── test/
└── web/             # React: una vista por actor
```

`server/` y `web/` se crean cuando la elección esté cerrada.

## Stack propuesto

| Capa | Elección | Motivo |
| --- | --- | --- |
| Lenguaje | JavaScript | Es el que usa CoWorker, según su [aviso de empleo](https://www.takealuk.com/job_offers/full-stack-software-engineer-haulmer-chile) |
| API | Node.js y Express | Ídem |
| Interfaz | React con Vite | Ídem para React; Vite evita configuración |
| Base de datos | PostgreSQL mediante PGlite | Mismo SQL sin instalar un servidor ni Docker |
| Pruebas | `node:test` | Viene con Node.js |

PGlite es PostgreSQL ejecutado dentro del proceso de Node.js. Sirve para un prototipo local; en producción se usaría un servidor PostgreSQL.

## Principios

1. **Un solo comando para correrlo.** Quien evalúa no debería instalar nada aparte de Node.js.
2. **Integraciones detrás de una interfaz.** El servicio simulado y el real comparten contrato, así que se reemplazan sin tocar las reglas.
3. **El servidor decide.** Precios, totales y estados se calculan en la API, nunca en el navegador.
4. **Los avisos externos son idempotentes.** Un aviso repetido no duplica pedidos ni cobros.
5. **Dinero en enteros.** El peso chileno no usa decimales.
