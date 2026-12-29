# Arquitectura

El stack está decidido y la plataforma base está construida: salón, pedidos para llevar, cocina, cobro, turno de caja, ventas, carta y reportes. La función de la opción elegida se agrega encima.

## Stack

| Capa | Elección |
| --- | --- |
| Interfaz | React con React Router |
| API | Hono sobre Cloudflare Workers |
| Base de datos | D1 (SQLite), en local |
| Herramientas | TypeScript, Bun, Vite y la CLI `cf` |

Es el stack que ya uso en otros proyectos. CoWorker usa React con Express y PostgreSQL, según su [aviso de empleo](https://www.takealuk.com/job_offers/full-stack-software-engineer-haulmer-chile). El caso deja el stack a libre elección.

El prototipo corre en local con `cf dev`. No requiere deploy.

## Estructura

```text
.
├── README.md
├── docs/                  # Investigación, arquitectura y decisiones
├── presentacion/
│   └── index.html         # Presentación de la Parte C, en un solo archivo
├── app/                   # Interfaz en React
├── server/                # API y reglas de negocio
├── migrations/            # Esquema y datos de prueba de D1
├── tests/                 # Pruebas de la API
├── cloudflare.config.ts
└── package.json
```

## Principios

1. El servidor calcula precios, totales y estados.
2. Las integraciones externas se simulan detrás de una interfaz reemplazable.
3. Los montos se guardan como enteros en CLP.
