# Estado vivo · lectura de arranque (una página)

> Creada el 30/11/2026 (N32, D-N67 f). **Se lee primero, en menos de cinco minutos.** Es un índice y un estado, no un historial: el detalle de cada
> cosa está en `PROJECT_STATE.md` (lo reciente), en `docs/historial/` (lo archivado) y en `docs/rediseno/ESTADO.md` (la pantalla que se toque).
> **Se actualiza al cerrar cada sesión** (las líneas marcadas «ACTUALIZAR»). Límite: menos de 150 líneas (`tests/n32-estado-vivo.test.cjs`).

## 1. Dónde estamos (ACTUALIZAR)

- **`main`:** N31 publicada (`31ae03d`, #747, 4/12), la lista D-N74 (`7e50611`, #746), N25 (`7b26593`, #745), N61 (`7a1b0b9`, #744) y N59 (`ff7385f`, #743); N46 retirada en su PR. Antes, el de N35-N44 (1/12); ver `PROJECT_STATE.md` (entrada del 1/12). Antes: `25c02cc` (propuesta N35-N44, #731) y `d3a279b` (N32, #730).
- **Pruebas:** `npm test` **7.307/7.307** tras `npm ci`. Superficie: **188 titulares**, Ajustes 59 (D-N53: sin superficie nueva hasta el 14/1).
- **8/12 (3): diagnóstico con las capturas y N90 hecha (arreglo E1, D-N81).** `docs/DIAGNOSTICO_PREVISION_2026-12-08.md`: la previsión a 12 meses es **optimista de forma estructural** (el plan no recoge el gasto con tarjeta y cuenta un cobro mensual muy por encima de lo que llega); H3, H4 y H6 confirmadas, H5 descartada (esa fila es el mayor ingreso inflado), H7 explicada (pagos sin día puestos el 8 por convención + saldo más reciente que el extracto). **N90:** una línea en el punto más bajo y en la Agenda dice de qué saldo y extracto parte, el día 8 por convención y el posible doble descuento; no cambia cifras. **Respondidas (hoja):** D-N78 (a) «tal cual» (antes del diagnóstico: **se pide reconsiderar, D-N85**), D-N81 sí, D-N82 con N77 el 23/12, D-N83 no por ahora, D-N84 orden propuesto. **Pedidas:** D-N85 (reconsiderar D-N78), D-N86 (levantar el freno solo para «Usar lo medido…») y qué es el cobro de la fila de Hacienda. Siguiente decisión libre: **D-N87**.
- **8/12 (2): D-N80 respondida: la regla de las diez propuestas, permanente en `CLAUDE.md` y sin E2.** En cada conversación, análisis crítico y **diez funcionalidades nuevas** (antes, durante la congelación, solo puntos de la lista o recortes); se proponen, pero **no se construye ninguna sin el «sí» del hogar** (E1 sigue). Las primeras: **N87-N96** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-08_N87-N96.md`). **Sin capturas todavía** (el hogar, 8/12: «todavía no»): no hay diagnóstico de H5-H7 y **D-N78 se pide con lo que hay** (recomendación: (c) 22/12). 
- **8/12: capturas del hogar y las diez tareas N65-N74 preparadas (solo documentación).** `docs/TAREAS_N65-N74_DESDE_2026-12-23.md`: criterios de aceptación y orden de D-N75 (d), **sin construir antes del 23/12** (D-N75 a = opción 2; regla E). Lo visto: **Hoy ya lleva cifras de la previsión** (D-N78 b, «solo Hoy», no evita la previsión); la Agenda enseña un mes más que «Ajustar 12 meses» (candidato E1, sin probar); **B3 en pausa** (la extra de un mes no estaba en la hoja); el variable medido es sobre todo gasto de tarjeta, pero con error mensual grande; la fila de Hacienda parece solo pasado (falta su tabla); **las salidas del plan no cuadran con lo medido** y la Agenda marca el 8/12 bajo el suelo. Freno del hogar sin cambios. Falta del hogar: tabla «Partidas a revisar», resto de «Qué hay dentro», real del ingreso con extras, Agenda › Pagos › 30 días, fecha del último extracto. **D-N78 sigue sin responder** (provisional: 22/12); **D-N79 respondida (8/12): sí, N75 y N77 antes de N66** (orden en el documento de tareas, §4).
- **7/12 (3): N86, la comprobación de versión corre sola tras cada despliegue.** `pages.yml` tiene un trabajo `availability` tras `deploy` que comprueba que el sitio sirve el commit desplegado; si no, el run de Pages sale en rojo (no deshace nada). Primer caso real (fusión de su PR, 7/12): **verde**, «Publicada la versión esperada: 9c4bdd0» a la primera. Sin cambios en la app. Detalle: propuesta §10.6.
- **7/12 (2): N85, «Published availability» ya comprueba qué versión sirve** (antes solo que el sitio respondía). Compara `version.json` con el commit esperado; rojo solo si el despliegue de ese commit terminó bien y el sitio sirve otra versión; aviso si sigue en curso. Se puede lanzar a mano con `expected_sha`. Sin cambios en la app. Detalle: propuesta §10.5. Desde el contenedor no se puede leer el sitio (proxy 403): la prueba es la del workflow.
- **7/12: B3 enseñó cuatro límites de «¿Me fío?» y «Ajustar» (solo documentación).** Hipótesis leídas en el código, **sin confirmar**: la cabecera es retrospectiva (ajustar el futuro no la mueve), «Ajustar» no enseña el suelo, **posible fallo E1: escribe 12 meses y deja lo posterior como estaba**, y el orden con N58 importa. **Freno en la hoja del hogar:** ningún «Ajustar» más, ni «Usar lo medido…desde enero», ni «Usar el día N», ni «Apartar» hasta el diagnóstico. **8/12:** capturas de la Agenda (12 meses › Cobros), «Qué hay dentro» del variable y la fila de Hacienda; con ellas se pide **D-N78** (12/12: tal cual, solo Hoy o 22/12). Propuestas **N75-N84** en `docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md` §10, todas «Después de enseñarla».
- **6/12 (5): D-N77 respondida («1 sí, 2 fuera, 3 el sábado 12»).** **Se enseña el sábado 12/12**; el 22/12 queda para declararla cerrada (D1). C3 fuera de esta vuelta. Queda del hogar: B3 de la hoja y A3 hoy; el 10-11/12, informe de N26, extracto (B4) y suelo (B2). Si el informe trae un fallo, se vuelve al 22/12. **Siguiente decisión libre: D-N78.**
- **6/12 (4): B3 resuelto y D-N76 respondida («1, pásalo a la mediana»).** El cobro de enero es el alquiler del local (día aprendido, bien); su importe estaba inflado por la extra de impuestos de dos veces al año, repartida en todos los meses por «Ajustar 12 meses» (N56 con la media, D-N71). **Arreglado:** «¿Me fío?» compara el mes típico (mediana) y «Ajustar» lleva lo previsto **de aquí en adelante** al mes típico real (antes miraba el plan pasado y volvía a proponer la misma suma). El de febrero es el cobro de fecha y cuantía inciertas. El hogar corrige sus datos con la hoja. **Siguiente decisión libre: D-N77.**
- **6/12 (3): arreglada la caída de Chromium al cerrar una prueba ya pasada** (la que tumbó el despliegue de #752, «Test ended»): el helper `navegador-resiliente.cjs` cierra él el contexto y, si el navegador entero se cae con la prueba ya en verde, deja un aviso y la siguiente lo relanza; si la prueba había fallado, falla igual. Sin cambios en la app.
- **6/12 (2): respuestas del hogar (hoja).** **Hechas A1, A2, B1 y C1** (según el hogar; el informe de N26 del 18-20/12 lo confirma) y, por su criterio, **C2**. **D-N75 respondida entera:** (b) sí, (c) sí, (d) las diez (N65-N74). Las acciones de la Agenda, desde el 23/12 (cambian cifras). **B3:** «míralo conmigo»: la hoja le pide tres datos de la Agenda. Quedan: B3, B2+B4 el 21/12, C3 el 14/12 y la ventana de D1. **Siguiente decisión libre: D-N76.**
- **6/12: B2 pospuesto a medias** (el hogar: «me queda solo [B2], si lo podemos posponer, genial»): «Ajustar 12 meses» después de enseñarla; el cobro incierto a 0 y el vistazo al suelo, el 21/12 tras B4. La hoja del hogar, actualizada. **Falta su texto de «Copiar mis respuestas»** (B3, D-N75 b-d y qué tareas ha hecho): no se marca nada como hecho sin él.
- **5/12: refactor de la Previsión.** Propuesta `docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md` (#750) y **D-N75 (a) respondida: «opción 2»**. Hecha la **fase A de N65**: la Agenda de movimientos futuros, **solo con `?agenda=1`** (sin la bandera la Previsión no cambia), solo lectura, en el sitio de «Lo que viene»: día, por qué ese día, certeza y saldo después, con filtros y búsqueda. Motor `canonical-ocurrencias.js` (**150**). **Después, preparación de la fase B** (también tras la bandera, solo lectura): cada línea con su partida, sus tres últimos reales y si el día es prudente u optimista y el importe se aparta más del 10 %. **Hoja para el hogar** (artefacto «Hoja del hogar 22/12»: sus tareas paso a paso y las preguntas, con «Copiar mis respuestas»). Pendiente: D-N75 (b)-(e). B3: el nombre del cobro del 2/1 se lee en «Lo que viene en 90 días» (o en la Agenda). **Siguiente decisión libre: D-N76.**
- **4/12 (noche, 3): N46 retirada (C4, reversible) y arreglado «0 €/hoy» en el eje de la Previsión.** B5 ✅ («noviembre ya está firmado»). **A3: opción 1** (en un dispositivo con la sesión del hogar, tres condiciones): la invitación «Solo lectura» tampoco comparte los datos (RLS). **C4 ✅ (5/12):** revisado `#visual-detail`, no enseña cifras de ejemplo (corrección: el 4/12 se dijo que sí); el hogar: «no lo toques». B3: el 1/1 el plan no mueve nada; falta el nombre del cobro del día siguiente.
- **4/12 (noche, 2): C2 hecho (N31 «¿Qué es esto?»: seis términos de Hoy y Previsión).** B1 no necesita código. **A3: el enlace A19-1 no enseña la app; la vía es invitar al hogar compartido con «Solo lectura», sin probar nunca (E10).**
- **4/12 (noche): D-N74 respondida («Ok a lo que propones»). Hay lista de «app cerrada» y CONGELACIÓN:** `docs/APP_CERRADA_D-N74.md`. Solo se construye lo que está en ella, más arreglos de fallos; el crédito queda fuera; la segunda persona solo consulta (vía corregida después: ver A3 en la lista); objetivo **22/12**, reserva **10/1**; umbrales 90 % con partida y 10 % de desviación. **Siguiente decisión libre: D-N75.**
- **4/12 (mediodía):** primer **informe de N26** (un iPhone: pestaña de Safari, nube activa, sin copia; el uso, de un solo día, no se interpreta). **D-N73 respondida** («1 no la había usado, 2 sí N25, 3 de momento solo lo uso yo hasta que la app esté cerrada para enseñarla»). Hecha **N25**: aviso de la pestaña de Safari en Hoy y Ajustes, con «Descargar copia ahora», los pasos para la pantalla de inicio y `persist()` una vez. Siguiente decisión libre: **D-N74**.
- **4/12 (tarde):** **D-N72 respondida** («N61 sí»). Hecha **N61**, Previsión en tres preguntas (¿Llego?, ¿Por qué ha cambiado?, ¿Me fío?); plan B y mapa de pagos, en «Más herramientas» plegado (se abre si salta el plan B). 390 px: 4.806 → 3.016 px de alto, superficie −2 titulares (Plan › Previsión de 3 a 1; 188 en total). Siguiente decisión libre: **D-N73**.
- **4/12:** **D-N71 respondida** (N59 sí; N56 se queda con la desviación media; **sustituida por D-N76 el 6/12: mediana**). Hecha **N59**, «qué ha movido este extracto»: al importar, cuánto cambia la previsión y, si no, por qué. Siguiente decisión libre: **D-N72**.
- **3/12 (noche):** **D-N70 respondida** (a, b, c sí; d 12 meses; e sí = D-N12 resuelta; **(f) sin respuesta**). Hechas **N57** (día de cobro aprendido, el más tardío de 3 meses), **N56** («Ajustar 12 meses»), **N58** (gasto variable medido desde enero) y **N55 fase 2** (variable dentro de «¿Me fío?»). Pendiente de N57: la extra como línea propia.
- **3/12 (tarde):** **previsión fiable**: diagnóstico (`docs/PREVISION_FIABLE_2026-12-03.md`: la previsión es «plan primero», cinco causas) y **N55** «¿Me fío de la previsión?» en Plan › Previsión (solo mide). **Propuesta N55-N64 por casos de uso** y **D-N70 pedida** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-03_N55-N64.md`, la vigente). Motores `canonical-*`: **149** (150 desde N65, 5/12).
- **3/12:** en la ficha de un movimiento, «Cambiar el nombre de esta partida» (rename en todas las pantallas) y una pista en la lista de Movimientos; ver `PROJECT_STATE.md` (3/12). Y «mi nombre para este movimiento» (alias de visualización, el dato del banco intacto; almacén `nombres-movimientos` en la copia).
- **2/12 (noche):** la prueba intermitente «SVD-1 · se rescata una vez» era de la prueba (sembraba el almacenamiento con la app ya escribiendo); arreglada sembrando antes de arrancar. Ver `PROJECT_STATE.md`.
- **2/12:** lote de series («Varias partidas a la vez», Plan › Partidas › Series recurrentes) construido a petición del hogar; ver `PROJECT_STATE.md` (2/12). Después, «Pagar con mi caja» en Deuda › Préstamo (sin préstamo, con comisión por cancelar y suelo **del ejercicio**, no el de la app).
- **Último trabajo:** N25-N34 (D-N67, aprobadas). **Hechas:** N27, N26, N34, N28, N32 y, de N35-N44, **N37, N35, N44, N36 y el trinquete de N38** (1/12). **D-N68 pedida (30/11, N35-N44, sin respuesta). D-N69 pedida (1/12, N45-N54 y datos del crédito). D-N70 respondida (3/12) salvo (f); D-N71, D-N72 y D-N73 respondidas (4/12). D-N74 respondida (4/12, noche): la lista de «app cerrada». Siguiente decisión libre: D-N75.**
  **Siguiente número de `PROJECT_STATE`: 560** (es de #702) y el **561** es de «Lo hemos firmado». Las entradas recientes van **sin número**, por día.

## 2. Qué espera al hogar (no se construye sin la respuesta)

| Qué | Pregunta o hecho que falta | Bloquea |
|---|---|---|
| ~~D-N67 (b)~~ | **Respondida el 4/12** con el informe de N26 y D-N73: un solo iPhone en uso (hasta enseñar la app «cerrada»), **en una pestaña de Safari**, con la nube activa y sin copia descargada. N25 hecha; N33 espera a un segundo móvil | — |
| **N15** | Entrevista a quien consulta (¿qué miráis primero? ¿qué término no entendéis?) | N29, N31 |
| **N18** | Decisión del **14/12** (Ajustes de 59 a ~25) | N17, N29 |
| **N22 / N45 / D-N69** | Respuestas del banco, captura de impagos, «Lo hemos firmado» (= `PROJECT_STATE` 561) **y los datos del crédito: Bankinter (saldo, meses, TIN), pendientes, caja. Oferta en curso: 18.500 € a 72 m, TIN 8,50 %. Suelo 5.000 € solo del ejercicio** | el crédito |
| **N17** | Cierre de diciembre y revisión de adopción del **14/1** | retirar lo que no se usa |
| **N26** | **Primer informe recibido el 4/12** (un móvil, un día: el uso aún no se interpreta, `MIN_VISTAS` 5). **Repetirlo hacia el 18-20/12** con dos semanas de uso normal | la medida de uso: **N29, N30, N38, N60, N62** |
| **D-N70 (f)** | ¿Qué es el ingreso del día 1? (a-e respondidas el 3/12). **5/12:** ¿el cobro incierto es la subida de febrero o la de principios de enero? (D-N75 e) | la extra como línea propia (resto de N57), B3 |
| ~~D-N75~~ | **Respondida (6/12):** (a) opción 2, hecha; (b) sí; (c) sí; (d) las diez; (e) = B3, se mira con la hoja. Antes: (b) el modelo de ocurrencia, (c) lo incierto fuera del plan por defecto, (d) N65-N74, (e) B3 | la Agenda (N65-N74) |
| **D-N68** | (a) N35-N44, (c) icono de cada iPhone y **no reinstalar sin copia**, (d) ¿alguien usa `?tema=clasico`?, (e) tocar `CLAUDE.md` por N41, (f) #702: rehacer o cerrar, (g) plegar Partidas tras el informe | N35-N44 |

El informe de N26 es la única medida **real** que existe; todo lo medido con el hogar sintético (`tools/synthetic-bank-statement.mjs`) es con datos inventados.

## 3. Lo que queda por hacer, en orden

**Desde el 4/12 manda `docs/APP_CERRADA_D-N74.md` (congelación, regla E).** De Claude: ~~C2 (N31)~~ hecho, C4 (N46, con el «sí» expreso), B3 (tras D-N70 f) y comprobar A3 (invitación «Solo lectura»). B1 no necesita código (Movimientos ya dice cuántos conceptos bastan).
Del hogar: A1-A3, B1 (clasificar), B2, B4, B5, C1 y C3 (14/12). Lo de abajo queda **aparcado** («Después de enseñarla») salvo lo que la lista recoge.

**Aparcado (propuestas del 30/11: N25-N34 y N35-N44):**

1. **N29** Hoy con techo de altura (necesita el informe de N26 y la entrevista de N15) · 2. **N31** «¿Qué es esto?» · 3. **N30** recibos de varios meses, ficha del comercio (tras medir N19
   con datos reales; absorbe lo no mensual de A16-3) · 4. **N25** y **N33** (solo con la respuesta (b)).
**Hecho el 1/12 de N35-N44 (lo que no depende del hogar):** N37, N35, N44, N36 y el trinquete de N38. **En cola, esperando al hogar:** N43 (#702), N41 (tocar `CLAUDE.md`), el pliegue de Partidas (N38), N39, N40 (14/1) y N42 (mi voto: descartar). Detalle y el **backlog que se conserva** (P4 b, «¿Era de ago 26?», unificar «+ Nueva partida», R1 fase C, TRE-22/23, R4, CAT-10/12/14/15, E10, el crédito, un tercer detector de recibos
en Hoy, la rama `claude/barra-r2-safari`…): `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md` §3 (la vigente; incluye lo pendiente de N25-N34).
**Cada conversación nueva** (`CLAUDE.md`, D-N80): análisis crítico y **10 funcionalidades nuevas** (E2 retirada el 8/12); durante la congelación van a «Después de enseñarla» y no se construye ninguna sin el «sí» del hogar.

## 4. Reglas que no se discuten

- **Repositorio vivo:** `javierbarriusom-a11y/contabilidadcasa` (`CLAUDE.md`). Nunca a `finanzas-casa-def`.
- **Publicar sin pedir permiso:** validar → actualizar `PROJECT_STATE.md` y `docs/rediseno/ESTADO.md` → commit y push a la rama de trabajo → PR **en borrador** → CI en verde → squash.
  **Nunca push a `main`, nunca fusionar en rojo, nunca forzar un push.** Un cambio que borre datos, retire una pantalla en uso o cambie una cifra visible se consulta (o se avisa con una novedad).
- **El usuario es consultor y CEO:** respuestas razonadas, detalladas y críticas; no darle la razón sin más; medir antes de proponer; decir los límites.
- **GitHub:** solo `gh api` REST (el MCP está retirado; GraphQL y `gh pr` no funcionan).

## 5. Cómo se publica, paso a paso (lo que falla si se olvida)

1. `npm ci` **primero**. Sin él, `npm test` da ~7.175 con 11 fallos que son `esbuild` y Playwright sin instalar, no del producto.
   Navegador: `export PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium` y `npx playwright test --project=e2e -g "…" --trace off`. **WebKit no está en el contenedor**
   (el proyecto `safari` solo corre en el CI; el proyecto `e2e` ya cubre los tests `@safari` a 390 px en Chromium).
   **Si se corta una tanda** (timeout), queda vivo `tools/serve-dist.py 4182` y la siguiente lo **reutiliza con el `dist` viejo** (`reuseExistingServer`): `pkill -f serve-dist` antes de repetir.
2. `npm run verify` completo antes de publicar (no pasarlo por `grep`: oculta el código de salida).
3. Tras un squash, la rama de trabajo queda «divergente»: `git fetch origin main && git merge -s ours origin/main` y push **sin forzar**.
4. PR en borrador (`gh api -X POST repos/…/pulls` con `"draft":true`), esperar todas las comprobaciones (contarlas en el PR), `…/pulls/N/ccr/ready_for_review`, `PUT …/pulls/N/merge -f merge_method=squash`.
5. Esperar **«Verify and deploy Pages»** sobre el commit nuevo; después `POST …/actions/workflows/330357796/dispatches -f ref=main` («Published availability») y comprobar que **su `head_sha` es el nuevo**
   (el último run puede ser del anterior). Un fallo aislado de ejecutor (SIGSEGV de Chromium) se relanza **una vez**, solo el trabajo fallido, y se dice. Desde el 6/12 la caída entre pruebas o al cerrar
   una ya pasada no debería tumbar nada (queda un `::warning`); si vuelve a salir «Test ended» en rojo, es una caída **dentro** de la prueba: mirarla.

## 6. Guardianes que fallan con mensaje claro (qué hacer)

| Guardián | Falla cuando | Se arregla |
|---|---|---|
| XGO-01 (`docs/gobierno/superficie.json`) | entra un titular o un plegado sin que salga otro | quitar uno, o `ACTUALIZAR_SUPERFICIE=1` si es un plegado decidido |
| `docs/gobierno/capacidades.json` | una novedad no está en ninguna capacidad | añadir su id a la capacidad que toque |
| `novedades.js` | texto de más de 140 caracteres, o no es la más reciente primero | acortar / reordenar |
| CAT-17 (`docs/gobierno/huella-app.json`) | `app.js` cambia, **también la versión de una vista** que lleva dentro | subir `?v=` de `app.js` en `index.html` y `node tools/huella-app.mjs` |
| ARQ-3 / ARQ-4 | un motor `canonical-*.js` nuevo (contador en **150**) o `app.js` por encima de su techo | registrar el motor / no tocar `app.js` |
| Pruebas de versión | un `?v=` cambia y una prueba lo fija por regex | ampliar **la regex**, no quitar la prueba |
| Medidor (XGO-02) | una función nueva sin entrada en `FUNCIONES` | añadirla en `medidor-utilidad.js` |

## 7. Dónde está cada cosa

- **Lo reciente:** `PROJECT_STATE.md` (93 entradas; **por encima de 120 se archiva** a `docs/historial/`). Índice de decisiones vigentes arriba del todo.
- **Lo archivado:** `docs/historial/` (hasta el 14/11/2026). **Es un archivo, no un resumen: idéntico a lo que había.**
- **El rediseño y cada pantalla:** `docs/rediseno/ESTADO.md` (manda sobre `HANDOFF.md`); **lo que hace la app:** `docs/gobierno/capacidades.json` (119 capacidades).
- **Propuestas:** `docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md` (la vigente: refactor de la Previsión y N65-N74; su §9 conserva todo lo anterior), `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-03_N55-N64.md` (su §3 conserva N45-N54 y el §3 de N35-N44) y las anteriores en `docs/`. **Traspasos:** `docs/traspasos/` (el último: `2026-12-01_traspaso_N35-N44_independientes.md`).
- **Datos:** viven en el navegador de cada dispositivo (`localStorage`); nada sale sin un toque. El informe de N26 lleva solo agregados.
