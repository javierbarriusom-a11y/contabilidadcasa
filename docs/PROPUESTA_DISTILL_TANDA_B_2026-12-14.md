# Distill · tanda B: hoja de decisión para el 14/12 (N18 / C3)

Preparada el 12/12/2026. **No se ha tocado ninguna pantalla**: esto es lo que el hogar decide y lo que Claude ejecuta después.
Sigue a `PROPUESTA_DISTILL_2026-12-12.md` (la tanda A, ya publicada: Ajustes 59 → 41, total 188 → 159 titulares).

## 0. Lo que hay que saber antes de decidir

1. **N18 ya tiene diseño** (`PROPUESTA_NUEVAS_FUNCIONES_2026-11-29.md`): cada grupo de Ajustes se pliega con su estado en una línea; **nada se borra**,
   cada fila sigue un nivel más abajo. La tanda B no retira ninguna función: pliega. Por eso no necesita un «sí» a borrar, sino a **qué se pliega**.
2. **El número 25 no es el objetivo, es un efecto.** Hoy Ajustes tiene 41 titulares: 1 título + 10 nombres de grupo + 30 fichas. Cuántos quedan
   depende de cuántos grupos se pliegan (tabla de §1).
3. **Plegar mueve el problema, no lo borra.** El recuento baja, pero DEC-40 ya avisó de que «uno entra, uno sale» se puede cumplir plegando. Por eso cada
   opción lleva también cuántos **plegados** suma. El valor real es que lo que no se usa cada semana deja de ocupar la pantalla; no que baje el número.
4. **En el móvil el efecto es menor de lo que parece.** Desde UND-04 el móvil ya enseña Ajustes por áreas (una a la vez, con «Ver todo»). La ganancia
   grande es en escritorio, donde se ven los 10 grupos seguidos. Si el hogar usa casi solo el móvil, esta tanda se nota poco.
5. **Falta el dato de uso.** El informe del medidor (N26) todavía no está pegado y es lo único que dice qué fichas de Ajustes se abren de verdad
   («Desplegables abiertos», DEC-40). Sin él, la elección de qué pliegue se basa en mi criterio de frecuencia (§2), no en vuestro uso.

## 1. Tres opciones para Ajustes (cifras medidas, no estimadas)

Cada grupo pliegue deja visible su nombre (un titular) y su línea de estado; las fichas pasan a estar dentro.

| Opción | Qué se pliega | Titulares en Ajustes | Plegados | Total de la app |
|---|---|---|---|---|
| Hoy | — | 41 | 6 | 159 |
| **A · N18 literal** | Los 10 grupos | **11** | 16 | 129 |
| **B · Moderada (recomendada)** | Seguros, Fiscal, Patrimonio, Simuladores y Laboratorio, Datos y exportación | **26** | 11 | 144 |
| **C · B + herramientas de Hogar** | B más Saldo continuo, Liquidación, Registro de decisiones y Plantilla de separación | **22** | 12 | 140 |

**Recomiendo B.** Es la que cumple «unos 25» de C3 sin esconder lo que se toca cada mes: Hogar y cuentas, Reserva y colchón y Presupuesto y operación
quedan abiertos (son los que cambian cuando cambia la vida del hogar: un sueldo, una cuota, un umbral). A es defendible en escritorio pero deja Ajustes
casi vacío a primera vista y obliga a un toque más por cada cosa; con un hogar de dos personas que abre Ajustes pocas veces, no compensa.

**Crítica a la propia propuesta:** lo que B pliega (Seguros, Fiscal, Patrimonio, Laboratorio, Datos) son justo los grupos con la **exportación y la copia
de seguridad**. Plegar «Copia y restauración verificable» la hace más difícil de encontrar el día que hace falta. Mitigación pedida a Claude: la línea de
estado de Datos dice «Copia: hace N días» (ya existe la cifra en el motor de copia) y el aviso de copia atrasada de Hoy sigue llevando a ese grupo abierto.

### Estado en una línea por grupo plegado (solo lo que ya existe como cifra)

| Grupo | Línea de estado | ¿Existe ya? |
|---|---|---|
| Seguros | «N pólizas» | Sí (inventario de pólizas) |
| Fiscal | «Supuestos: N caducados» o «al día» | Sí (tarjeta de supuestos caducados; confirmar que da el recuento sin cálculo pesado) |
| Patrimonio e inversión | «Patrimonio neto: X €» | Sí (cifra canónica) |
| Simuladores y Laboratorio | «N funciones en prueba» | Sí (ficha de Funciones en prueba) |
| Datos y exportación | «Copia: hace N días» | Sí |

Ninguna necesita un motor nuevo. Si alguna no se puede leer sin cálculo pesado, se queda solo con el nombre.

## 2. Qué fichas están dentro de cada grupo (inventario del 12/12, 1280 px)

- **Hogar y cuentas (abierto en B):** Cuentas remuneradas · Comisiones de mantenimiento y vinculación · Reglas de reparto del hogar · Saldo continuo ·
  Liquidación con doble confirmación · Registro de decisiones con revisión programada · Plantilla de separación patrimonial (+ «Cómo os llamáis», ya plegada).
- **Reserva y colchón (abierto):** Reserva operativa · Suelo de liquidez.
- **Seguros (plegado):** Inventario de pólizas.
- **Fiscal (plegado):** Tablas fiscales · Escalas de IRPF · Registro de supuestos (+ Supuestos caducados, oculta salvo aviso).
- **Patrimonio e inversión (plegado):** Patrimonio: neto y desglose por tipo.
- **Simuladores y Laboratorio (plegado):** Funciones en prueba · Laboratorio · «Movimientos #movements».
- **Uso de la app:** ya plegado (Salud del cálculo, Revisión trimestral, Medición del proyecto).
- **Presupuesto y operación (abierto):** Día de cargo · Corrige fecha o gasto diario · Escenario de supuestos · Autoajuste · Umbrales propios · Sobres.
- **Datos y exportación (plegado):** Hogar compartido · Exportar · Recordatorios en el calendario · Copia y restauración · Calendario financiero · Familia y paquete para asesor · Pendientes de activación externa.
- **Navegación:** sin fichas.

**Dos cosas raras que salen del inventario** (se corrigen sin necesidad de «sí», pero conviene saberlo):
- La ficha **«Movimientos #movements»** lleva el identificador en el título: es un texto roto de la ficha de Laboratorio.
- **«Capacidad de endeudamiento»** aparece en Deuda › Contratos y también en Deuda › Ruta (la misma pieza dibujada dos veces). Candidata a quedarse en
  una sola pantalla y enlazar desde la otra: es lo único de esta hoja que **retira algo de una pantalla en uso**, por eso se pregunta (§4, pregunta 4).

## 3. Otras dos pantallas pesadas (se pueden hacer a la vez o dejar)

| Pantalla | Hoy | Propuesta (pliega, no retira) | Después |
|---|---|---|---|
| Deuda › Contratos | 13 | Seis análisis que se consultan de vez en cuando (Prioridad fiscal, Orden avalancha/bola de nieve, Deuda cara dormida, Cruce deuda-activos, Vigilancia de cláusulas, Simulador de consolidación) en un desplegable «Análisis de la deuda» | 8 |
| Inversión › Cartera | 11 | «Cartera: registro por posición» y «análisis y comparativa» en «Detalle de la cartera»; quedan Valoración, Patrimonio, Calma, Valor por posición y Libro de operaciones | ~8 |

Riesgo: son pantallas con datos del hogar (contratos, CIRBE, cartera) y en cada una los análisis se consultan justo cuando se decide algo de deuda o
inversión. Prefiero no plegarlas **hasta ver el informe de N26**: si el medidor muestra que esos análisis se abren cada semana, no se pliegan.

## 4. Las cinco preguntas para el hogar (para pegar en la hoja)

1. **Opciones de Ajustes:** ¿A (11 titulares), **B (26, recomendada)** o C (22)? ¿O ninguna, y se deja Ajustes como está tras la tanda A (41)?
2. ¿Hay alguna ficha de Seguros, Fiscal, Patrimonio, Laboratorio o Datos que abráis **al menos una vez al mes**? Esa se queda fuera del pliegue.
3. En el móvil, ¿usáis Ajustes por áreas (pestañas) o con «Ver todo»? Si siempre por áreas, B cambia poco ahí y se hace pensando en escritorio.
4. «Capacidad de endeudamiento» está duplicada en Contratos y Ruta: ¿se queda en una sola pantalla y la otra enlaza? (única retirada de la tanda.)
5. ¿Plegamos también Deuda › Contratos e Inversión › Cartera ahora, o esperamos al informe de N26?

## 5. Qué hace Claude cuando haya «sí» (orden, pruebas y riesgos)

**Cambios (todos en `index.html` salvo la línea de estado):** envolver el cuerpo de cada grupo elegido en un `<details>`, con el nombre del grupo como
`<summary>`. Sin CSS nuevo: la misma clase `revision-trimestral-card` que ya usan Ajustes y las tres pantallas de la tanda A.

**Lo que se ha aprendido de la tanda A y se aplica desde el principio** (cada punto costó una vuelta de CI el 12/12):
- El contenido de un `<details>` cerrado **cuenta para la comprobación de desbordamiento a 260 px**: el desplegable no lleva relleno lateral.
- Las tarjetas dentro de un desplegable pierden `e19-card` (si no, la prueba de axe da «tarjeta anidada»).
- La suma de titulares baja: `docs/gobierno/superficie.json` (`rutas` y `base`) y, si cambia el alto, el trinquete de `alturas.json`
  (`ACTUALIZAR_ALTURAS=1`, tocando solo la ruta que baja).
- Las e2e que usan una ficha plegada abren el desplegable con `abrirAreaDeAjustes`, que ya abre todos los antecesores.

**Lo propio de esta tanda:**
- **Enlaces profundos** `#ajustes › …`, ⌘K y los avisos de otras pantallas tienen que abrir el grupo plegado que contiene la ficha (el desplegable se abre
  solo). Es la prueba más importante; se añade una e2e que recorre los enlaces profundos conocidos.
- **Modo sesión con asesor** (`applyAdvisorSessionMode`) recorre los hijos de cada grupo buscando el título «Herramientas»: al envolver los cuerpos, hay que
  recorrer dentro del desplegable (cambio pequeño en `app.js`, con su prueba `gob7`).
- **Buscador de Ajustes** (solo `?v3=1`): indexa fichas por su cabecera; dentro de un desplegable ajeno solo se encuentra el desplegable. Hay que indexar
  también las fichas interiores y que «ir a» abra el desplegable.
- **Áreas del móvil** (`ajustes-areas.js`, `data-ajustes-area`): no cambian; el desplegable va dentro de cada grupo.
- **Estado abierto:** `Funciones en prueba` y los avisos con indicador («24 por revisar») siguen visibles en la línea del resumen o se abre el grupo.

**Pruebas:** `npm test`, lint, e2e de Ajustes (UND-04, DEC-13, N26, XGO-01, enlaces profundos), a11y «sin tarjetas anidadas», `test:mobile-overflow`.
**Tamaño:** un PR para Ajustes (media jornada con CI) y otro, opcional, para Contratos y Cartera.

## 6. Lo que NO hace esta tanda

- No retira ninguna ficha de Ajustes ni ninguna función (solo la duplicada de «Capacidad de endeudamiento», si el hogar dice sí).
- No cambia nombres de ficha ni motores.
- No toca Hoy, Movimientos, Plan, Cierre ni Registrar.
- No se ejecuta hasta el «sí» del hogar y, si el informe de N26 llega antes del 14/12, se revisa la elección de §1 con él.
