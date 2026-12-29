# Decisiones

Desarrollo completo de la [Parte A](00-analisis.md), que resume esto en 2 páginas. La evidencia de mercado está en [04-mercado-restaurantes.md](04-mercado-restaurantes.md).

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

- **Cásate: 5, pedidos a proveedores.** La entendemos como **gestión de la operación**: conecta ventas, recetas, inventario, compras y facturas, para que el dueño sepa qué pedir, qué llegó y cuánto gana con cada plato. El sitio de CoWorker no ofrece nada de esto, y se apoya en Openfactura, que ya es de Haulmer.
- **Pololea: 2, garzón con máquina propia.** El sitio de CoWorker ya anuncia pedir y cobrar en la mesa con TUU. Lo que falta es repartir las propinas, y ahí hay un límite legal (abajo). La haríamos si los restaurantes ya cobran en la mesa de forma habitual y los garzones tienen un acuerdo de reparto.
- **Mata: 3, turnos del personal.** Comparte el puntaje más bajo (8), es genérica y no abre camino a funciones más profundas. Además, un sistema de asistencia requiere autorización de la Dirección del Trabajo.

**El matiz legal de las propinas.** Repartir propinas no es ilegal; lo que la ley impide es que el **empleador** decida el reparto ([artículo 64 y ORD. 1139](01-ecosistema-haulmer.md#propinas)).

| CoWorker podría | CoWorker no debería |
| --- | --- |
| Registrar la propina de cada pago y de cada garzón | Dejar que el dueño fije o cambie los porcentajes |
| Calcular el reparto que acordaron los trabajadores | Aplicar un reparto por defecto sin ese acuerdo |
| Avisar el plazo de 7 días hábiles para entregar las pagadas con tarjeta | Descontar de la propina comisiones u otros costos |

Es nuestra lectura de la norma, no una opinión legal. Por eso la 2 no se descarta: se posterga hasta tener el acuerdo y una revisión legal.

**Por qué no casarse con la de mayor puntaje.** La 2 suma 16 y la 5 suma 14. Pusimos los puntajes antes de revisar el [sitio de CoWorker](01-ecosistema-haulmer.md#lo-que-anuncia-su-sitio). Casi todo el valor de la 2 viene de cobrar en la mesa, y eso ya está anunciado. No sabemos cuántos restaurantes lo usan: si todavía no funciona, la 2 vuelve a ser la mejor candidata.

**Lo que aceptamos perder.** La 5 no aumenta las ventas de forma directa ni genera cobros por TUU. Su valor está en gastar mejor, conocer el margen real y dar razones para quedarse.

## 3. La opción elegida

**La idea en una frase:** CoWorker conecta lo que se vende con lo que se compra, y con eso ayuda a decidir qué pedir, a quién y cuánto se gana con cada plato.

No es otro canal para escribirle al proveedor. Si solo enviara mensajes, WhatsApp ya bastaría.

### La base: el pedido asistido

Todo restaurante tiene que comprar. Si CoWorker lo ayuda a armar el pedido, cada compra hecha ahí deja un dato útil, sin pedirle al dueño que registre algo aparte: **qué insumos usa, a quién le compra, cuánto y cada cuánto**.

Ese es el conocimiento mínimo que la app asegura, aunque el restaurante no use TUU, no tome pedidos en CoWorker ni haya cargado sus recetas. Lo demás se suma encima.

**Por qué pedir por CoWorker y no directo por WhatsApp:**

- El pedido ya viene armado a partir del anterior.
- Una sola revisión cubre a todos los proveedores.
- Lo que llega se puede comparar con lo que se pidió.
- El dueño lo prepara en su idioma y el proveedor lo recibe en español.

**Su límite:** el pedido muestra lo que se quiso comprar, no lo que llegó ni lo que se consumió. Para eso hacen falta la recepción, las ventas, las recetas y los conteos. Tampoco muestra las compras hechas por fuera.

### Qué se puede hacer con cada dato

El valor crece a medida que se conectan las partes. Cada restaurante parte con lo que tiene:

| Si el restaurante | CoWorker sabe | Y puede |
| --- | --- | --- |
| Pide a sus proveedores con CoWorker (**la base**) | Qué insumos pide, a quién, cuánto y cada cuánto | Repetir y ajustar pedidos, y avisar cuando toca comprar |
| Recibe facturas en Openfactura | Qué compró, a quién y a qué precio | Avisar alzas de precio y cobros que no calzan |
| Cobra con TUU | Cuánto vende y a qué hora | Comparar el gasto en compras con la venta |
| Toma sus pedidos en CoWorker | Qué platos vende cada día | Estimar la demanda por plato |
| Carga sus recetas | Qué insumos usa cada plato | Descontar inventario, calcular el margen y predecir qué comprar |
| Cuenta su inventario | Qué queda de verdad | Detectar pérdidas y ajustar la predicción |

Las recetas son la pieza que une todo: sin ellas, ventas y compras son dos listas separadas.

**Lo que el dueño podrá medir:**

- **Costo de insumos sobre la venta:** cuánto de cada $100 vendidos se va en comida.
- **Margen por plato**, con el último precio pagado.
- **Consumo esperado contra consumo real:** la diferencia es merma, porciones más grandes, errores o pérdidas.
- **Días de inventario:** para cuánto alcanza lo que queda.
- **Cumplimiento por proveedor:** entregas completas y cambios de precio.

### Cómo suma restaurantes

**El argumento principal: facilita la relación con proveedores en Chile a dueños que vienen de otro idioma y otra cultura.** Es una ayuda pensada para el segmento de CoWorker, no una función genérica de inventario.

| Dificultad | Cómo ayuda CoWorker |
| --- | --- |
| Pedir y aclarar en español | El dueño trabaja en chino; el proveedor recibe un mensaje claro en español |
| Reclamar cuando algo no calza | Muestra la diferencia con datos y prepara el mensaje en español |
| Conocer las reglas locales, como la factura y el plazo para reclamarla | Explica cada paso en su idioma y avisa los plazos |
| Depender de un familiar o empleado que hable español | El historial y los acuerdos quedan en la app, no en una persona |

**Qué lo respalda:** un estudio en el barrio chino de Santiago encontró que la mayoría de los nuevos inmigrantes que trabajan ahí no habla español, y que el idioma y las diferencias culturales dificultaban su trato con abogados chilenos ([detalle](04-mercado-restaurantes.md#2-restaurantes-chinos-en-chile)). **Es evidencia indirecta:** trata de comerciantes, no de restaurantes ni de proveedores de alimentos.

Otros motivos:

- **Cierra una brecha visible.** En la propia tabla comparativa de CoWorker, Garzoon aparece con "platos y recetas" y CoWorker no. Fudo y Toteat ofrecen inventario y recetas desde su plan Avanzado ([detalle](04-mercado-restaurantes.md#8-inventario-y-compras-qué-dice-la-evidencia)).
- **Mejora la oferta actual.** CoWorker es gratis con el uso de TUU. Incluir gestión de inventario y compras le daría a un restaurante chico algo que otros cobran en planes superiores.
- **Se puede probar sin cambiar de caja.** Pedir a los proveedores de siempre no necesita las ventas. Sirve para entrar junto al sistema actual, y conectar el resto es la razón para cambiarse.
- **Da motivos para quedarse.** Las recetas, los precios y el historial valen más cada mes.

No tenemos evidencia directa de que esto atraiga o retenga restaurantes. Es lo que el piloto debe probar.

### Conexión con Haulmer: integración vertical

**Qué queremos decir.** En sentido estricto, integración vertical es que una empresa controle etapas sucesivas de una cadena. Aquí la cadena es la **operación del restaurante**, desde que compra insumos hasta que recibe y usa el dinero de la venta. Haulmer ya tiene productos en varias etapas. CoWorker los uniría. Los proveedores siguen siendo externos.

| Etapa | Producto | Qué le entrega a las demás | Estado |
| --- | --- | --- | --- |
| Vender | CoWorker | Platos vendidos, que determinan el consumo de insumos | Existe |
| Cobrar | TUU | Pagos asociados a cada pedido | Existe, según el sitio de CoWorker |
| Recibir el dinero | AndCo. | Saldo disponible al momento de la venta | Existe; la conexión con CoWorker es propuesta |
| Decidir la compra | CoWorker | Pedido basado en ventas, recetas e inventario | **Primera versión** |
| Recibir y controlar | CoWorker y Openfactura | Factura comparada con el pedido y lo recibido | **Primera versión** |
| Pagar al proveedor | AndCo. | Factura aprobada, lista para pagar | Después. AndCo. ya permite [transferir a proveedores](https://www.tuu.cl/andco) |
| Financiar | TUU Adelanto | Una compra prevista, comparada con la venta esperada | Exploratorio, solo con permiso del restaurante |

**Por qué juntos valen más que por separado:**

- **TUU** sabe cuánto entró, pero no qué costó producirlo.
- **Openfactura** sabe qué se compró, pero no si hacía falta ni si llegó.
- **AndCo.** sabe que salió un pago, pero no si la factura era correcta.
- **CoWorker** puede unir los tres, porque es donde ocurre la operación.

**Qué gana Haulmer:** no cobraríamos la función aparte. El beneficio vendría de más restaurantes cobrando con TUU, más empresas recibiendo en Openfactura y más dinero que se queda en AndCo. en vez de salir a otro banco. Encaja con el "CFO digital" que [menciona San Feng](01-ecosistema-haulmer.md#andco-es-la-pieza-estratégica).

**Qué cuidar:**

- **Permisos:** el restaurante autoriza qué datos se comparten entre productos y para qué. Ver sus compras no autoriza a ofrecerle un crédito.
- **Dependencia:** debe poder exportar sus datos y pagar desde cualquier banco. Si se queda, que sea porque le sirve.
- **Justo:** ya sincroniza compras con inventario [dentro de las máquinas TUU](01-ecosistema-haulmer.md#6-competencia). La idea no es nueva en el grupo. La diferencia sería el foco en restaurantes chinos y que viene incluida en CoWorker.

### Primera versión

Tiene dos niveles. Ambos son parte de la primera versión, pero el restaurante recibe valor desde el primero, **sin cargar recetas**.

**Nivel 1: comprar con control.** Solo necesita proveedores e insumos habituales.

1. **Sugerencia inicial:** repite el último pedido a cada proveedor y propone cuándo volver a comprar.
2. **Pedido:** el dueño lo ajusta en su idioma y lo envía en español.
3. **Confirmación del proveedor:** recibe por WhatsApp un enlace privado, lo abre sin crear una cuenta y acepta o cambia cantidad, precio y fecha.
4. **Recepción:** cocina confirma lo que llegó y corrige solo lo distinto. Lo que llega en mal estado se rechaza y no cuenta como recibido.
5. **Factura:** se compara con lo pedido, lo confirmado y lo recibido. Avisa si cambió el precio, si falta algo o si se cobró algo que no llegó. El SII da 8 días corridos para reclamar, y decide el dueño.

**Nivel 2: operar con datos.** Necesita recetas, ventas en CoWorker y un conteo inicial.

6. **Recetas e insumos:** qué usa cada plato y en qué cantidad. Los insumos pueden tener distinta unidad de compra y de uso, como sacos y gramos.
7. **Inventario de todos los insumos:** baja cuando cocina termina un plato y sube con cada recepción. Permite registrar pérdidas y corregir con un conteo. Cada cambio queda en un historial.
8. **Sugerencia por demanda:** reemplaza a la inicial. Calcula cuánto pedir según las ventas y lo que queda, y muestra el porqué.

El **panel del dueño** crece con los niveles: primero gasto, precios y cumplimiento por proveedor; después margen por plato, consumo y días de inventario.

**El enlace privado.** El caso pide hacer los pedidos desde CoWorker *en vez de* por WhatsApp o teléfono. WhatsApp solo avisa; el pedido y la respuesta viven en CoWorker. Así el proveedor participa sin registrarse y su respuesta no se pierde en un chat.

- Cada enlace es difícil de adivinar, muestra un solo pedido y deja de aceptar cambios cuando se recibe la mercadería.
- Si el proveedor cambia algo, el dueño ve la diferencia y la acepta o cancela el pedido.
- El aviso sale del número del restaurante, que el proveedor ya conoce: CoWorker abre WhatsApp con el texto escrito (`wa.me`). No sabe si se envió. Automatizarlo con la API oficial de Meta exige una cuenta de empresa, una plantilla aprobada y permiso del proveedor, y se paga por mensaje.
- Si prefiere contestar por chat, el dueño anota la respuesta a mano.

**Pérdidas de insumos.** Son parte normal de la operación: una lechuga se pudre, un frasco se quiebra. Hay tres casos distintos:

| Caso | Ejemplo | Qué pasa |
| --- | --- | --- |
| Llega en mal estado | 2 de 10 lechugas vienen podridas | Se rechazan al recibir. No entran al inventario y se reclaman si vienen cobradas |
| Se pierde en el local | Una lechuga se pudre en el refrigerador | Cocina registra insumo, cantidad y motivo. Baja el inventario y se muestra el costo, según el último precio pagado |
| Nadie la registró | El conteo da menos de lo esperado | Queda como diferencia sin explicar, separada de las pérdidas conocidas |

Registrar una pérdida debe tomar segundos y no exige decir quién fue responsable; si se siente como un castigo, nadie la anota.

**Efecto en la compra:** la pérdida baja lo que queda, así que se repone. Pero si un insumo se echa a perder seguido, reponer lo mismo repite el problema. En ese caso CoWorker avisa y propone **comprar menos cantidad, más seguido**.

**Cómo se calcula la sugerencia por demanda:** consumo esperado hasta la próxima entrega + reserva − lo que queda − lo que ya viene en camino.

Ejemplo inventado: el arroz se consume a 6 kg por día y la próxima entrega es en 3 días. Con una reserva de 4 kg y 10 kg en bodega, se sugiere pedir 18 + 4 − 10 = **12 kg**.

Partimos con el promedio de ventas por día de la semana. Es fácil de explicar y sirve de base para saber si un modelo más complejo de verdad mejora algo.

**Queda fuera:**

| Qué | Por qué |
| --- | --- |
| Lotes, vencimientos y varias bodegas | Suman trabajo diario; el inventario es útil sin ellos |
| Preparaciones intermedias, como salsas o caldos | En la primera versión se cargan como insumos dentro de cada plato |
| Envío automático de pedidos | Primero la sugerencia debe ganarse la confianza del dueño |
| Cuentas y portal completo para proveedores | El enlace privado basta para confirmar un pedido |
| Pago con AndCo. y financiamiento | Son los pasos siguientes de la integración |
| Reclamo automático de facturas | Tiene efectos legales, así que lo decide una persona |

En el prototipo, la página del proveedor funciona de verdad; Openfactura se simula y WhatsApp se abre con el mensaje listo para que el dueño lo envíe. Toda la interfaz está en español. En el producto, el dueño podría usarla en chino.

### Qué se construyó y qué se puede mejorar

El **flujo del nivel 1 funciona de principio a fin**, con Openfactura simulado y el aviso por WhatsApp enviado a mano. Le faltan el aviso de cuándo volver a comprar y el panel de gasto y cumplimiento por proveedor. El **nivel 2 es una versión delgada**: demuestra que ventas, recetas, inventario y compras se conectan, pero le falta para usarse en un restaurante real.

| Tema del nivel 2 | Hoy en el prototipo | Qué mejorar |
| --- | --- | --- |
| **Recetas** | Vienen cargadas y simplificadas; se ven con su costo, pero no se pueden editar | Editor, plantillas por plato e insumos creados desde las facturas. Es lo primero: sin recetas propias no hay nivel 2 |
| **Predicción** | Promedio de los últimos 28 días por día de la semana, con pantalla propia y desvío de la última semana | Feriados, clima y tendencia, solo si aciertan más que el promedio |
| **Reserva y días de entrega** | Fijos para cada insumo y proveedor | Calcularlos con la variación de las ventas y las entregas reales |
| **Pérdidas repetidas** | Con 3 pérdidas en 14 días, cubre la mitad de los días. Es una regla nuestra, sin validar | Ajustarla por insumo, según cuánto se pierde y cuánto dura |
| **Conteos** | Advierte qué perecibles pasaron su plazo de conteo, que es fijo por insumo | Pedir cada día unos pocos insumos, empezando por los más caros |
| **Margen y consumo real** | Costo de insumos por plato, costo de pérdidas y días de inventario | Margen que incluya mermas y preparaciones, consumo esperado contra real y compras por fuera estimadas |
| **Preparaciones** | Cada plato descuenta insumos directos | Salsas, caldos y rendimiento, como el peso que pierde la carne al limpiarla |

### Métricas

Son metas propuestas, no datos del rubro. Piloto de 8 semanas con 10 restaurantes.

| Métrica | Qué prueba | Nivel 1 | Nivel 2 |
| --- | --- | --- | --- |
| **Uso** | Que CoWorker conoce la operación | Parte de lo facturado que se pidió por CoWorker. Meta: 70% en la semana 8 | Se complementa con las compras por fuera estimadas (abajo) |
| **Valor** | Que hay más control, no solo más datos | Pesos en diferencias de factura detectadas y resueltas. Meta: al menos la mitad de los restaurantes encuentra una | Diferencia entre consumo esperado y real, en pesos. Meta: baja 20% entre el primer mes con recetas y el siguiente |
| **Crecimiento** | Que ayuda a crecer a CoWorker | Restaurantes activos a los 90 días, con y sin la función. Se mide después del piloto | Igual |

El valor del nivel 2 llega después porque tiene un **costo de puesta en marcha**: cargar recetas y hacer el conteo inicial. Si el piloto termina antes de completar dos meses con recetas, se informa como resultado parcial.

**Compras por fuera: demanda contra oferta.** Si las ventas exigen más insumos de los que CoWorker vio entrar, la diferencia se compró por otro lado:

> compras por fuera ≈ consumo esperado + mermas registradas − (inventario inicial + recibido en CoWorker − inventario final)

Ejemplo inventado: las ventas del mes exigen 55 kg de arroz. Había 10 kg, se recibieron 40 kg y quedan 8 kg, así que solo se explican 42 kg. Al menos **13 kg** se compraron por fuera.

- **Cubre lo que la factura no ve**, como las compras en ferias.
- **Es un mínimo.** Una compra por fuera y una pérdida no registrada se compensan: si además se perdieron 5 kg, en realidad se compraron 18 kg.
- **Si da negativo**, se consumió más de lo esperado: hay merma, porciones más grandes o una receta mal cargada.
- **Por eso va junto al valor del nivel 2.** Ambos salen del mismo balance, así que una caída de la merma solo cuenta si las compras por fuera no subieron.

Además vigilaríamos cuántas sugerencias acepta el dueño sin cambios. Si corrige casi todas, la predicción no sirve.

### Riesgos

| Riesgo | Por qué importa | Qué haríamos |
| --- | --- | --- |
| **El dueño sigue pidiendo por WhatsApp porque es más rápido** | Afecta la base: sin pedidos en la app, CoWorker no conoce la operación | Repetir un pedido debe tomar menos que escribirlo. Medir cuánto demora y qué parte de las compras pasa por fuera |
| **El proveedor no abre el enlace** | El pedido queda sin confirmar | Página simple, sin cuenta ni contraseña. El dueño puede copiar el pedido como mensaje con un botón y anotar la respuesta |
| **Cargar los datos toma demasiado** | Es el costo de incluir inventario completo. En un café se estimaron unos 400 minutos para 150 insumos y 50 recetas | Dejarlo para el nivel 2, cuando la app ya demostró valor. Cargar las recetas partiendo de plantillas y de los platos más vendidos |
| **El inventario se desajusta** | Si no se anotan mermas o porciones distintas, la sugerencia falla y se pierde la confianza | Conteos cortos y rotativos de los insumos más caros; mostrar cuándo fue el último conteo |
| **Compras sin factura** | Las ferias y mercados no entran por Openfactura | Registro manual rápido; empezar con restaurantes de proveedores estables y formales |
| **La factura no trae el detalle** | Sin él no se puede comparar por producto | Probar la API con facturas reales **antes** de construir. Es el supuesto técnico más importante |
| **El dueño lo siente como vigilancia o trabajo extra** | Afecta a cocina, que es quien registra | Pedir solo excepciones y mostrar a cocina qué falta, no solo quién se equivocó |

### Escalabilidad

**El software escala.** Los proveedores no se registran, cada restaurante sigue el mismo flujo y el cálculo es liviano. Las facturas se procesan en segundo plano, sin frenar la caja.

**La puesta en marcha no escala tal como está.** Con los 400 minutos del ejemplo, 100 restaurantes serían unas 670 horas de carga. Habría que bajarlo así:

1. **Plantillas por plato.** Muchos restaurantes chinos en Chile venden platos parecidos, como arroz chaufán o carne mongoliana. Se parte de una receta típica y se corrige.
2. **Insumos desde las facturas.** El detalle de las primeras facturas crea la lista de insumos y precios, en vez de escribirla a mano.
3. **Diccionario por proveedor.** Cuando un restaurante asocia "ARROZ G1 25KG" con su insumo arroz, se sugiere lo mismo a los demás clientes de ese proveedor. Se comparten nombres, nunca precios ni volúmenes.
4. **Carga gradual.** Primero los platos más vendidos. Lo que no tiene receta se marca como pendiente y no altera los cálculos.

**Señal de que escala:** que las horas de instalación por restaurante bajen con cada grupo nuevo. Para crecer a Perú o México habría que reemplazar la conexión tributaria; el resto del flujo se mantiene.

## Supuestos

Sin confirmar con restaurantes ni con Haulmer:

1. Lo que anuncia el sitio de CoWorker está disponible para sus clientes.
2. Los restaurantes del piloto tienen proveedores estables que facturan y están dispuestos a confirmar desde un enlace recibido por WhatsApp.
3. El restaurante puede recibir sus facturas en Openfactura, con el detalle de productos.
4. Los restaurantes chinos comparten suficientes platos e insumos para que las plantillas sirvan.
5. Alguien del equipo puede dedicar unos minutos por semana a contar inventario.
6. El idioma y la cultura dificultan hoy el trato con proveedores, y los dueños lo ven como un problema que quieren resolver.
7. Las mermas, alzas y errores de cobro suman lo suficiente para que controlarlos valga la pena.

**Qué nos haría cambiar de opinión:** que cobrar en la mesa todavía no funcione en CoWorker (volveríamos a la 2), que la mayoría de las compras no tenga factura, o que los restaurantes del piloto dejen de contar inventario antes de la semana 8.
