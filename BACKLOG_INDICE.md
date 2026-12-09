# Índice de backlogs — mapa único y vivo

> OPT-20 · Bloque 5: este repositorio acumuló once documentos `BACKLOG*.md` en cuatro
> generaciones sucesivas de reordenación, cada una con su propia nota de "esto sustituye a
> aquello" apuntando solo al documento inmediatamente anterior — para saber cuál es la fuente
> viva de verdad había que leer varios documentos en cadena. Esta página es esa cadena ya
> recorrida una vez: dice, para cualquier pregunta, a qué documento ir primero. No sustituye el
> contenido de ningún backlog — cada uno conserva su detalle íntegro como referencia histórica de
> por qué se hizo cada cosa como se hizo.
>
> **Actualízala cuando nazca un backlog nuevo o cuando uno de estado "abierto" se cierre.**

## Para saber qué hacer a continuación

**Actualizado el 27 de noviembre de 2026: CON-05 a CON-08 y el plan del sistema de diseño (DS-0 a DS-5), propuesta, sin backlog nuevo.** [`docs/PROPUESTA_CON05_CON08_Y_PLAN_DISENO_2026-11-27.md`](docs/PROPUESTA_CON05_CON08_Y_PLAN_DISENO_2026-11-27.md) cuelga de la Propuesta final (§10) y pide D-N56. El arranque sigue siendo la Propuesta final.

**Actualizado el 26 de noviembre de 2026: nace [`docs/PROPUESTA_FINAL_NOVIEMBRE_2026.md`](docs/PROPUESTA_FINAL_NOVIEMBRE_2026.md), el documento de arranque para cerrar la versión 1.0.** Pedido por el hogar ese día («Propuesta final noviembre con todo lo que esté pendiente […], un roadmap de integración de todo lo que podamos hacer con todos los backlogs que hemos hecho desde el principio. Este documento será el que tengamos de arranque para cerrar versión de la app»). Recorre la cadena entera (de `BACKLOG_STATUS` a `BACKLOG_NOVIEMBRE_OLEADA_1`, las auditorías quinta a decimocuarta y la de diseño) y da a cada cosa abierta su destino: una fase F0-F4 de la 1.0, después de la 1.0 con su disparador, bloqueada o descartada con motivo. **Para saber qué hacer a continuación, empezar por su §0 y §4.** `BACKLOG_NOVIEMBRE_OLEADA_1.md` queda como detalle de su oleada (su §5.1 está hecho); la fecha propuesta de la 1.0 (1/3/2027) y sus reglas están pendientes de D-N54. La decimocuarta auditoría (`docs/PROPUESTA_DECIMOCUARTA_AUDITORIA_2026-11-26.md`, siglas CAT) es su base de diagnóstico.

**Actualizado el 16 de noviembre de 2026: décima auditoría propuesta, sin backlog nuevo.** El único vivo sigue siendo `BACKLOG_NOVIEMBRE_OLEADA_1.md`. [`docs/PROPUESTA_DECIMA_AUDITORIA_2026-11-16.md`](docs/PROPUESTA_DECIMA_AUDITORIA_2026-11-16.md) («sigue analizando la app de manera crítica […] más de 40 nuevas, especialmente en uso y experiencia de usuario»): diagnóstico medido en la demo, 46 funciones `DEC-nn`, el estado de las 53 de la novena ([`docs/PROPUESTA_NOVENA_AUDITORIA_2026-11-14.md`](docs/PROPUESTA_NOVENA_AUDITORIA_2026-11-14.md), del 14/11; 47 sin hacer) y las decisiones D-N16 a D-N19. No cambia D-N11 ni el Lote 1 rechazado.

**Actualizado el 5 de noviembre de 2026: nace [`BACKLOG_NOVIEMBRE_OLEADA_1.md`](BACKLOG_NOVIEMBRE_OLEADA_1.md), el único backlog vivo.** A petición del hogar («propuesta de mejoras y nuevas features […] en el sentido de la visibilidad de las previsiones, estado e impacto de forecasts en función de diferentes escenarios; el backlog actual lo conservamos y lo incorporamos con la prioridad adecuada»). Sale de la octava auditoría, [`docs/PROPUESTA_OCTAVA_AUDITORIA_2026-11-05.md`](docs/PROPUESTA_OCTAVA_AUDITORIA_2026-11-05.md) (propuestas `FX-nn`). Ordena por semanas del 6/11 al 4/12: coherencia de cifras, cimientos, Previsión nueva (C2), escenarios superpuestos y pruebas de estrés, y el cierre de noviembre. **Todo lo abierto de `BACKLOG_DEFINITIVO.md` está dentro, con su sitio nuevo (§6).** `BACKLOG_DEFINITIVO.md` queda absorbido como referencia viva de sus reglas (§4), recetas y trampas (§10) y protocolo del panel (§12).

**Actualizado el 17 de octubre de 2026 (sesión 314): séptima auditoría propuesta, sin backlog nuevo.** El único vivo sigue siendo `BACKLOG_DEFINITIVO.md` y el plan no cambia. [`docs/PROPUESTA_SEPTIMA_AUDITORIA_2026-10-17.md`](docs/PROPUESTA_SEPTIMA_AUDITORIA_2026-10-17.md) analiza el artefacto «Backlog cierre octubre», propone reordenarlo por camino crítico (H-02, CI que explique sus fallos, desalojo de `app.js`, límite de 3 paquetes en curso) y añade 57 funciones nuevas (`XDA`, `XPR`, `XIN`, `XDO`, `XDN`, `XUX`, `XNF`, `XGO`) cruzadas contra el código y contra las 104 propuestas del plan. **Pendiente de decisión del hogar (siete decisiones en su §10); no activa nada.**

**Actualizado el 3 de octubre de 2026 (sesión 298): seguimiento del avance.** Sin backlog nuevo: el vivo sigue siendo `BACKLOG_DEFINITIVO.md`, que gana una **§12** con el protocolo. El plan pasa a datos en `docs/plan/plan-definitivo.json` (53 paquetes, 104 propuestas, hitos, tareas del hogar y métricas; una prueba impide que se separe del backlog) y el estado se lleva en un panel privado (https://claude.ai/artifact/7k86qmrcqn8hdhAzx9xcrg).

**Actualizado el 3 de octubre de 2026 (sesión 296): nace [`BACKLOG_DEFINITIVO.md`](BACKLOG_DEFINITIVO.md), el único backlog vivo.** A petición del hogar («el backlog definitivo y el plan de desarrollo, con todas las propuestas, priorizadas; no empezar el desarrollo aún»): las 104 propuestas de la quinta y la sexta auditoría en niveles P0-P4, con el cambio de premisa a **un solo usuario**, y el plan en `docs/PLAN_DESARROLLO_DEFINITIVO.md`. `BACKLOG_INICIO_OLEADA_OCTUBRE.md` queda absorbido.

**Actualizado el 3 de octubre de 2026 (sesiones 294-295): sexta auditoría propuesta y triaje respondido (orden en §15.5 del backlog vivo).** Sin backlog nuevo: el único vivo sigue siendo `BACKLOG_INICIO_OLEADA_OCTUBRE.md`, que gana una **§15** (pendiente de decisión del hogar) con 45 propuestas nuevas, la crítica de la quinta y del artefacto de la Ola 2 y ocho decisiones (S1-S8). Detalle: `docs/PROPUESTA_SEXTA_AUDITORIA_2026-10-03.md`.

**Actualizado el 3 de octubre de 2026 (sesión 293): el hogar aprueba la quinta auditoría crítica y se cierra el backlog.** Sin backlog nuevo (el único vivo sigue siendo `BACKLOG_INICIO_OLEADA_OCTUBRE.md`): su **§14** recoge las 12 decisiones del hogar (todas con las recomendaciones de Claude), la cola activa (tramo 0 «medir y desbloquear» y tramo A «la verdad entra barata», sin tocar Hoy), la cola en espera por tramos y el catálogo de 59 propuestas que no se activan hasta que el uso real las respalde. El porqué de cada propuesta está en `docs/PROPUESTA_QUINTA_AUDITORIA_2026-10-02.md` y el plan técnico (paquetes WP-01…WP-22, pruebas, trampas del repositorio, calendario y riesgos) en `docs/PLAN_IMPLEMENTACION_2026-10-03.md`. **Empezar por §0, §1 y §14 del backlog vivo.**

**Actualizado el 2 de octubre de 2026 (sesión 292): nace [`BACKLOG_INICIO_OLEADA_OCTUBRE.md`](BACKLOG_INICIO_OLEADA_OCTUBRE.md), el único backlog vivo.** A petición del hogar («todo lo pendiente de los backlogs, en uno único»), consolida en un solo documento lo que seguía abierto en `BACKLOG_UX_OLAS.md`, `BACKLOG_CONTABILIDADCASA_3_0.md` y `BACKLOG_CONTABILIDADCASA_2_0.md` y en las colas heredadas de septiembre (`OPT-10`–`OPT-13`, `RGX3`, `DEX6`, `GOB5`, `O-6`, Copiloto/IA): qué espera al hogar, qué está congelado por la regla de parada v2, qué depende de terceros, qué está aparcado por decisión del hogar, la deuda técnica, el calendario y las recetas. **No se ha borrado ni reescrito ningún backlog anterior**: todos conservan su detalle histórico y llevan un aviso en la cabecera que apunta al nuevo. Además descubrió un hallazgo que ninguno recogía: el cierre de mes real no guarda saldo y cierra el mes en curso (`C2`, pendiente de decisión del hogar). **Empezar por su §0.**

**Actualizado el 30 de septiembre de 2026 (sesión 279): nace [`BACKLOG_UX_OLAS.md`](BACKLOG_UX_OLAS.md).** Es la fuente viva del **plan de mejora de UX por olas**
(`BACKLOG_CONTABILIDADCASA_3_0.md` §9) y de la deuda de rendimiento y navegación que dejó, escrito para retomarse en otra sesión sin releer la conversación: qué está hecho
(PRs #405–#415), qué está **bloqueado por decisiones del hogar** (Ola 2: decidida en lo esencial el 1/10/2026 —ver `BACKLOG_UX_OLAS.md` §8.5—, S1 hecha el 1/10/2026 (sesión 286); medición con datos reales hecha el 2/10 (100 % de fechas estimadas): S2/S3 recalibradas en `docs/OLA2_RECALIBRACION.md`, siguiente entrega S4; entrega 5 de la Ola 1: informe «Uso de la app» y OK pantalla a pantalla), qué se
puede hacer sin ellas (deuda técnica, con su prioridad real para dos iPhone), y las recetas y trampas del repositorio. **Empezar por su §0.** No sustituye a
`BACKLOG_CONTABILIDADCASA_3_0.md`: lo continúa en el eje de UX. El horizonte de funcionalidades y la Cola B siguen donde estaban.

**Checkpoint del 28 de septiembre de 2026 (sesión 258, sin cambios de código — cierre de
ciclo de `D1`).** Con `D1` cerrada (sesiones 255-257, 3 fases) y `D6` cerrada (sesión 254), se
revisó qué queda prioritario en el backlog vigente y el resultado es que **no queda ningún
trabajo accionable sin condición pendiente**: horizontes 1 a 4 de
`BACKLOG_CONTABILIDADCASA_3_0.md` §6 están completos salvo `NAV-3` (aparcada por decisión del
hogar, no bloqueada) y el resto de `ARQ-4` (Visual Detail, misma situación); horizonte 5 sigue
condicionado por terceros; horizonte 6 (Cola B) sigue gated por la conversación del hogar sobre
uso real. Se volvieron a verificar las tres condiciones externas de la tabla de abajo contra
`PROJECT_STATE.md` (sesión 240 es la referencia más reciente) y **ninguna cambió**: `A5-1` sigue
sin producción real, `O-6`/PSD2 sin contratar, y el reloj de `OPT-2` para `OPT-10`-`OPT-13` fue
re-aplazado el 24/09/2026 (sesión 240) al 23 de octubre y a uso real intensivo — la coincidencia
de que el plazo de calendario original cumpliera justo hoy (28/09) no lo desbloquea, porque esa
condición ya fue sustituida por una más estricta. **Decisión deliberada de esta sesión: no nace
un backlog numerado nuevo** (`4.0`) porque no hubo auditoría nueva que lo justifique — la
disciplina del proyecto (ver el resto de este índice) es que cada backlog numerado nace de cruzar
propuestas nuevas contra el código real, no de un cierre de sesión sin hallazgos nuevos. En su
lugar, este checkpoint queda aquí y en `BACKLOG_CONTABILIDADCASA_3_0.md` §6-§7 para que la
siguiente sesión no repita la misma investigación. **El único paso que depende del hogar y no de
un tercero es la Cola B** (§4 de `3.0`): el informe «Uso de la app» (Ajustes) ya existe desde la
sesión 220 — falta que el hogar lo mire y diga qué pantallas abre de verdad, para poder
priorizar dentro de Cola B con datos en vez de esperar más.

**Actualizado el 21 de septiembre de 2026 (sesión 219): nace
[`BACKLOG_CONTABILIDADCASA_3_0.md`](BACKLOG_CONTABILIDADCASA_3_0.md).** Cuarta auditoría crítica de
producto, pedida por el usuario con foco explícito en UX/UI y en generalizar el modelo temporal a
mensual/trimestral/semestral, publicada primero como documento independiente
[«Contabilidadcasa — Auditoría crítica y propuesta de mejoras»](https://claude.ai/artifact/LcC4gEUFDB4PAL3m9tfZK2)
(46 mejoras + 22 funcionalidades nuevas) y cruzada después contra el código real y contra
`BACKLOG_CONTABILIDADCASA_2_0.md`, que seguía vigente y sin cerrar (10 tareas activas + 6
heredadas) — a diferencia de cruces anteriores, esta vez el backlog anterior no estaba agotado, así
que `3.0` lo absorbe en una sola cola priorizada en vez de sustituirlo. El cruce encontró 2
correcciones reales (un hallazgo Nielsen que la auditoría de origen daba por pendiente ya estaba
cerrado; una propuesta de modularización chocaba con una decisión ya tomada en `T14` sobre
`vm.Script`) — detalle completo en `3.0` §0.1. **Diferencia deliberada de disciplina**: `3.0` no
convierte las 68 propuestas en 68 tareas activas — activa solo lo que no depende de datos de uso
(arquitectura, el modelo de periodo, correcciones ya evidenciadas) y deja el resto en una cola
explícitamente condicionada a instrumentar telemetría de uso primero (`ARQ-0`), advertencia que la
propia auditoría de origen hace sobre el patrón de las cuatro rondas anteriores. **El siguiente
trabajo real de producto vive en
[`BACKLOG_CONTABILIDADCASA_3_0.md`](BACKLOG_CONTABILIDADCASA_3_0.md)**, empezando por `ARQ-0` sola.
`BACKLOG_CONTABILIDADCASA_2_0.md` sigue vigente como fuente de detalle de sus 16 tareas heredadas,
incorporadas a la cola única de `3.0` §5-§6.

**Actualizado el 3 de septiembre de 2026: `BACKLOG_ULTIMATE_SEPTIEMBRE.md` ya no tiene 99 tareas
pendientes.** Su propia tabla sigue sin reflejarlo, pero `PROJECT_STATE.md` (sesiones 47 y 115 a 134)
confirma que 94 de esas 99 ya están construidas, con test y fusionadas a `main`. Solo quedan
`OPT-10`, `OPT-11`, `OPT-12`, `OPT-13` y `OPT-15`, bloqueadas por el reloj de 30 días de `OPT-2`
(arrancó el 29 de agosto, no cumple hasta finales de septiembre) — no por esfuerzo. `OPT-14`,
`OPT-16` y `OPT-17` quedaron cerradas como decisión de no construirlas.

**El siguiente trabajo real de producto vive en [`BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_2.md`](BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_2.md)**:
51 tareas nuevas (previsión viva, escenarios, entrada de datos, inversión, apalancamiento, deuda
según liquidez, copiloto, fiscalidad, patrimonio, continuidad e IA, multidispositivo), ninguna de
las cuales depende del remanente de `OPT-10` a `OPT-15` — ambas colas avanzan en paralelo.

**Actualizado el 5 de septiembre de 2026 (sesiones 137-152): los Bloques 1 a 5 de esa cola ya están
cerrados (49/51 construidas + 1 retirada de forma justificada = 50/51).** Bloque 1 (entrada de
datos, 11 tareas) fue primero por decisión explícita del usuario, no por esfuerzo/beneficio: 10
construidas, `DEX6` sigue condicionada a que `A5-1` esté activo en producción (Bloque 6). Bloque 2
(11 tareas) y Bloque 3 (20 tareas) están 100% resueltos: 27 construidas de verdad (1 de ellas,
`PVX3`, resultó ya cubierta por arquitectura existente sin motor nuevo) y 3 reclasificadas con hueco
de datos real documentado (`APX4`, `IVX1`, `IVX5` — ninguna bloqueada sin motivo). Bloque 4 (3
tareas: `DLX2`/`DLX3` sesión 147, `APX3` sesión 148) también 100% resuelto. Bloque 5 (5 tareas,
esfuerzo L/M-L) cerrado con `PVX5` (sesión 149), `ESX3` (sesión 150, que además corrigió un bug real
preexistente en `simulate()` de `canonical-e13-scenarios.js`), `IVX3` (sesión 151) y `ESX1` (sesión
152, Monte Carlo acotado por el usuario a cientos de trayectorias en el hilo principal); `FCX2`
quedó retirada del backlog activo (sesión 151: el hogar confirma que su residencia fiscal será
siempre España, sin hipótesis real que simular). **Solo queda `RGX3` del Bloque 6, condicionada a
que `A5-1` esté activo en producción — el resto de la Oleada 2 está cerrado.**
`PROJECT_STATE.md` lleva el registro de qué se cerró en cada sesión;
`BACKLOG_STATUS.md` §0 lleva la tabla maestra de entregas E1-E20 únicamente — no se extendió a E21
en adelante, cuyo estado se sigue en `BACKLOG_ULTIMATE_SEPTIEMBRE.md`, en
`BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_2.md` y en `PROJECT_STATE.md`.

**Actualizado el 5 de septiembre de 2026 (sesión 153): `O-5` también cerrada** — `MANUAL_USUARIO.md`
reescrito como guía de orientación (mapa de navegación real + remisión al manual interactivo interno
`#faqs-ayuda` para el paso a paso), corrigiendo además tres afirmaciones obsoletas que seguían
marcando como «no disponibles» funciones ya construidas (E15, E16, aplicación de ofertas de deuda de
E14b). Con esto, `BACKLOG_OPERACION.md` queda **100% cerrado salvo `O-6`** (PSD2), bloqueada por
decisión de proveedor externo.

**Actualizado el 6 de septiembre de 2026: nace el siguiente backlog, con trabajo accionable ya
identificado.** El hogar pidió una auditoría crítica de producto sobre previsión autoajustable,
inversión, apalancamiento y deuda según liquidez. Esa auditoría cruzó sus 46 propuestas contra el
código real de la Oleada 2 antes de convertirlas en tareas: encontró que 5 ya estaban construidas
(retiradas con motivo documentado) y que 9 necesitaban reducir su alcance por el mismo hueco de datos
que ya bloqueó `APX4`/`IVX1`/`IVX5`. **El siguiente trabajo real de producto vive en
[`BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md`](BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md)**: 44 tareas
accionables (3 verificaciones de código + 41 tareas nuevas) en 5 bloques, ninguna bloqueada por las
tres condiciones externas de la tabla de abajo — resuelve el «cierre de ciclo» que sigue a
continuación, sin esperar a ninguna de ellas. **Cerrada el 9 de septiembre de 2026 (sesión 163) — ver
la actualización más reciente, justo abajo.**

**Actualizado el 9 de septiembre de 2026 (sesión 163c): `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md`
cerrada.** Bloques 1 a 5 resueltos: 43/44 tareas accionables construidas o reducidas con motivo
documentado, y 1 postergada con motivo (`GOB5`, bloqueada por `A5-4` sin backend push en producción).
El Bloque 5 (16 tareas, relleno de hueco) se completó en tres sub-tandas de esta misma sesión —
previsión viva (`PVC2/4/7/8/9`), inversión (`INV2/4/6/7/8`) y deuda + gobierno
(`LEV8`/`DEB3`/`DEB7`/`GOB7`/`GOB8`/`GOB10`) — cada una validada y publicada por separado. Detalle
completo, con referencias de código por tarea, en la tabla del Bloque 5 de ese documento y en los
cierres de sesión de `PROJECT_STATE.md`. El reloj de `OPT-2` (tabla de condiciones externas, abajo)
todavía no ha cumplido sus 30 días a esta fecha — sigue como nota a pie de página, no como prioridad
siguiente.

**Actualizado el 9 de septiembre de 2026 (sesión 162): `OPT-24` cerrada.** Nacida en la sesión 160
tras una auditoría pedida por el hogar («Ajustes se está convirtiendo en un cajón de sastre»), que
confirmó con cifras 62 tarjetas de las que solo 16 (26%) eran configuración real. Las 4 tareas están
hechas (detalle completo en `BACKLOG_OPTIMIZACION.md` §3): la sub-pestaña más desproporcionada
(Deuda y apalancamiento, 18 tarjetas) se movió a la ruta «Deuda» ya existente (sesión 161); las 8
sub-pestañas restantes de Ajustes quedaron separadas en «Configuración»/«Herramientas» bajo la misma
barra de anclas; se resolvieron las 3 tarjetas mixtas que de verdad mezclaban registro y herramienta
con inputs propios (Cartera de inversión, Cartera: objetivo de reparto, Compensación de pérdidas); y
los tests de wiring afectados se actualizaron. Sin ruta nueva, sin revivir «Herramientas avanzadas»
y sin contradecir `OPT-15` (que ya fija Ajustes como una de las 6 rutas finales) — al contrario,
`OPT-15` encontrará la navegación final alrededor de una Ajustes ya limpia.

**Actualizado el 11 de septiembre de 2026 (sesión 166): nace el siguiente backlog de producto.** El
hogar pidió una segunda auditoría crítica sobre los mismos cuatro frentes de la Oleada 3 —previsión
autoajustable, inversión, apalancamiento y deuda según liquidez—, esta vez con más de 40 propuestas y
profundidad especial en previsión viva y en apalancamiento/deuda. Esa auditoría se hizo primero como
documento independiente (["El Libro Vivo"](https://claude.ai/code/artifact/b30b9e52-c0fd-42d9-a993-2ef6625a40ad),
10 hallazgos + 49 propuestas) y se cruzó contra `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md` antes de
convertirla en tareas — igual disciplina que la propia Oleada 3 aplicó a la Oleada 2. Ese cruce encontró
que 4 de las 49 ya estaban construidas y que 7 necesitaban reducir su alcance. **El siguiente trabajo
real de producto vive en
[`BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_4.md`](BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_4.md)**: 45 tareas
accionables + 3 verificaciones de código previas, en los mismos cinco frentes que la Oleada 3
(`PVC`/`INV`/`LEV`/`DEB`/`GOB`, continuando su numeración), sin bloqueo de ninguna de las tres
condiciones externas de la tabla de abajo.

**Actualizado el 14 de septiembre de 2026 (sesión 192, tras la sesión 191): `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_4.md`
queda 100% cerrada.** Las 46/46 tareas accionables del documento están construidas o reducidas/retiradas
con motivo — la última, `GOB15` (sesión 191), con alcance ampliado a petición del hogar. **No hay ningún
backlog siguiente identificado todavía.** Las tres condiciones externas de la tabla de abajo (`OPT-2`,
`A5-1`, `O-6`) siguen sin cumplirse a esta fecha: el reloj de `OPT-2` cumple el 28 de septiembre (aún no);
`A5-1` sigue sin desplegarse en producción real (confirmado por el hogar en esta misma sesión, no solo
código listo); `O-6`/PSD2 sigue sin contratarse. Ninguna de las tres da trabajo accionable hoy.
**Actualizado el 14 de septiembre de 2026 (sesión 192, misma sesión): nace
[`BACKLOG_SUCESION_Y_CONTINUIDAD.md`](BACKLOG_SUCESION_Y_CONTINUIDAD.md).** Formaliza el candidato de
arriba, ya con alcance confirmado por el hogar: Patrimonio/Grandes Fortunas descartado (no aplica);
Sucesiones y Donaciones sí se aborda, con alcance reducido a un aviso temprano (`LPX4`, reutiliza
`lpNetWorthSnapshot()` de `LPX1`/`LPX2`, nunca una calculadora fiscal completa — el impuesto real
depende de parentesco/patrimonio preexistente/bonificación autonómica, ninguno declarado hoy en la
app); continuidad se extiende con `LPX5`/`LPX6`. Copiloto/IA y multidispositivo quedan declarados en
el documento pero postpuestos sin auditar de verdad — decisión explícita del hogar, no descarte.
**El siguiente trabajo real de producto vive ahí** hasta que se construyan sus 3 tareas (`LPX4`-`LPX6`).

**Actualizado el 16 de septiembre de 2026 (sesión 194): `BACKLOG_SUCESION_Y_CONTINUIDAD.md` queda 100%
cerrado.** Las 3/3 tareas accionables están construidas: `LPX6` (sesión 192), `LPX5` (sesión 193) y
`LPX4` (sesión 194, la más delicada — aviso fiscal reutilizando el registro de escalas de `A15-2` con
un `kind` nuevo, "succession", en vez de un motor propio).

**Actualizado el 16 de septiembre de 2026 (sesión posterior a la 195): nace
[`BACKLOG_CONTABILIDADCASA_2_0.md`](BACKLOG_CONTABILIDADCASA_2_0.md).** El hogar pidió una tercera
auditoría crítica de producto, esta vez con más de 40 propuestas nuevas y foco explícito en
previsión/actualización de datos, inversión y deuda, publicada primero como documento independiente
[«Contabilidadcasa 2.0»](https://claude.ai/artifact/S2aurmx6x3AWkd48D712WE) (10 hallazgos + 48
propuestas) y cruzada después contra el código y `PROJECT_STATE.md` reales — igual disciplina que
«El Libro Vivo» aplicó a la Oleada 4. El cruce descartó 1 propuesta ya resuelta por una decisión de
producto explícita (`I4`) y redujo el alcance de 2 más (`D2`, `D3`) tras verificar el código real.
**El siguiente trabajo real de producto vive en
[`BACKLOG_CONTABILIDADCASA_2_0.md`](BACKLOG_CONTABILIDADCASA_2_0.md)**: 47 tareas accionables en 4
bloques (`P-` previsión, `I-` inversión, `D-` deuda, `T-` transversales), más una sección propia
(§7) que incorpora al final todo lo pendiente heredado de `BACKLOG_SUCESION_Y_CONTINUIDAD.md` y de
las colas anteriores (`OPT-10/11/12/13`, `RGX3`, `DEX6`, `GOB5`, `O-6`, la superficie de UI de
Copiloto/IA) — una sola lista, sin tener que cruzar varios documentos.

**Actualizado el 16 de septiembre de 2026 (sesión 195): Copiloto/IA y multidispositivo, auditados
contra el código real — sin hueco accionable.** La sesión 192 los había declarado "postpuestos, sin
auditar" (§2 de `BACKLOG_SUCESION_Y_CONTINUIDAD.md`); la sesión 195 hizo esa auditoría. Multidispositivo
(`MDX1`/`MDX2`/`RGX1`/`RGX2`) verificado sólido, sin hallazgos. Copiloto/IA (`canonical-e9-assistant.js`)
sigue sin tarea de código pendiente, pero el motivo real es más estrecho de lo asumido: el flujo de
pregunta-a-IA-externa (`prepareQuery`/`validateResponse`) no tiene ningún consumidor de UI desde que la
sesión 42 retiró el widget «Asistente financiero» — solo `private-backend.js` lo llama, inalcanzable
mientras `A5-1` no esté en producción real. Bloqueado por la misma condición externa `A5-1` de la tabla
de abajo, no por código por escribir; construir UI ahora sería construirla para un backend que no
responde. **No hay ningún backlog siguiente identificado todavía.** Quien retome debería empezar
re-verificando si alguna de las tres condiciones externas de la tabla de abajo (`OPT-2`, `A5-1`, `O-6`)
ya se cumplió — ese es el único desbloqueo real que queda.

**Actualizado el 11 de septiembre de 2026 (sesión 165): nace `OPT-25` y anula `OPT-15` para
«Herramientas avanzadas».** Un mockup externo ("Claude Design", opción B) propuso lo contrario de lo
que asumía `OPT-24`: sacar las tarjetas de «Herramientas» de Ajustes y darles categorías propias
dentro de «Herramientas avanzadas», en vez de mantenerlas en dos sub-grupos de la misma pantalla. Esa
dirección contradecía por escrito la restricción de `OPT-24` (no revivir ese desplegable) y la razón
de ser de `OPT-15` (retirarlo). Puesto el conflicto delante del hogar tras publicar la primera fase
(Seguros), la respuesta fue confirmar la reversión: «Herramientas avanzadas» se queda de forma
permanente como destino de estos comparadores. `OPT-15` queda anulada para ese propósito — ver su
propia ficha en `BACKLOG_OPTIMIZACION.md` §3. `OPT-25` continúa en 7 fases; detalle y progreso en
`BACKLOG_OPTIMIZACION.md` y en `PROJECT_STATE.md` (cierre de sesión 165).

## Cierre de ciclo anterior — 5 de septiembre de 2026 (histórico)

Con `O-5` cerrada, las tres colas activas del proyecto habían llegado al mismo punto a la vez: todo lo
que dependía de esfuerzo propio estaba construido, y todo lo que quedaba dependía de una condición
externa. Esa situación ya no describe el estado actual — `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md` es
el backlog que faltaba — pero la tabla de las tres condiciones externas sigue vigente sin cambios,
porque ninguna de esas tres colas se resolvió con la Oleada 3:

| Cola | Qué queda | Condición de desbloqueo | Quién la controla |
| --- | --- | --- | --- |
| `BACKLOG_ULTIMATE_SEPTIEMBRE.md` | `OPT-10`, `OPT-11`, `OPT-12`, `OPT-13` (`OPT-15` anulada por `OPT-25`, 11-sep) | Reloj de 30 días de `OPT-2` (arrancó 29 de agosto) y, desde el 24 de septiembre de 2026 (sesión 240), uso real suficiente: aplazadas al 23 de octubre, mismo criterio que la Cola B de `BACKLOG_CONTABILIDADCASA_3_0.md` | El hogar — preguntarle si el uso ha sido intenso antes de activarlas; pantallas de uso menos que mensual no se declaran «sin uso» con 30 días de datos |
| `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_2.md` | `RGX3` (Bloque 6) y `DEX6` (Bloque 1) | `A5-1` (IA) activo en producción real, no solo en base local | Externa — activación de infraestructura, sin fecha conocida |
| `BACKLOG_OPERACION.md` | `O-6` (= `T-3` en `BACKLOG.md`) | Contratación de un proveedor PSD2 (candidato evaluado: GoCardless) | Decisión de producto fuera del equipo de desarrollo |

**Para quien retome la sesión:** las tres condiciones externas de arriba siguen sin cambiar — no dejan
de vigilarse solo porque exista un backlog nuevo. Verificarlas contra el calendario y contra el estado
real de `A5-1`/PSD2 sigue siendo el primer paso antes de asumir que alguna sigue bloqueada. El detalle
sesión a sesión de todo lo cerrado hasta aquí (49/51 de la Oleada 2 + `O-1` a `O-5`) vive en
`PROJECT_STATE.md`, sesiones 137 a 153; el de la Oleada 3, desde la sesión 155.

## Mapa completo

| Documento | Estado | Qué es | Sustituido/reconciliado por |
| --- | --- | --- | --- |
| **[`BACKLOG_NOVIEMBRE_OLEADA_1.md`](BACKLOG_NOVIEMBRE_OLEADA_1.md)** | 🟢 Vigente — nace el 5/11/2026 | **Único backlog vivo.** Oleada 1 de noviembre (6/11 - 4/12/2026): previsión y escenarios visibles. Núcleo P0 por semanas, Oleada 2 (P1, diciembre-enero), P2 con disparador de datos, P3/P4/archivo heredados, tareas del hogar, decisiones D-N1…D-N7 y la tabla de dónde queda cada cosa abierta del backlog anterior. Porqué: `docs/PROPUESTA_OCTAVA_AUDITORIA_2026-11-05.md` | — |
| [`BACKLOG_DEFINITIVO.md`](BACKLOG_DEFINITIVO.md) | 📚 Absorbido por `BACKLOG_NOVIEMBRE_OLEADA_1.md` (5/11/2026) — sigue siendo la referencia viva de sus reglas (§4), recetas y trampas (§10) y protocolo del panel (§12); nace sesión 296 (3/10/2026) | **Fue el único backlog vivo del 3/10 al 5/11/2026.** Las 104 propuestas de la quinta y la sexta auditoría priorizadas en P0-P4 (68 en el plan, 27 en catálogo con disparador, 5 bloqueadas, 4 archivadas), los pendientes que no son propuestas, el calendario, las decisiones abiertas y las recetas. Plan: `docs/PLAN_DESARROLLO_DEFINITIVO.md` (3 olas, octubre 2026 - enero 2027, WP-01…WP-54), en datos en `docs/plan/plan-definitivo.json`; avance en el panel de seguimiento (§12). Desarrollo iniciado el 3/10/2026 (sesión 299); Ola 1 en curso | Ninguno — es el backlog vigente; absorbe `BACKLOG_INICIO_OLEADA_OCTUBRE.md` |
| [`docs/historial/BACKLOG_DEFINITIVO_estado_2026-10-03_a_2026-10-07.md`](docs/historial/BACKLOG_DEFINITIVO_estado_2026-10-03_a_2026-10-07.md) | 📦 Archivo del §0 de `BACKLOG_DEFINITIVO.md` (movido el 4/11/2026, sesión 399) | El párrafo del arranque del desarrollo (3-7/10/2026: respuestas del hogar del 3/10 y primeras entregas de WP-01 a WP-33), tal cual, sin resumir. No es fuente viva | `BACKLOG_DEFINITIVO.md` (§0) y el panel de seguimiento (§12) |
| [`docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md`](docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md) | 🟢 Vigente — índice de lo no construido de las propuestas N25-N117; nace el 9/12/2026 | Todas las funcionalidades nuevas propuestas y aún sin construir, por tema, con estado, voto y dependencia, más los pendientes que no son «N» (ramas, objetivo de colchón, P2 del audit). No se construye nada sin el «sí» del hogar (D-N74) | Ninguno — complementa a `docs/APP_CERRADA_D-N74.md` y `docs/ESTADO_VIVO.md` |
| [`BACKLOG_INICIO_OLEADA_OCTUBRE.md`](BACKLOG_INICIO_OLEADA_OCTUBRE.md) | 🟡 Absorbido por `BACKLOG_DEFINITIVO.md` (3/10/2026) — detalle histórico; nace sesión 292 (2/10/2026) | **Único backlog vivo.** Todo lo pendiente en un solo documento: lo que espera al hogar, lo congelado por la regla de parada v2 (UX), lo condicionado por terceros (`A5-1`, `A5-4`, PSD2), lo aparcado por decisión del hogar, la Cola B, la deuda técnica, el calendario (Nielsen 16/10, `OPT-10`–`OPT-13` 23/10) y las recetas del repositorio | Ninguno — es el backlog vigente; absorbe lo pendiente de `BACKLOG_UX_OLAS.md`, `BACKLOG_CONTABILIDADCASA_3_0.md` y `BACKLOG_CONTABILIDADCASA_2_0.md` |
| [`BACKLOG_UX_OLAS.md`](BACKLOG_UX_OLAS.md) | 🟡 Absorbido por `BACKLOG_INICIO_OLEADA_OCTUBRE.md` (2/10/2026) — detalle histórico del plan de UX; nace sesión 279 | Plan de mejora de UX por olas (0 a 4) y su deuda de rendimiento/navegación, en formato de traspaso entre sesiones: hecho, bloqueos por decisión del hogar (Ola 2, retiradas de la Ola 1), deuda técnica priorizada, recetas y trampas. Diseños asociados: `docs/OLA1_ARQUITECTURA_NAVEGACION.md` y `docs/OLA2_HOY_Y_CONSULTA.md` | Ninguno — continúa el eje de UX de `BACKLOG_CONTABILIDADCASA_3_0.md` §9 |
| [`BACKLOG_CONTABILIDADCASA_3_0.md`](BACKLOG_CONTABILIDADCASA_3_0.md) | 🟡 Absorbido por `BACKLOG_INICIO_OLEADA_OCTUBRE.md` (2/10/2026) — detalle de sus tareas; nace sesión 219 | Cuarta auditoría crítica de producto, foco en UX/UI y modelo de periodo mensual/trimestral/semestral, cruzada contra código real y contra `BACKLOG_CONTABILIDADCASA_2_0.md` (absorbido en una sola cola priorizada, no sustituido). Deliberadamente no activa toda su superficie de golpe — ver su §0 y §4 | `BACKLOG_INICIO_OLEADA_OCTUBRE.md` (lo pendiente) |
| [`BACKLOG_CONTABILIDADCASA_2_0.md`](BACKLOG_CONTABILIDADCASA_2_0.md) | 🟡 Casi cerrado — 42/52 cerradas (sesión 218), 10 activas + 6 heredadas en §7 | Tercera auditoría crítica de producto («Contabilidadcasa 2.0», 10 hallazgos + 48 propuestas), en 4 bloques propios (`P-`/`I-`/`D-`/`T-`: previsión, inversión, deuda, transversales) tras descartar/reducir 3 propuestas por el cruce contra código real. Incorpora al final (§7) todo lo pendiente heredado de ciclos anteriores | `BACKLOG_CONTABILIDADCASA_3_0.md` incorpora sus 16 tareas pendientes a la cola única (§5-§6); el detalle de cada una sigue viviendo aquí |
| [`BACKLOG_SUCESION_Y_CONTINUIDAD.md`](BACKLOG_SUCESION_Y_CONTINUIDAD.md) | ✅ Cerrado (sesión 194) — 3/3 tareas accionables construidas (`LPX6`, `LPX5`, `LPX4`); Copiloto/IA y multidispositivo auditados en sesión 195, sin hueco accionable | Recupera el hallazgo de fiscalidad/continuidad de la auditoría de la sesión 164, nunca formalizada. Alcance confirmado por el hogar: Patrimonio/Grandes Fortunas descartado, Sucesiones y Donaciones como aviso temprano (no calculadora completa), continuidad extendida. Copiloto/IA sigue bloqueado por `A5-1` (condición externa), no por código pendiente; multidispositivo verificado sólido | Continúa `LPX1`-`LPX3` (Oleada 2) en vez de un prefijo nuevo; ningún backlog siguiente identificado todavía |
| `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_4.md` | ✅ Cerrada (sesión 191) — 46/46 tareas accionables construidas o reducidas/retiradas con motivo | Segunda auditoría crítica de producto sobre los mismos cuatro frentes de la Oleada 3, nacida de ["El Libro Vivo"](https://claude.ai/code/artifact/b30b9e52-c0fd-42d9-a993-2ef6625a40ad) (10 hallazgos + 49 propuestas), tras retirar 4 propuestas ya construidas en la Oleada 3 y reducir el alcance de otras 7 | `BACKLOG_SUCESION_Y_CONTINUIDAD.md` para el trabajo nuevo de fiscalidad/continuidad; contenido histórico intacto |
| `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md` | ✅ Cerrada — 43/44 hechas (construidas o reducidas con motivo), 1 postergada (`GOB5`, condición externa) | Auditoría crítica de producto (previsión autoajustable, inversión, apalancamiento, deuda según liquidez) convertida en 44 tareas en 5 bloques (3 verificaciones de código + cimiento + alto impacto + apuestas grandes + relleno), tras retirar 5 propuestas ya construidas en la Oleada 2 | `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_4.md` para el trabajo nuevo de estos cuatro frentes; contenido histórico intacto |
| `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_2.md` | 🟡 Casi cerrado — Bloques 1-5 cerrados (50/51), solo queda `RGX3` (Bloque 6, condicionada) | 51 tareas nuevas (previsión viva, escenarios, entrada de datos, inversión, apalancamiento, deuda según liquidez, copiloto, fiscalidad, patrimonio, continuidad e IA, multidispositivo) en 6 bloques; el Bloque 1 (entrada de datos) fue primero por decisión explícita | `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md` para el trabajo nuevo de estos cuatro frentes; su propio remanente (`RGX3`) sigue vigente aquí hasta que `A5-1` esté en producción |
| `BACKLOG_ULTIMATE_SEPTIEMBRE.md` | 🟡 Casi cerrado — 94/99 hechas, 5 en espera de calendario | Orden de ejecución de las 49 tareas del backlog vigente + 50 de la ampliación de septiembre (previsión viva, inversión, apalancamiento, copiloto, experiencia, fiscalidad, tesorería, deuda, seguros), en 11 bloques por nivel de dependencia. Su tabla de estado no refleja el cierre real — ver `PROJECT_STATE.md` | `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_2.md` para el trabajo nuevo; su propio remanente (`OPT-10/11/12/13/15`) sigue vigente aquí hasta que cumpla el plazo de `OPT-2` |
| `BACKLOG_OPERACION.md` | 🟡 Casi cerrado — O-1 a O-5 hechos, solo `O-6` (PSD2, bloqueada por proveedor externo) | Eje paralelo de decisiones rápidas y uso diario, nacido de un diagnóstico de consultoría del 21/08 (`O-` prefijo) | No lo sustituye ningún otro — eje independiente, uso directo |
| `BACKLOG_UNIFICADO.md` | ⚪ Histórico | Fusionó el orden de ejecución de `BACKLOG_PATRIMONIO_Y_FINANZAS.md` + `BACKLOG_OPTIMIZACION.md` (49 tareas) | `BACKLOG_ULTIMATE_SEPTIEMBRE.md` (29/08) |
| `BACKLOG_PATRIMONIO_Y_FINANZAS.md` | 📚 Detalle de referencia | Contexto, prioridad y resultado esperado de cada tarea `A14`-`A19` (E21-E26) — el orden de ejecución vive en otro sitio | Orden fusionado en `BACKLOG_UNIFICADO.md` → `BACKLOG_ULTIMATE_SEPTIEMBRE.md`; contenido intacto |
| `BACKLOG_OPTIMIZACION.md` | 📚 Detalle de referencia | Contexto, pasos y resultado esperado de cada tarea `OPT-1` a `OPT-22` | Orden fusionado en `BACKLOG_UNIFICADO.md` → `BACKLOG_ULTIMATE_SEPTIEMBRE.md`; contenido intacto |
| `BACKLOG_PRESUPUESTOS_V2.md` | ⚪ Histórico (completo) | Sistema de presupuestos + forecasting: FASE 0 a FASE 7 completadas, PERF-2 evaluado y cerrado sin construir nada (no compensaba el riesgo) | Ninguno — eje cerrado, sin sucesor |
| `BACKLOG_PRESUPUESTOS.md` | ⚪ Histórico | Versión 1 del backlog de presupuestos (`P-`/`S-`/`F-`/`U-`), previa a la integración con forecasting | `BACKLOG_PRESUPUESTOS_V2.md` (26/08) |
| `docs/BACKLOG_NUEVE_PANTALLAS.md` | ⚪ Histórico (completo) | 124 tareas del rediseño a nueve pantallas (`H-`/`R-`/`M-`/`P-`/`D-`/`E-`/`A-`/`C-`/`L-`) — E19/E20, verificadas en `BACKLOG_STATUS.md` §0 | Ninguno — redesign cerrado, sin sucesor |
| `BACKLOG.md` | ⚪ Histórico | Backlog operativo del rediseño a seis vistas (`V-`/`T-`/`D-`/`P-`/`A-`/`C-`/`L-`), cerrado el 12/08; conserva además el "Plan de mejora post-E20" (P-1 a P-6, todo construido) | `docs/BACKLOG_NUEVE_PANTALLAS.md` (14/08) para el trabajo operativo; contenido histórico intacto |
| `BACKLOG_PRODUCT_EVOLUTION.md` | ⚪ Histórico | Backlog de evolución E10-E18 (forecast, escenarios, deuda, objetivos, alertas, navegación) | `BACKLOG_STATUS.md` §0 lleva ahora la tabla maestra de esas entregas; `BACKLOG_PATRIMONIO_Y_FINANZAS.md` continúa la numeración tras E20 |
| `BACKLOG_STATUS.md` | 📚 Registro maestro (vivo en su §0) | §0 es la tabla maestra de estado de **todas** las entregas E1-E26, actualizada al cambiar el estado de una fase; el resto del documento (§1 en adelante) es el histórico E1-E20 | El orden de ejecución vigente vive en `BACKLOG_CONTABILIDADCASA_3_0.md` §6 (antes en `BACKLOG_ULTIMATE_SEPTIEMBRE.md`; corregido en la sesión 235); la tabla maestra de §0 sigue siendo la referencia de estado |

**Leyenda**: 🟢 vigente con trabajo abierto · 🟡 casi cerrado, una tarea pendiente · 📚 detalle de
referencia todavía citado por el documento vigente · ⚪ histórico, sin trabajo pendiente.
