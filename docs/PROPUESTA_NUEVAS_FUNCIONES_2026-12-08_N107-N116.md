# Diez funcionalidades nuevas, N107-N116 (8/12/2026, tercera conversación del día)

> **Solo documentación.** Regla permanente de `CLAUDE.md` (D-N80): análisis crítico y diez funcionalidades **nuevas** en cada conversación.
> Sigue a N97-N106 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-08_N97-N106.md`). La congelación D-N74 sigue en su regla 1: **todas van a
> «Después de enseñarla»** y ninguna se construye sin el «sí» del hogar. Antes de proponer se han repasado N1-N106 y las 120 capacidades de
> `docs/gobierno/capacidades.json`, y cada candidata se ha buscado en el código (§3). Donde una idea toca algo que existe, se dice y se propone
> como mejora de eso. Sin cifras del hogar.

## 0. Análisis crítico

1. **La app está saturada, y el ritmo de propuestas ya supera al de uso.** Hoy hay 120 capacidades, 188 titulares, 150 motores `canonical-*`
   (el techo de ARQ-3), `app.js` con 32.154 líneas, 264 archivos `.js` en la raíz y 21 archivos `BACKLOG*.md`. Del 30/11 al 8/12 se han
   propuesto unas 90 funciones (N25-N116); hoy, con tres conversaciones, han sido 30. Mientras tanto, la medida real de uso sigue siendo **un solo
   informe de N26 de un solo día** en un solo iPhone. **Cuestiono la regla de D-N80 tal como está:** diez por conversación, y no diez por semana,
   genera más ideas de las que el hogar puede leer, y las ideas que nadie lee no son gratis, porque diluyen las buenas. Propongo **D-N88 (b)**:
   mantener el análisis crítico en cada conversación, pero las diez funcionalidades **una vez por semana** (o «hasta diez», con un mínimo de
   cinco). La decisión es del hogar; yo la cambiaría.
2. **El problema número uno sigue siendo de datos, no de funciones.** El diagnóstico del 8/12 (`docs/DIAGNOSTICO_PREVISION_2026-12-08.md`)
   concluye que la previsión es optimista porque el plan no recoge el gasto con tarjeta y porque cuenta un cobro mensual inflado. Ninguna función
   nueva lo arregla. Lo que sí ayuda es **acortar el ciclo de diagnóstico**. Hoy ha requerido capturas, tablas que el hogar tiene que transcribir
   y una tabla («Partidas a revisar») que todavía no ha llegado. **N109** va a eso.
3. **La copia de seguridad viaja sin cifrar.** `downloadBackupEnvelope` (`app.js:1682`) descarga todo el hogar en un JSON en claro, que acaba en
   «Archivos», iCloud Drive o un correo. Los documentos de Deuda ya se cifran (`p2-ui.js:632`, `P2PrivateStore.encrypt`): la app protege lo
   menos sensible y deja en claro lo más sensible. Es la incoherencia de privacidad más clara que he encontrado, y la corrige **N107**.
4. **Calidad visual medida con Impeccable (instalado hoy, #769).** `impeccable detect` sobre `index.html`, `tema-v2.css`, `rediseno-v3.css` y
   `design-tokens.css` da **84 hallazgos** y 3 avisos. Sumando ambos: 35 «barra lateral en una caja redondeada», 25 de relleno insuficiente,
   8 de borde de acento, 5 tarjetas dentro de tarjetas, 4 de contraste bajo (2 hallazgos y 2 avisos en el límite: 4,49 y 4,4 sobre 4,5:1),
   3 de texto de control pequeño, 2 de letra diminuta, 1 de interlineado, 1 de rayas decorativas y la fuente Inter como «muy usada». **Lectura crítica:** es un análisis estático, no de la pantalla
   pintada; buena parte de las barras laterales y la fuente Inter vienen de las referencias de Claude Design (`docs/rediseno/referencias/`),
   que mandan, y **no se tocan por gusto de una herramienta**. Lo accionable es lo de accesibilidad (contraste, letra pequeña) y las tarjetas
   anidadas. Va en **N115**, con un trinquete para que la cifra no suba.
5. **Las banderas siguen acumulándose:** `?agenda=1` (5/12) y `?v3=1` (8/12). Solo `?v3=1` tiene fecha (el 13/12). **N114** convierte «Funciones
   en prueba» en el sitio donde cada bandera tiene fecha y voto.
6. **La segunda persona puede mirar pero no preguntar.** Con «Solo mirar» (N103) el candado ya es un mecanismo, pero quien consulta no tiene
   forma de dejar una duda pegada a una cifra: la duda se pierde o llega por WhatsApp sin contexto. **N113**.
7. **Lo que no propongo, y por qué:** modo oscuro (ya existe, `prefers-color-scheme` en `design-tokens.css`), dinero parado (WP-42, «¿Dónde va
   el próximo euro?»), compras con tarjeta por ciclo (WP-30, `canonical-card-cycles.js`), comisiones raras (WP-36, «Cosas raras») y eventos que
   cruzan partidas (`eventos`). Todas estaban en mi primera lista y ya existen.

## 1. Las diez

### N107 · Copia de seguridad cifrada con una frase · **APROBADA (D-N88 a): a «Después de enseñarla», la primera**
- **Sección:** Ajustes › Datos › «Descargar una copia» (mejora de `copia-seguridad`) y «Probar la copia» (N36).
- **Problema:** la copia es un JSON en claro con todo el hogar (saldos, deudas, nóminas, nombres). Se guarda en sitios que se sincronizan o se
  reenvían. Quien tenga el archivo lo lee todo.
- **UX/UI:** el botón de siempre abre una hoja con dos opciones. La primera, preseleccionada: **«Cifrada (recomendada)»**, con un campo «Frase
  para abrirla» (mínimo 12 caracteres, con indicador de fuerza y botón de mostrar). La segunda: «Sin cifrar (para abrirla en otro programa)». El
  archivo cifrado se llama `finanzas-casa-copia-AAAA-MM-DD.cifrada.json`. Al restaurar o al «Probar la copia», si el archivo está cifrado, se
  pide la frase; si es incorrecta: «Esa frase no abre esta copia. No se ha tocado nada.», sin decir si falta poco. Aviso fijo y sin alarma: «Si
  olvidáis la frase, esta copia no se puede abrir. Nadie puede recuperarla, tampoco la app.». A 390 px, la hoja ocupa la pantalla y el campo
  recibe el foco sin que el teclado tape el botón. En el escritorio, Intro descarga.
- **Técnica:** WebCrypto (AES-GCM y PBKDF2 con sal e IV aleatorios en la cabecera). Se reutiliza `P2PrivateStore.encrypt/decrypt`. Sin
  servidor.
- **Retira/pliega:** nada; cambia el valor por defecto.
- **Dependencias:** ninguna. **Riesgo:** frase olvidada, igual a copia perdida. Para mitigarlo, «Probar la copia» con la frase justo después
  de descargarla y un recordatorio de probarla una vez al mes.
- **Voto:** **alta**. Es la única de las diez que cierra un riesgo real sin añadir pantalla.

### N108 · «Pegar del banco»: apuntar un gasto pegando el aviso del banco
- **Sección:** Hoy › «+ Registrar gasto» y el Atajo del iPhone (mejora de `registrar-gasto` y `atajo-iphone`).
- **Problema:** entre extracto y extracto, el gasto con tarjeta se apunta a mano (importe, concepto, fecha, partida), y por eso a menudo no se
  apunta. Es justo el gasto que el plan no recoge (diagnóstico del 8/12).
- **UX/UI:** un botón «Pegar del banco» encima del formulario. Lee el portapapeles al tocarlo (nunca solo) y reconoce avisos del tipo «Compra
  de 23,40 EUR en MERCADONA con tarjeta *1234 el 08/12». Rellena importe, fecha, comercio y tarjeta, y propone la partida con las reglas que ya
  existen. Todo queda editable y nada se guarda sin «Guardar». Si no lo reconoce: «No reconozco este aviso. Rellenad el gasto a mano; el texto
  queda en Concepto.». Los perfiles de aviso se aprenden como los perfiles de extracto (`extracto-perfiles-ui.js`): con un ejemplo, se marcan
  importe y comercio.
- **Retira:** nada; acorta un formulario que ya existe.
- **Dependencias:** **dos o tres avisos reales de cada banco del hogar** (textos anonimizados) para las pruebas. Sin ellos no se construye.
- **Riesgo:** la conciliación al importar el extracto. Se resuelve como la captura de la hoja (`captura-duplicados`): lo pegado es
  provisional hasta que llega el movimiento.
- **Voto:** **media-alta**. Ataca el dato que falta, no la pantalla.

### N109 · «Preparar diagnóstico»: los datos de la previsión, listos para pedir ayuda · **APROBADA (D-N88 a): a «Después de enseñarla»**
- **Sección:** Plan › Previsión › «¿Me fío?» (pie) y Ajustes › Uso de la app (junto al informe de N26; mejora de `informe-para-pegar`).
- **Problema:** diagnosticar la previsión el 8/12 requirió capturas de cinco pantallas y tablas transcritas, y una sigue pendiente. El informe
  de N26 no sirve para esto porque solo lleva agregados de uso.
- **UX/UI:** un botón «Preparar diagnóstico» abre una vista previa legible de lo que se va a copiar: por partida, el previsto de los 12 meses
  siguientes, los reales de los 6 anteriores, su naturaleza y su día de cargo; las tarjetas con su fila; el último saldo y extracto, y las
  ocurrencias de la Agenda que cruzan el suelo. Hay dos interruptores: **«Escalar los importes»** (lo multiplica todo por un factor aleatorio
  que no se guarda; las proporciones se mantienen y las cifras reales no salen) y «Quitar los nombres de las partidas». Después, «Copiar» o
  «Descargar». Nada sale sin ese toque. Vacío (sin plan): «Todavía no hay previsión que diagnosticar.».
- **Retira:** las capturas como forma de diagnóstico y la tabla pendiente («Partidas a revisar»).
- **Dependencias:** ninguna (los datos ya están en el navegador). **Riesgo:** privacidad. Por eso hay vista previa, la escala va activada por
  defecto y nada sale sin un toque.
- **Voto:** **alta**. Acorta el ciclo que más tiempo está costando.

### N110 · «Revisar mis datos»: la coherencia de todo, en un toque
- **Sección:** Ajustes › Datos (mejora del recuento de filas huérfanas que ya hace Deuda, `views/deuda.js:2298`).
- **Problema:** las incoherencias aparecen por sorpresa en otra pantalla: una tarjeta sin fila de liquidación, un contrato cuya cuota no está
  en el plan, reglas que se contradicen, movimientos con fecha futura, el mismo movimiento en dos extractos o partidas sin movimientos ni
  previsto.
- **UX/UI:** el botón «Revisar mis datos» da una lista de hallazgos agrupados por gravedad («Cambia cifras», «Ordena», «Solo aviso»). Cada
  hallazgo lleva una frase, su recuento y **un enlace a la pantalla donde se arregla**. La app no corrige nada sola. Sin hallazgos: «Todo
  cuadra: 0 de 9 comprobaciones con algo que mirar.», con la fecha. Durante la comprobación se ve una línea de progreso, no un esqueleto.
- **Retira:** los avisos sueltos de incoherencia que hoy viven en cada pantalla, que pasan a enlazar aquí.
- **Riesgo:** falsos positivos. Cada comprobación tiene su prueba con el hogar sintético (`tools/synthetic-bank-statement.mjs`).
- **Voto:** **media-alta**, y la primera tras N107 y N109.

### N111 · «Lo que os ha costado el dinero en 2026»
- **Sección:** Cierre › «2026 en una página» (`anyo-en-una-pagina`), con un enlace desde Deuda.
- **Problema:** nadie suma lo que cuesta el dinero en un año: intereses de préstamos y tarjetas, comisiones y descubiertos. Esa cifra es la que
  da sentido a la decisión del crédito (D-N69), que hoy se discute sin ella.
- **UX/UI:** una cifra grande, desglosada por entidad y tipo (intereses, comisiones, descubierto), con la comparación «Esto es N meses de
  [la partida más parecida en importe]». Debajo, «Lo que se podía evitar», que solo enlaza a «Cosas raras» y a Deuda › Plan; la sección no
  decide nada. Cuando falta un dato (la parte de intereses de una cuota), dice «aproximado» y por qué. Sin deuda ni comisiones: no aparece.
- **Retira:** nada. **Dependencias:** que los movimientos de intereses estén clasificados (B1 de la hoja del hogar).
- **Riesgo:** si la clasificación es pobre, la cifra sale por debajo de la real. Por eso enseña cuántos movimientos ha mirado.
- **Voto:** **media**, con fecha: útil en el cierre de diciembre y en enero, que es cuando se muestra «2026 en una página».

### N112 · Ficha de un bien: lo que cuesta de verdad el coche (o la casa)
- **Sección:** Inversión › Patrimonio neto (mejora de `eventos`: un «evento» sin fecha de fin ligado a un bien).
- **Problema:** el coste de un bien está repartido entre partidas (cuota, seguro, ITV, taller, combustible, aparcamiento), y nadie lo ve
  junto. Sin esa cifra no se decide bien ni vender, ni cambiar de coche, ni amortizar.
- **UX/UI:** en el bien, «Qué cuesta tenerlo»: cuánto al mes y al año, desglosado. Los movimientos se asignan con las mismas reglas que un
  evento. Con kilómetros opcionales, también el coste por kilómetro. Vacío: «Ponedle sus movimientos como a un evento.».
- **Retira:** nada; **añade superficie**.
- **Voto:** **baja**. Es interesante, pero el hogar no lo ha pedido nunca; si el hogar quiere menos superficie, es la primera en caer.

### N113 · Preguntas de quien consulta, pegadas a la cifra
- **Sección:** toda la app con «Solo mirar» activo (N103), empezando por Hoy y Previsión (mejora de N15, «modo consulta»).
- **Problema:** quien consulta no puede escribir, que es lo que se quería, pero tampoco puede preguntar con contexto.
- **UX/UI:** con «Solo mirar», mantener pulsada una cifra (en el escritorio, el menú contextual) ofrece «Preguntar por esto». Se abre una hoja
  con la cifra, la pantalla y la fecha ya escritas y un campo de texto. «Copiar la pregunta» compone un mensaje («Sobre "Punto más bajo:
  …" en Previsión, el 8/12: ¿…?») para pegarlo en el canal que use el hogar. **No guarda nada** en el dispositivo, así que es compatible con el
  candado. Sin «Solo mirar»: no aparece.
- **Retira:** nada. **Dependencias:** N103 (hecha). **Riesgo:** gesto poco descubrible; con una línea la primera vez que se activa el candado
  basta.
- **Voto:** **media**. Vale lo que valga la entrevista de N15: si quien consulta no pregunta, sobra.

### N114 · Funciones en prueba con fecha de caducidad y voto
- **Sección:** Ajustes › Funciones en prueba (mejora de `funciones-en-prueba`).
- **Problema:** las banderas (`?agenda=1`, `?v3=1`) viven en la URL, sin fecha visible, y su graduación se decide fuera de la app. Cada bandera
  duplica lo que hay que probar.
- **UX/UI:** cada función en prueba lleva su fecha de decisión («Se decide el 13/12») y tres botones: «Quedármela», «Quitarla» y «Aún no lo
  sé». El voto se suma al informe de N26 (nada sale sin copiarlo). Pasada la fecha sin decisión, la tarjeta se pone en ámbar y la siguiente
  sesión de desarrollo la lleva a la hoja del hogar. Sin funciones en prueba: la sección no aparece.
- **Retira:** a medio plazo, las banderas de URL, que pasan a ser interruptores de aquí.
- **Voto:** **media-alta**: barata, y reduce superficie en vez de añadirla.

### N115 · Calidad visual medida: arreglar lo accesible y no dejar que suba · **(a) HECHA el 8/12 (D-N88 c)**
- **Sección:** toda la app en tema v2 (no es una pantalla nueva).
- **Problema:** el §0.4 recoge 84 hallazgos estáticos. Los que afectan a la lectura son el contraste por debajo de 4,5:1 (la barra superior y
  un texto secundario de `index.html`), la letra diminuta (5 casos entre letra y controles) y las tarjetas dentro de tarjetas (5).
- **Propuesta:** (a) arreglar contraste y letra pequeña, lo que cuenta como **arreglo E1 de accesibilidad**, no como función nueva; (b) en
  las 5 tarjetas anidadas, mirar cada una contra `docs/rediseno/referencias/` y aplanarla solo si el diseño no la pide; (c) añadir un
  **trinquete en el CI** (como el de N38): la cuenta de `impeccable detect` por regla no puede subir. Las barras laterales y la fuente **no se
  tocan**, porque vienen del diseño.
- **Retira:** ruido visual. **Riesgo:** la herramienta es de terceros y su versión cambia sus reglas. El trinquete fija la versión.
- **Voto:** **media**; (a) puede ir ya como arreglo si el hogar lo autoriza.

### N116 · «El día que vais justos», aprendido del pasado
- **Sección:** Plan › Previsión › «¿Llego?» (mejora de `cambiar-dia-recibo` y de la banda de caja, que miran hacia delante).
- **Problema:** la banda de caja calcula la probabilidad de bajar del suelo en 30 días, pero no dice que **cada mes** el saldo toca fondo el
  mismo día por la misma razón (tres recibos antes de la nómina). Ese patrón se ve en los extractos pasados y no se enseña.
- **UX/UI:** una línea: «En los últimos 6 meses, el saldo más bajo cayó 5 veces entre el 26 y el 29, antes de la nómina.», con «Ver qué
  recibos caen esos días», que lleva a «Cambiar el día de un recibo» con esos recibos preseleccionados y su viabilidad. Con menos de 4 meses de
  extractos: no aparece.
- **Retira:** nada. **Dependencias:** 4-6 meses de extractos importados.
- **Voto:** **baja-media**. Es útil, pero cambiar el día de un recibo es una gestión con el banco que el hogar hace pocas veces.

## 2. Orden que propongo (cuando se descongele) y lo que cuestiono

1. **N107** (copia cifrada) y **N109** (diagnóstico): protegen y desatascan. Antes que ninguna otra.
2. **N115 (a)**, como arreglo de accesibilidad, si el hogar lo autoriza ya.
3. **N110** y **N114**: ordenan lo que existe.
4. **N108**, cuando lleguen los avisos reales del banco; **N111**, para el cierre de diciembre o enero.
5. **N113**, tras la entrevista de N15; **N116** y **N112**, las últimas (mi voto para N112: descartar si el hogar quiere menos superficie).

**Lo que cuestiono de mi propia lista:** N112, N113 y N116 añaden más de lo que retiran. Y, como en N97-N106, **ninguna arregla la causa de fondo
de la previsión optimista**: eso es corregir los datos (D-N85, hasta el 11/12) y N58/N77.

**D-N88, lo que se pide:** (a) ¿qué de N107-N116 pasa a «Después de enseñarla»?; (b) ¿las diez propuestas pasan a ser semanales o «hasta diez»
(§0.1)?; (c) ¿N115 (a) va ya como arreglo de accesibilidad?

**D-N88 respondida el 8/12: «N107 y N109 sí, semanales, y arregla N115 (a)».** (a) N107 y N109 a «Después de enseñarla»; las otras ocho
quedan como propuesta. (b) Las diez propuestas, una vez por semana (`CLAUDE.md`). (c) N115 (a) hecha (§4).

## 4. N115 (a), hecha el 8/12

**La medida estática del §0.4 engañaba:** `impeccable detect` leyó `index.html` sin ejecutar su JavaScript, así que midió los colores del
tema **clásico** (`#0f8f8c`, `#a9b1bf`, `#64727b` son tokens de `styles.css`), no los del v2. La medida buena se hizo con la app servida y
pintada: **axe (`color-contrast`) en 14 pantallas del tema v2, claro y oscuro, a 390 y 1440 px**, más un recorrido de todo texto visible por
debajo de 11 px. **Antes: 134 nodos en 26 combinaciones por debajo de 4,5:1 y 9 tipos de texto de menos de 11 px. Después: 0 y 0.** El
contraste llevaba excluido de las pruebas de axe desde agosto (OPT-4, «necesita una auditoría propia»).

Lo arreglado (solo en el v2, bloque «N115 (a)» al final de `tema-v2.css`; el clásico no cambia):
- **Colores de texto en oscuro:** rojo, verde y verde de los antetítulos se quedaban entre 4,1 y 4,46:1; ahora tienen tokens de texto propios
  (`--v2-texto-*`), con el mismo tono y más luz. No se tocan `--red`, `--green` ni `--teal`, porque también son fondo de botones con texto blanco.
- **Fallos del modo oscuro:** la primera columna fija de las tablas (filas pares) y las cabeceras seguían con `#fafbfc`/`#edf3f5`, así que
  quedaba texto claro sobre casi blanco (1,1:1). Los botones con fondo de tinta o de acento quedaban en blanco sobre claro (1,2-1,8:1).
- **Texto secundario sobre fondos teñidos** (recuadros de Registrar y del resumen de Partidas), enlaces sin estilo en las notas de KPI.
- **Letra mínima de 11 px:** insignias (10,5), `small` (10-10,8) y el signo de impacto del préstamo (10).

Lo vigila `tests/opt4-axe-accessibility.spec.cjs` («N115», 4 casos), que es firme: un color o un tamaño nuevo que no llegue rompe ahí. **Sigue
fuera** (N115 b y c, sin aprobar): las tarjetas anidadas, el relleno y el trinquete de `impeccable detect`, que con esta lección debería
medir la app pintada y no el HTML.

## 3. Comprobado en el código antes de proponer

| Candidata | Búsqueda | Resultado |
|---|---|---|
| Copia cifrada | `crypto.subtle`, `encrypt`, `downloadBackupEnvelope` | La copia, en claro (`app.js:1682`); solo se cifran los documentos de Deuda (`p2-ui.js:632`) |
| Pegar el aviso del banco | `clipboard`, `pegar` | Solo se copia al portapapeles (diagnósticos, informes); no se lee para registrar |
| Revisar mis datos | `integridad`, `huérfan` | Solo el recuento de filas huérfanas de Deuda (`views/deuda.js:2298`) |
| Coste del dinero del año | `intereses pagados`, `coste del dinero` | No existe |
| Coste de un bien | `coste total`, `por kilómetro` | No existe; `eventos` es lo más cercano |
| Modo oscuro, dinero parado, compras por ciclo, comisiones | capacidades y CSS | **Existen**: descartadas (§0.7) |
