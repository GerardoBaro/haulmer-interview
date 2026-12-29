# Arquitectura

El stack está decidido y la plataforma base está construida: salón, pedidos para llevar, cocina, cobro, turno de caja, ventas, carta y reportes. Encima está la opción elegida: compras a proveedores, recepción e inventario.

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
4. El inventario es la suma de sus movimientos (consumo, compra, pérdida y conteo), no un número editable. Así cada cambio tiene explicación.
5. Las cantidades se guardan en gramos, mililitros o unidades. Se compra por envase: 1 saco son 25.000 g.

## Compras e inventario

| Archivo en `server/` | Qué hace |
| --- | --- |
| `compras.ts` | Pedido, respuesta del proveedor, recepción y cierre |
| `diferencias.ts` | Compara lo facturado con lo confirmado y lo recibido |
| `openfactura.ts` | Busca la factura. **Simulado**: es la pieza que se reemplaza |
| `inventario.ts` | Pérdidas, conteos e historial |
| `sugerencia.ts` | Calcula cuánto pedir y por qué |

Un pedido pasa por: enviado → con cambios (si el proveedor modifica algo) → confirmado → recibido → cerrado. Se puede cancelar antes de recibirlo.

**Límites del prototipo:** no hay login, así que solo el enlace del proveedor está protegido, por ser difícil de adivinar. La factura simulada cobra lo confirmado y sube un precio de Distribuidora Central. Los datos de ejemplo ajustan el conteo inicial para que siempre haya algo que pedir.
