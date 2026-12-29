# Decisiones de la Parte A

Registro de lo que decidimos y por qué. De aquí salen el análisis final (máximo 2 páginas) y la presentación. La evidencia de mercado está en [04-mercado-restaurantes.md](04-mercado-restaurantes.md).

## Decidido

| Decisión | Motivo |
| --- | --- |
| El foco son los restaurantes chinos en Chile | Es el segmento de CoWorker. TUU Gastronomía está pensada para usarse con las máquinas TUU, así que no la tratamos como competencia directa |
| Casarse con la 5, pololear con la 2 y matar la 3 | [Sección 2](#2-cásate-pololea-o-mátala) |
| Que otros sistemas ya ofrezcan una función no la descarta | Evaluamos el valor para el restaurante y para el ecosistema, no la novedad |

## 1. Matriz

Puntajes de 1 a 5. Miden lo que cada opción **agrega a lo que CoWorker ya hace**: comanda desde la mesa, delivery y control a distancia.

| # | Opción | Facilita el trabajo | Vende más | Ahorra tiempo | Ecosistema | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Carta impresa automática | **3**: evita rediseñar la carta cuando cambia un precio | **1**: no ayuda a vender más | **3**: ahorra diseño y traducción, pero solo de vez en cuando | **1**: no suma pagos ni otros actores | **8** |
| 2 | Garzón con máquina propia | **4**: toma el pedido y cobra sin ir a la caja | **3**: libera mesas antes en horas punta | **4**: evita viajes en cada mesa | **5**: cada cobro pasa por TUU | **16** |
| 3 | Turnos del personal | **3**: evita llevar las horas a mano | **1**: no influye en las ventas | **3**: agiliza el cálculo de sueldos, pero solo al pagar | **1**: se queda dentro del restaurante | **8** |
| 4 | Delivery propio | **3**: los pedidos llegan solos, pero es otro canal que atender | **3**: abre un canal directo, pero hay que atraer los pedidos | **3**: evita reescribir pedidos de teléfono o apps | **5**: suma comensales, repartidores y pagos con TUU | **14** |
| 5 | Pedidos a proveedores | **5**: reduce la complejidad operativa: todos los proveedores en un lugar | **1**: mejora la compra, no la venta | **4**: repite rápido los pedidos frecuentes | **4**: aprovecha Openfactura, pero no suma proveedores ni pagos con TUU | **14** |
| 6 | Clientes frecuentes (CRM) | **2**: alguien tiene que gestionar las promociones | **4**: hace volver a quienes ya conocen el local | **2**: automatiza poco del trabajo diario | **3**: conecta comensales, pero necesita otra fuente de datos | **11** |
| 7 | Restaurante en tu mano | **4**: responde sin revisar reportes | **2**: solo ayuda si el dueño actúa con los datos | **4**: evita viajes y reportes manuales | **2**: aprovecha los datos, pero no suma actores | **12** |
| 8 | Reservas y lista de espera | **3**: ordena el salón | **2**: no garantiza más reservas | **3**: reduce llamadas y mensajes | **3**: conecta comensales, pero no pagos | **11** |

Cambios tras investigar el mercado ([detalle](04-mercado-restaurantes.md#6-efecto-en-la-matriz)):

- **Opción 2: sin cambios (16).** Los equipos más chicos la favorecen, pero comprar una máquina por garzón puede frenar la adopción.
- **Opción 4, vende más: de 4 a 3.** En comida rápida, los canales digitales propios son 8,5% de la venta; las plataformas, 20,6%.
- **Opción 5, ecosistema: de 5 a 4.** Los proveedores no necesitan unirse. Openfactura facilita construirla, pero la matriz no mide factibilidad.

**La tensión de la opción 2.** Haulmer tiene un incentivo fuerte: más máquinas y más cobros por TUU. Pero la inversión inicial la hace el restaurante, que suele ser un negocio chico. La matriz mide el valor de la función, no esa barrera de entrada, así que hay que considerarla aparte al elegir.

A tener en cuenta en la opción 2: el empleador no puede distribuir las propinas ([detalle](01-ecosistema-haulmer.md#propinas)).

## 2. Cásate, pololea o mátala

- **Cásate: 5, pedidos a proveedores.** Le da al dueño control sobre lo que compra: qué pedir, qué llegó y si se lo cobraron bien. El sitio de CoWorker no ofrece nada de esto, y se apoya en Openfactura, que ya es de Haulmer.
- **Pololea: 2, garzón con máquina propia.** El sitio de CoWorker ya anuncia pedir y cobrar en la mesa con TUU. Lo que falta es repartir las propinas, y la ley no deja que lo haga el empleador ([detalle](01-ecosistema-haulmer.md#propinas)). La haríamos si se cumplen dos condiciones: que los restaurantes ya cobren en la mesa de forma habitual, y que los garzones tengan un acuerdo de reparto que CoWorker solo ejecute, con revisión legal.
- **Mata: 3, turnos del personal.** Comparte el puntaje más bajo (8), es genérica y no abre camino a funciones más profundas. Además, un sistema de asistencia requiere autorización de la Dirección del Trabajo.

**Por qué no casarse con la de mayor puntaje.** La 2 suma 16 y la 5 suma 14. Pusimos los puntajes antes de revisar el [sitio de CoWorker](01-ecosistema-haulmer.md#lo-que-anuncia-su-sitio). Casi todo el valor de la 2 viene de cobrar en la mesa, y eso ya está anunciado. No sabemos cuántos restaurantes lo usan: si todavía no funciona, la 2 vuelve a ser la mejor candidata.

**Lo que aceptamos perder.** La 5 no aumenta las ventas de forma directa ni genera cobros por TUU. Su valor está en gastar mejor y en dar razones para quedarse.

## 3. La opción elegida

**La idea en una frase:** CoWorker sabe qué se vendió, ayuda a decidir qué comprar y avisa si la factura no coincide con lo pedido o lo recibido.

No es otro canal para escribirle al proveedor. Si solo enviara mensajes, WhatsApp ya bastaría.

### Cómo suma restaurantes

- **Un motivo nuevo para probarlo:** "te avisamos si te cobraron de más" es concreto y fácil de mostrar en una demo.
- **Una entrada sin cambiar de caja:** revisar facturas no necesita las ventas, así que puede usarse junto al sistema actual. La sugerencia de compra llega cuando el restaurante vende con CoWorker.
- **Un motivo para quedarse:** el historial de precios y proveedores vale más cada mes.

No tenemos evidencia de que esto atraiga o retenga restaurantes. Es lo que el piloto debe probar.

### Conexión con Haulmer

Haulmer ya participa en el cobro (TUU), los documentos (Openfactura) y el dinero (AndCo.). A CoWorker le falta el lado de las compras. Con él, el ciclo queda dentro del mismo grupo:

| Paso | Producto | Cuándo |
| --- | --- | --- |
| Se vende y se cobra | CoWorker y TUU | Hoy, según su sitio |
| Se decide qué comprar y se recibe | CoWorker | Primera versión |
| Llega la factura y se compara | Openfactura | Primera versión |
| Se paga al proveedor | AndCo. | Después |

Es una forma de **integración vertical** entre productos de Haulmer: cada paso usa la información del anterior. Como CoWorker es gratis con el uso de TUU, esta función no se cobra aparte. Rinde si trae o retiene restaurantes que cobran con TUU, y si suma clientes a Openfactura y AndCo.

### Primera versión

1. **Sugerir:** a partir de las ventas y de lo que queda, propone cuánto pedir de 5 a 10 insumos clave.
2. **Pedir:** el dueño ajusta las cantidades y envía el pedido por WhatsApp. El proveedor no instala nada.
3. **Recibir:** cocina anota lo que llegó.
4. **Comparar:** cruza pedido, recepción y factura, y avisa si cambió el precio, si falta algo o si se cobró algo que no llegó. El dueño decide qué hacer. El SII da 8 días corridos para reclamar.

**Queda fuera:**

| Qué | Por qué |
| --- | --- |
| Inventario completo, recetas y mermas | Exige cargar demasiados datos antes de ver un beneficio |
| Portal o registro de proveedores | No hace falta para empezar |
| Pagar al proveedor | Es el paso siguiente, con AndCo. |
| Reclamar facturas de forma automática | Tiene efectos legales, así que lo decide una persona |
| Revisar compras sin factura | No hay documento con qué comparar |

### Métricas

Las metas son hipótesis para un piloto de 8 semanas con 10 restaurantes.

1. **Uso:** al menos 6 de 10 siguen pidiendo o recibiendo con CoWorker cada semana al terminar.
2. **Valor:** pesos en diferencias detectadas y resueltas por restaurante al mes. Meta: que al menos la mitad encuentre una diferencia real.
3. **Crecimiento:** restaurantes nuevos que mencionan las compras como motivo para probar CoWorker, y cuántos siguen activos a los 90 días frente a los que no usan la función.

### Riesgos

| Riesgo | Qué haríamos |
| --- | --- |
| La sugerencia se equivoca y el dueño deja de confiar | Partir con pocos insumos, mostrar el cálculo y dejar siempre la decisión al dueño. La comparación de facturas sirve aunque la sugerencia falle |
| Muchas compras son informales, sin factura | Empezar con restaurantes que ya tienen proveedores estables y formales |
| La factura no trae el detalle, o el restaurante no recibe en Openfactura | Probar la API con facturas reales antes de construir. Es el supuesto técnico más importante |
| Cocina no anota lo recibido en horas de trabajo | Partir de lo pedido y corregir solo lo distinto |

### Escalabilidad

**Sí en lo técnico:** los proveedores no se registran y cada restaurante usa el mismo flujo.

**No en la puesta en marcha:** alguien debe cargar los insumos y asociar cada nombre de la factura con uno de ellos. Lo haríamos escalable así:

- **Diccionario por proveedor:** cuando un restaurante asocia un producto, la asociación sirve para los demás clientes de ese proveedor. Se comparten nombres, nunca precios.
- **Plantillas por plato:** muchos restaurantes venden platos parecidos, así que parten de cantidades típicas y solo las corrigen.
- **Carga inicial:** CoWorker ya carga la carta al instalar; los insumos clave se suman en ese momento.

## Supuestos

Sin confirmar con restaurantes ni con Haulmer:

1. Lo que anuncia el sitio de CoWorker está disponible para sus clientes.
2. Los restaurantes del piloto tienen proveedores estables que facturan.
3. Esos proveedores aceptan pedidos por WhatsApp.
4. El restaurante puede recibir sus facturas en Openfactura, con el detalle de productos.
5. De 5 a 10 insumos concentran una parte importante del gasto.
6. Los errores de cobro o de entrega son frecuentes y suficientes para que revisarlos valga la pena.

**Qué nos haría cambiar de opinión:** que cobrar en la mesa todavía no funcione en CoWorker (volveríamos a la 2), o que la mayoría de las compras no tenga factura.
