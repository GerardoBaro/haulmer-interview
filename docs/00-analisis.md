# Parte A: análisis

**Me caso con la opción 5, pedidos a proveedores.** El respaldo de cada punto está en [Decisiones](03-decisiones.md), [Ecosistema](01-ecosistema-haulmer.md) y [Mercado](04-mercado-restaurantes.md).

## 1. Matriz

De 1 a 5, según lo que cada opción **agrega a lo que CoWorker ya hace**.

| Opción | Facilita el trabajo | Vende más | Ahorra tiempo | Ecosistema | Total |
| --- | --- | --- | --- | --- | --- |
| 1. Carta impresa | **3** Evita rediseñar al cambiar precios | **1** No ayuda a vender más | **3** Ahorra diseño, pero de vez en cuando | **1** No suma pagos ni actores | **8** |
| 2. Garzón con máquina | **4** Pide y cobra sin ir a la caja | **3** Libera mesas en horas punta | **4** Evita viajes en cada mesa | **5** Cada cobro pasa por TUU | **16** |
| 3. Turnos | **3** Evita llevar horas a mano | **1** No influye en las ventas | **3** Agiliza sueldos, solo al pagar | **1** Se queda dentro del local | **8** |
| 4. Delivery propio | **3** Llega solo, pero es otro canal | **3** Canal directo, falta atraer pedidos | **3** Evita reescribir pedidos | **5** Suma comensales, reparto y pagos | **14** |
| 5. Proveedores | **5** Todas las compras en un lugar | **1** Mejora la compra, no la venta | **4** Repite pedidos frecuentes | **4** Usa Openfactura, sin pagos TUU | **14** |
| 6. Clientes frecuentes | **2** Alguien debe gestionar promociones | **4** Hace volver a los clientes | **2** Automatiza poco del día a día | **3** Suma comensales, faltan sus datos | **11** |
| 7. Restaurante en tu mano | **4** Responde sin revisar reportes | **2** Solo si el dueño actúa | **4** Evita viajes y reportes | **2** Usa datos, no suma actores | **12** |
| 8. Reservas | **3** Ordena el salón | **2** No garantiza más reservas | **3** Reduce llamadas | **3** Suma comensales, no pagos | **11** |

## 2. Cásate, pololea o mátala

- **Cásate: 5, proveedores.** Conecta lo que se vende con lo que se compra: qué pedir, qué llegó y si la factura cobra lo correcto. El sitio de CoWorker no menciona nada de esto.
- **Pololea: 2, garzón con máquina.** La haría cuando cobrar en la mesa sea habitual y los garzones tengan un acuerdo de reparto: la ley no permite que el empleador distribuya las propinas (art. 64 del Código del Trabajo).
- **Mata: 3, turnos.** Tiene el puntaje más bajo, junto con la 1. Es genérica, no conecta con el ecosistema y un sistema de asistencia requiere autorización de la Dirección del Trabajo.

**Por qué no la de mayor puntaje.** Casi todo el valor de la 2 viene de cobrar en la mesa, y el sitio de CoWorker ya lo anuncia. La 5 agrega más a lo que existe. Acepto que no aumenta las ventas de forma directa. Si el cobro en la mesa aún no funciona, la 2 vuelve a ser la mejor candidata.

## 3. La opción elegida

**¿Cómo ayuda a que más restaurantes usen CoWorker?** Facilita el trato con proveedores a dueños que vienen de otro idioma y otra cultura: preparan el pedido en su idioma, el proveedor lo recibe en español y los reclamos salen con datos. Además, se puede probar sin cambiar de caja, y los precios y el historial valen más cada mes. El prototipo está solo en español. No tengo evidencia directa de que atraiga restaurantes: es lo que el piloto debe probar.

**¿Cómo se conecta con Haulmer?** CoWorker sabe qué se vendió y qué se pidió; Openfactura, qué se facturó. Juntos detectan cobros que no calzan. Después, la factura aprobada se podría pagar desde AndCo. y las ventas con TUU ayudarían a planificar la compra.

**¿Qué incluye la primera versión?**

- **Nivel 1, comprar con control. No necesita recetas:** pedido sugerido → el proveedor confirma en un enlace, sin cuenta → cocina recibe o rechaza → se compara con la factura → decide el dueño.
- **Nivel 2, operar con datos:** recetas, inventario con pérdidas y conteos, y compra sugerida según las ventas esperadas.
- **Queda fuera:** lotes y vencimientos, varias bodegas, envío automático de pedidos, portal de proveedores, pago y financiamiento, y reclamo automático de facturas.

**¿Cómo sabría si funcionó?** Con un piloto de 8 semanas en 10 restaurantes. Las metas son propuestas mías.

| Métrica | Meta |
| --- | --- |
| **Uso:** parte de lo facturado que se pidió por CoWorker | 70% en la semana 8 |
| **Valor:** pesos en diferencias de factura detectadas y resueltas | Al menos la mitad de los restaurantes encuentra una |
| **Retención:** restaurantes activos a los 90 días, con y sin la función | Mayor con la función; se mide después del piloto |

**¿Cuáles son los principales riesgos?**

| Riesgo | Qué haría |
| --- | --- |
| Pedir por WhatsApp sigue siendo más rápido | Pedido ya armado; medir cuánto demora y cuánto se compra por fuera |
| El proveedor no abre el enlace | Copiar el pedido como mensaje y anotar la respuesta a mano |
| La factura no trae el detalle por producto | Probar Openfactura con facturas reales antes de construir. Es el supuesto técnico más importante |
| Cargar recetas y contar toma demasiado | Dejarlo para el nivel 2, con plantillas y los platos más vendidos primero |

**¿Es escalable?** El software sí: los proveedores no se registran y todos los restaurantes siguen el mismo flujo. La puesta en marcha todavía no: una estimación para un café habla de 400 minutos para cargar 150 insumos y 50 recetas. La haría escalable con plantillas por plato, insumos creados desde las facturas y nombres de productos compartidos entre clientes del mismo proveedor, nunca sus precios. Otro país exigiría cambiar la conexión tributaria.

## Supuestos

1. Lo que anuncia el sitio de CoWorker está disponible para sus clientes.
2. Los restaurantes del piloto tienen proveedores estables, que facturan y aceptan confirmar desde un enlace.
3. Openfactura entrega el detalle de las facturas recibidas. Lo dice su documentación; no lo probé.
4. El idioma dificulta hoy el trato con proveedores, y los dueños quieren resolverlo.
5. Las alzas, errores de cobro y pérdidas suman lo suficiente para que valga la pena controlarlos.
