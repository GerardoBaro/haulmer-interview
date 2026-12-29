# Ecosistema de Haulmer

Investigación hecha el 27 de diciembre de 2026 con fuentes públicas. Sirve de base para la matriz, la elección y las decisiones del prototipo.

**Cómo leerla:** las afirmaciones con enlace vienen de la fuente citada. Lo marcado como **Inferencia** es interpretación propia. Lo que no pude confirmar está en la [sección 10](#10-lo-que-no-pude-confirmar).

## 1. Conclusiones principales

1. **Haulmer quiere ser el banco de los negocios.** Pagos, boleta y software son la entrada; la cuenta digital AndCo. busca que el dinero se quede dentro.
2. **CoWorker y TUU Gastronomía tienen focos distintos.** TUU Gastronomía (lanzada el 1 de septiembre de 2026, [nota de prensa][gastrolanz]) está pensada para usarse con las máquinas TUU. CoWorker se enfoca en restaurantes chinos.
3. **La opción 2 tiene un problema legal tal como está escrita.** En Chile el empleador no puede distribuir las propinas; solo pueden hacerlo los trabajadores.
4. **CoWorker trabaja con JavaScript, Express, React y PostgreSQL**, según su aviso de empleo.

## 2. La empresa

| Dato | Valor | Fuente |
| --- | --- | --- |
| Origen | Curicó, enero de 2017 | [Startup Journal][tsj] |
| Fundadores | San Feng (CEO), Miguel González (CPO), Juan Manuel Parraguez (CTO), Enrique Álvarez (CRO) | [Haulmer][quienes] |
| Equipo | ~300 en remoto (el sitio oficial dice «250+ colaboradores») | [Fintechile/DF][perfil], [Haulmer][quienes] |
| Capital externo | Ninguno | [Startup Journal][tsj] |
| Facturación | ~US$34 M en 2025; proyecta ~US$70 M en 2026 | [Startup Journal][tsj] |
| Comercios TUU | De 22.644 a más de 54.000 en 2025; más de 60.000 en septiembre de 2026 | [Zoom Tecnológico][zoom], [Startup Journal][tsj] |
| Monto procesado | Peak de US$190 M en un mes (diciembre, en el contexto del cierre de 2025) | [Zoom Tecnológico][zoom] |
| Canal de partners | De 9% a 45% de las ventas durante 2025 | [Zoom Tecnológico][zoom] |
| Expansión | Perú hacia fines de 2026 y México en el primer semestre de 2027 (planes) | [Startup Journal][tsj] |

San Feng creció sobre el local comercial de sus padres en Curicó. Haulmer no entró compitiendo de frente con Transbank: entró con la **boleta electrónica** cuando el SII la hizo obligatoria, se ganó la confianza del comercio y después sumó los pagos. En diciembre de 2020 vendió US$1 millón en un mes; en septiembre de 2021 procesó su primer pago ([Fintechile/DF][perfil]).

**Inferencia:** el patrón es *entrar por un dolor concreto, ganar confianza y ampliar*. Una buena propuesta para CoWorker debería seguirlo.

## 3. Mapa del ecosistema

```mermaid
flowchart LR
  subgraph Captar["Entrada"]
    TUU["TUU<br/>máquinas y pagos"]
    OF["Openfactura<br/>documentos tributarios"]
  end
  subgraph Operar["Operación"]
    GAS["TUU Gastronomía"]
    RES["TUU Reserva"]
    INV["Catálogo e inventario"]
    CW["CoWorker<br/>POS para restaurantes"]
  end
  subgraph Vender["Venta online"]
    PAS["Checkout y link de pago"]
    APA["Apanio<br/>tienda online"]
  end
  subgraph Dinero["Dinero"]
    AND["AndCo.<br/>cuenta digital"]
    ADE["Adelanto de ventas"]
    CON["Plataforma Contable"]
  end
  Captar --> Operar --> Vender --> Dinero
  Dinero -. "más razones para quedarse" .-> Captar
```

El diagrama es una síntesis propia. No representa integraciones técnicas confirmadas entre CoWorker y cada producto.

| Pieza | Qué hace | Relevancia para un restaurante |
| --- | --- | --- |
| [TUU][tuu] | Máquinas de pago sin mensualidad, con boleta e inventario | Cobro presencial. No hay mensualidad si al menos 15% de las ventas en TUU son con tarjeta |
| [TUU Gastronomía][gastro] | Mesas, mostrador, comandas, pantalla de cocina y cobro | Comparte funciones con CoWorker, pero se centra en las máquinas TUU |
| [TUU Reserva][reserva] | Agenda web, recordatorios y cobro; menciona restaurantes | Se superpone con la opción 8 |
| [Kiosco][kiosco] | Autoatención con pago integrado | Más útil en comida rápida que en servicio a la mesa |
| [Link de pago][link] y [checkout][checkout] | Cobro online. El checkout publicado funciona con Jumpseller y WooCommerce | Base para cobrar pedidos a distancia |
| [Adelanto][adelanto] | Hasta $15 millones, que se devuelven con un porcentaje de las ventas | Exige 3 meses cobrando con TUU |
| [AndCo.][andco] | Abono al instante, transferencias y bonificación de hasta 4,5% anual | Permite recibir ventas y pagar a proveedores |
| [Openfactura][of] | Emisión ilimitada de documentos, con API | Boletas a comensales y facturas entre empresas |
| [TUU Conecta][conecta] | Apanio (tienda online) y Plataforma Contable, gratis para clientes TUU | Apanio despacha con Chilexpress y Blue Express ([Apanio][apanio]); que no despacha comida caliente es una inferencia, no un dato publicado |

### AndCo. es la pieza estratégica

- Se lanzó el 1 de octubre de 2026 con una meta de 30.000 cuentas activas a fin de año ([Startup Journal][tsj]).
- Opera con la licencia obtenida al comprar a Falabella la sociedad detrás de Fpay, con Banco BICE como patrocinador y supervisión de la CMF ([Startup Journal][tsj]).
- San Feng menciona como siguiente paso un **"CFO digital"** para el pequeño negocio ([Fintechile/DF][perfil]).

**Inferencia:** todo lo que haga pasar más ventas por TUU y más pagos por AndCo. vale doble para Haulmer.

## 4. Cómo gana dinero

| Fuente | Precio publicado |
| --- | --- |
| Comisión porcentual TUU | 1,49% + IVA con abono a 1 día; 1,29% a 10 días ([tabla][comisiones]) |
| Comisión mixta TUU | 0,79% + $65 + IVA a 1 día; 0,59% + $65 a 10 días ([tabla][comisiones]) |
| Openfactura | Desde $360.000 + IVA al año ([Openfactura][of]) |
| Partners | El partner integra su software con TUU, recibe una tarifa preferencial, define el precio final y se queda con la diferencia ([Alianzas][alianzas]). La página no publica los valores |

La tabla de comisiones viene de un sitio con enlaces de referido que cita a TUU. La [página oficial][precios] confirma los modelos y plazos; sus porcentajes se cargan de forma dinámica y no pude leerlos, aunque el umbral de $9.300 sí aparece textual en su sitio («Ideal si el monto promedio de tus ventas es mayor a $9.300»). La mixta conviene desde un ticket de unos $9.300.

**Inferencia:** el ingreso crece con el volumen que procesa cada comercio. Una función que aumenta las ventas del restaurante también aumenta las de Haulmer. Una que solo ordena la operación aporta por retención.

## 5. CoWorker dentro de Haulmer

No encontré cifras públicas de clientes. Lo que se sabe proviene de tres fuentes.

**El caso:** es un POS en la nube con comanda, caja, cierre, control a distancia y delivery. Se enfoca en restaurantes chinos de Santiago.

**El [aviso de empleo][aviso] del equipo:**

- Trabaja primero en el POS de restaurantes y después en "los próximos servicios de CoWorker".
- Pide JavaScript, Node.js con Express, React, PostgreSQL y Git. Docker y Android con Capacitor son deseables.
- Valora pruebas automáticas, uso de Claude Code o Codex y aviso temprano de dudas y riesgos.
- Considera deseable hablar español y chino.

### Lo que anuncia su sitio

Revisé [coworkerpos.cl][coworker] y sus videos de demostración el 27 de diciembre de 2026. No entré a las zonas con login.

| Anuncia | No menciona |
| --- | --- |
| Pedir y cobrar en la mesa con TUU, con 10% de propina sugerida (video) | Repartir propinas entre garzones |
| Página propia de retiro y delivery, con Uber Direct (video) | Proveedores, compras, insumos o inventario |
| Ventas, pedidos y precios desde el celular del dueño | Facturas de compra |
| Pedidos por QR y kiosco, división de cuenta, cierre de caja | Turnos del personal |
| Español, mandarín y cantonés | Reservas y clientes frecuentes |

- Es **gratis con el uso de TUU**.
- El equipo de CoWorker instala el sistema y carga la carta. Puede usarse junto al sistema actual.
- Se compara con Garzoon, que según esa misma tabla ofrece "platos y recetas".

**Cautela:** un sitio puede anunciar funciones que todavía se están validando, y que no mencione algo no prueba que no exista. No sé cuántos restaurantes usan cada una.

### Diferencias con TUU Gastronomía

| | CoWorker | TUU Gastronomía |
| --- | --- | --- |
| Segmento | Restaurantes chinos con servicio a la mesa | Cafeterías, foodtrucks, comida rápida, restaurantes |
| Mesas y comandas | Sí | Sí |
| Delivery | Sí, según el caso | Su [ayuda][ayuda] menciona pedidos de delivery y retiro en cocina |
| Precio | Gratis con el uso de TUU | Incluido con la máquina |

**Inferencia:** la ventaja de CoWorker es la **especialización**: idioma, cartas extensas, forma de operar y red de proveedores de la comunidad.

## 6. Competencia

| Sistema | Precio de entrada mensual | Delivery propio | Dato relevante |
| --- | --- | --- | --- |
| [Fudo][fudo] | $25.500 + IVA | Sí, con pedidos por WhatsApp con IA y repartidores de Uber | 1,9% + IVA por venta online después de las primeras 25 |
| [Toteat][toteat] | $39.900 + 0,7% de la venta neta + IVA | Desde el plan Avanzado | Tiene [integración con Uber Direct][toteat-uber] |
| [Justo][justo] | UF 0,5 + IVA | Desde el plan Ecom, UF 2 + IVA | 7% por JustoDelivery y 1,8% + $500 por pago online (solo planes Ecom y 360; Inicia, Apps y PDV figuran con 0%) |
| TUU Gastronomía | Sin costo adicional | No encontré tienda propia para comensales | Mismo grupo |

Dos matices:

- **Justo es competidor y aliado.** Desde marzo de 2025 funciona dentro de las máquinas TUU y sincroniza compras a proveedores con inventario ([Techla][techla]).
- La comparación de Fudo la publica Fudo y la de Toteat, Toteat. Usé sus precios, no sus juicios.

## 7. Economía del delivery

Uber Eats publica para Chile comisiones de 25%, 27% y 29% con envío, y 20% para retiro ([Uber Eats][uber]; la página oficial no muestra los porcentajes sin elegir plan, pero coinciden con el [índice de comisiones][indice], que cita esa misma página). Rappi publica una tasa de lista de 30%, sujeta a confirmación ([índice][indice]). PedidosYa no publica una tasa estándar ([Buenú][buenu]).

Ejemplo propio con un pedido de $20.000, sin IVA sobre las comisiones:

| Canal | Costo para el restaurante |
| --- | --- |
| Uber Eats Lite, 25% | $5.000 |
| Canal propio, el comensal paga el envío | $298 |
| Canal propio, el restaurante paga el envío | $3.798 |

Supuestos: comisión TUU de 1,49% también en pagos online y envío de $3.500, la tarifa de [Justo][justo] hasta 3 km usada como referencia. No encontré una tarifa pública de Uber Direct para Chile.

**Inferencia:** el ahorro depende de **quién paga el envío**. Además, el canal propio no trae clientes nuevos por sí solo. Funciona mejor para convertir a los clientes que ya conocen el local.

## 8. Restricciones y contratos técnicos

### Propinas

El [artículo 64 del Código del Trabajo][art64] establece que el empleador:

- debe sugerir una propina de al menos 10%;
- no puede disponer de las propinas, descontarlas **ni distribuirlas**;
- debe entregar las pagadas con tarjeta en un máximo de 7 días hábiles.

La Dirección del Trabajo lo reiteró en 2023: la facultad es exclusiva de los garzones o trabajadores con funciones similares ([ORD. 1139][ord1139]). Un reparto automático debería ejecutar un acuerdo de los trabajadores, no una regla del dueño. Es decir, el reparto no es ilegal: lo que importa es quién lo decide. Un producto real requiere revisión legal.

### Pago online de TUU

La [documentación][pago-online] define un flujo que el prototipo puede simular con fidelidad:

1. El backend crea un intento de pago con monto, referencia única y URLs de retorno.
2. El comensal paga en la página de TUU.
3. TUU envía un **callback** `POST` con `x_result`: `completed`, `failed` o `pending`.
4. El backend verifica `x_signature` (HMAC-SHA256), el monto y la referencia.

Reglas que afectan el diseño:

- El callback es la fuente de verdad. La redirección del navegador no confirma un pago.
- TUU reintenta hasta 10 veces, así que el procesamiento debe ser **idempotente**: recibir dos veces el mismo aviso no debe crear dos pedidos.
- Los montos son en CLP.

### Pago presencial remoto

Un sistema externo puede enviar un cobro a una máquina TUU y consultar su estado: pendiente, enviado, cancelado, procesando, fallido o completado. La versión 2 admite clave de idempotencia ([Pago remoto][pago-remoto]).

## 9. Qué significa para las 8 opciones

Todo este cuadro es **inferencia**. Es un insumo para la matriz, no la matriz.

| # | Opción | A favor | En contra |
| --- | --- | --- | --- |
| 1 | Carta impresa | Muy alineada con el segmento bilingüe; fácil de mostrar al vender | Poco vínculo con pagos; se usa pocas veces |
| 2 | Garzón con máquina | Más pagos por TUU | CoWorker ya anuncia el cobro en la mesa; límite legal en propinas |
| 3 | Turnos | Útil para el dueño | Genérica y con poco vínculo con el ecosistema |
| 4 | Delivery propio | Aumenta ventas, usa la pasarela y suma comensales | CoWorker ya lo anuncia; hay que generar demanda |
| 5 | Proveedores | Conecta las compras con Openfactura y, más adelante, con AndCo.; CoWorker no la anuncia | Depende de proveedores que facturen |
| 6 | Clientes frecuentes | Ayuda a vender más a quienes ya conocen el local | Necesita datos de clientes; el delivery propio los genera |
| 7 | Restaurante en tu mano | Coincide con la idea del "CFO digital" | CoWorker ya tiene control a distancia |
| 8 | Reservas | Suma comensales | TUU Reserva ya cubre gran parte |

**Lectura:** las opciones 2 y 4 son las que más mueven pagos, pero CoWorker ya anuncia gran parte de ambas. La 5 es la que más agrega a lo que ya existe. La elección está en [Decisiones](03-decisiones.md#2-cásate-pololea-o-mátala).

### Preguntas para la entrevista

1. ¿Los restaurantes ya cobran en la mesa con TUU desde CoWorker?
2. ¿Qué pesa más hoy: conseguir restaurantes o evitar que se vayan?
3. ¿Cuántos clientes de CoWorker reciben sus facturas de compra en Openfactura?

## 10. Lo que no pude confirmar

- **CoWorker:** cantidad de clientes, abandono y uso real de lo que anuncia su sitio.
- **Clientes totales:** [una nota][startupslatam] habla de más de 100.000 negocios vinculados a Haulmer, mientras TUU publica más de 60.000. Podrían medir cosas distintas; uso la cifra de TUU.
- **Año de fundación:** aparecen 2016 y 2017. Uso 2017, la fecha del sitio de Haulmer.
- **Compra de Fpay:** [Chócale][chocale] la sitúa en marzo de 2025 y [La Tercera][latercera], en el cuarto trimestre.
- **Restaurantes chinos en Santiago:** el único conteo que encontré es de 2014, con 647 locales ([El Mostrador][mostrador]). Es demasiado antiguo para dimensionar el mercado.
- **Tarifas:** la comisión exacta de TUU para pagos online y el precio de Uber Direct en Chile.
- **Resultados de AndCo.:** no encontré cifras posteriores al lanzamiento.
- **Partners:** el valor de la tarifa preferencial. La página explica el modelo, pero no publica cifras ([Alianzas][alianzas]).

[coworker]: https://coworkerpos.cl/landing
[tsj]: https://www.startupjournal.io/article/haulmer-lanza-andco-cuenta-digital-pymes-chile-neobanco
[quienes]: https://www.haulmer.com/quienes-somos/
[perfil]: https://fintechile.org/noticias/factura-us-34-millones-y-pocos-lo-conocen-san-feng-el-chileno-taiwanes-detras-de-haulmer
[zoom]: https://www.zoomtecnologico.com/2026/04/01/soluciones-tuu-2026/
[latercera]: https://www.latercera.com/emprendimiento/noticia/de-curico-al-mundo-la-apuesta-de-haulmer-por-digitalizar-a-los-pequenos-negocios/
[chocale]: https://chocale.cl/2025/10/haulmer-entra-al-mercado-de-tarjetas-de-prepago-tras-comprar-fpay-de-falabella/
[startupslatam]: https://startupslatam.com/haulmer-adquiere-apanio-y-construye-un-ecosistema-fintech-para-pymes/
[tuu]: https://www.tuu.cl/
[gastro]: https://www.tuu.cl/productos/gastronomia
[gastrolanz]: https://presslatam.cl/2026/09/nos-estamos-volviendo-impacientes-el-auge-del-autoservicio-cambia-la-experiencia-de-comer-en-chile/
[reserva]: https://www.tuu.cl/productos/reserva
[kiosco]: https://www.tuu.cl/dispositivos/kiosco-de-autoatencion
[link]: https://www.tuu.cl/funcionalidades/link-de-pago
[checkout]: https://www.tuu.cl/funcionalidades/checkout-ecommerce
[adelanto]: https://www.tuu.cl/funcionalidades/adelanto-de-dinero
[andco]: https://www.tuu.cl/andco
[of]: https://www.openfactura.cl/
[conecta]: https://www.tuu.cl/conecta
[apanio]: https://apanio.com/
[comisiones]: https://maquinaparatarjetas.cl/tuu/comision-tuu/
[precios]: https://www.tuu.cl/precios/comisiones-y-abonos
[alianzas]: https://www.tuu.cl/partners/alianzas
[aviso]: https://www.takealuk.com/job_offers/full-stack-software-engineer-haulmer-chile
[ayuda]: https://help.tuu.cl/productos/93c77KwpDi8NRzmV7v2nUy
[fudo]: https://blog.fu.do/c%C3%B3mo-elegir-un-sistema-para-tu-restaurante-en-chile-en-2026-4-opciones-comparadas
[toteat]: https://toteat.com/comparacion/toteat-vs-fudo
[toteat-uber]: http://toteat.com/productos/integraciones/integraciones-detalle/uber-direct
[justo]: https://www.getjusto.com/planes
[techla]: https://techla.pro/2025/03/06/alianza-entre-haulmer-y-justo-permitira-a-los-restaurantes-optimizar-su-operacion-al-sincronizar-la-compra-de-insumos-con-su-inventario/
[uber]: https://merchants.ubereats.com/cl/es/pricing/
[indice]: https://www.chejefe.com/indice-comisiones-delivery-latam
[buenu]: https://buenu.cl/blog/comisiones-pedidosya-rappi-uber-eats-chile-2026
[art64]: https://www.suseso.gob.cl/612/w3-propertyvalue-71138.html
[ord1139]: https://dt.gob.cl/legislacion/1624/w3-article-124772.html
[pago-online]: https://developers.tuu.cl/docs/payment-intent
[pago-remoto]: https://developers.tuu.cl/docs/pago-remoto
[mostrador]: https://www.elmostrador.cl/cultura/2014/08/05/la-comida-asiatica-ocupa-el-mayor-numero-de-restaurantes-en-santiago-de-chile/
