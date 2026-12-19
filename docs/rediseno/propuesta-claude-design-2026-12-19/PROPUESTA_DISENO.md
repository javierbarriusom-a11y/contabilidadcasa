# Finanzas Casa · Propuesta de rediseño

Versión 1 · 19/12/2026 · Origen: conversación de diseño del propietario con Claude (claude.ai) a partir del enlace del hogar.

> **Estado: PROPUESTA pendiente del análisis de Codex y de la aprobación del propietario.** No es la fuente de verdad del rediseño: lo son `docs/rediseno/ESTADO.md` y `DESIGN.md` (raíz). Donde este documento contradiga a `AGENTS.md`, `CLAUDE.md`, `docs/COORDINACION_IA.md`, `docs/rediseno/ESTADO.md` o `DESIGN.md`, mandan ellos. Rige la regla UX del propietario: **ninguna decisión puede eliminar funcionalidades**; toda agrupación conserva acciones, opciones, datos y vías de acceso, y cada redundancia se consulta al propietario antes de tocarla. Empieza por `LEEME_CODEX.md`.

Este documento describe la propuesta. Las pantallas de referencia están en `reference/screens/*.html` (se abren en cualquier navegador) y en `reference/screenshots/*.png`. Los colores, tipos, espacios y radios salen **solo** de `tokens.css`.

---

## 0. Cómo usar este paquete

1. Lee `LEEME_CODEX.md` y este documento entero. No toques código hasta que Codex y el propietario aprueben la fase correspondiente en #854.
2. Abre `reference/screens/index.html` y recorre las 25 pantallas (19 de móvil, 6 de escritorio) y los 2 componentes.
3. Si se aprueba, se implementa por fases (sección 9), con el protocolo de `docs/COORDINACION_IA.md`: rama `claude/*`, PR en borrador, revisión de Codex sobre el último SHA, CI verde y aprobación del propietario para cada entrega visual.
4. En cada PR compara tu pantalla con la de referencia al mismo ancho (390 px móvil, 1440 px escritorio).
5. **No cambies el stack ni la capa de datos** salvo lo que se apruebe de la sección 8. La propuesta es de presentación y arquitectura de navegación, y debe encajar con el piloto Tabler opcional (`?tema=tabler`) o con lo que Codex decida.

---

## 1. Diagnóstico de la versión actual (por qué se rediseña)

- **Sobrecarga conceptual.** Hoy muestra a la vez «disponible hasta cobrar», «liquidez hoy», «reserva protegida», «suelo», «colchón» (en meses y en euros) y «fin de mes». El usuario no sabe cuál mirar.
- **Navegación triplicada.** Menú lateral con submenús + «Más pantallas» + pestañas dentro de Hoy que repiten el menú + franja de 5 KPI repetida en casi todas las pantallas.
- **~60 rutas con duplicados.** Hay 6 rutas de deuda, 3 de previsión, 4 de simulación y 3 de «asesor».
- **Avisos antes que el dato.** En móvil, la cifra principal aparece tras 3 banners, 2 botones y 5 pestañas en dos filas.
- **Textos en párrafo.** Explicaciones de 3-4 líneas donde basta una.
- **Detalles de interfaz.** Selectores de mes con más de 120 opciones, formulario de login en el menú lateral, mezcla arbitraria de monoespaciada y normal, patrimonio negativo en rojo grande.
- **Cifras que no cuadran entre pantallas** (sección 8). Es lo más grave: en una app de dinero destruye la confianza.

---

## 2. Principios

1. **Una cifra que manda por pantalla.** Grande, arriba, con una línea de contexto. Todo lo demás va debajo y más pequeño.
2. **Tres conceptos para todo:** *Libre para gastar*, *En cuentas*, *Colchón*. «Suelo» y «Reserva protegida» solo aparecen como contexto (líneas de gráfico, Ajustes, Deuda).
3. **Una acción principal por pantalla.** Un solo botón primario (relleno azul marino). El resto, secundarios o enlaces.
4. **Avisos en su sitio.** El estado del dato es una etiqueta pequeña («Saldos sin confirmar»), no un banner encima de todo.
5. **Datos que faltan = tarea concreta.** Nunca «—» suelto sin una acción al lado («Añadir», «Completar datos»).
6. **Procedencia visible pero discreta.** En lecturas analíticas, una línea pequeña «Fuente: …».
7. **Coral solo para lo que pide atención.** Si se usa para decorar, deja de avisar.
8. **No inventar cifras.** Si el motor no tiene el dato, se muestra el estado vacío con su acción.

---

## 3. Arquitectura de información

### 3.1 Navegación

**Móvil (< 768 px):** barra inferior fija de 84 px con 5 posiciones:

| Posición | Destino | Ruta |
|---|---|---|
| 1 | Hoy | `#home` |
| 2 | Movimientos | `#movements` |
| 3 | **+ Añadir** (botón circular central, 52 px) | `#registrar` |
| 4 | Plan | `#plan` |
| 5 | Patrimonio | `#patrimonio-resumen` |

- **Decidir** sale de la barra: se entra desde «Para hoy», Plan de deuda («Simular un pago de golpe») y el menú de escritorio.
- **Ajustes** se abre desde el botón «Hogar» (arriba a la izquierda en Hoy). Ayuda y Alertas cuelgan de Ajustes.
- Máximo **3 pestañas** (control segmentado) dentro de una sección.

**Escritorio (≥ 1024 px):** barra lateral de 240-260 px con Hoy, Movimientos (con contador de pendientes), Plan, Patrimonio, Decidir, Análisis; abajo selector de hogar y Ajustes. Sin submenús desplegados, sin formulario de login, sin «Más pantallas».

**Eliminar en todas las pantallas:** la franja de KPI repetida (Liquidez hoy, Reserva protegida, Deuda viva, Libre de deuda, Colchón más justo). Cada dato vive en su pantalla.

### 3.2 Mapa de rutas antiguas → pantallas nuevas

**Cada fila es una propuesta de agrupación**, no una decisión: antes de aplicarla hay que inventariar las funciones de las pantallas afectadas, demostrar que todas siguen disponibles y localizables en el destino y obtener la decisión explícita del propietario (regla UX). Las rutas actuales deben **seguir funcionando** (llevando al destino) para no romper marcadores. El archivo `route-map.csv` tiene esta misma tabla en formato máquina.

| Ruta antigua | Pantalla nueva | Nota |
|---|---|---|
| `#home`, `#estado-semana`, `#widget` | 1 · Hoy | «Estado de la semana» se convierte en «Para hoy» |
| `#asesor-decision`, `#executive-advisor`, `#virtual-advisor` | 1 · Hoy (bloque «Para hoy» + tarjeta de recomendación) | Un solo sitio para «qué hacer ahora» |
| `#control-cuentas` | 1 · Hoy (tarjeta «En cuentas») y 8 · Añadir (saldos) | |
| `#movements` | 2 · Movimientos | Pestañas: Por revisar · Todos · Cierre |
| `#registrar`, `#registrar-mes`, `#data-entry`, `#update-hub`, `#update-data` | 8 · Añadir | Gasto rápido + «¿Coinciden con tu banco?» + otras formas |
| `#datos-importar` | 9 · Importar extracto | Flujo en 3 pasos |
| `#cierre`, `#conciliar`, `#reconciliation`, `#data-audit` | 10 · Cierre del mes | |
| `#plan`, `#planificacion-partidas`, `#presupuesto-mes` | 3 · Plan · Mes | Presupuesto y ritmo dentro de cada partida |
| `#income-detail`, `#expense-detail`, `#visual-detail` | 3 · Plan · Mes → detalle de partida | Pantalla de detalle al tocar una partida |
| `#prevision`, `#forecast`, `#cashflow` | 11 · Plan · Previsión | |
| `#savings-plan`, `#savings-agent` | 12 · Plan · Ahorro | |
| `#patrimonio-resumen`, `#herramientas-patrimonio` | 4 · Patrimonio · Resumen | |
| `#inversion`, `#inversion-cartera`, `#inversion-rebalanceo`, `#inversion-fiscal`, `#inversion-jubilacion`, `#inversion-apalancamiento` | 13 · Patrimonio · Inversión | Chips: Cartera · Rebalanceo · Fiscal · Jubilación (Apalancamiento dentro de Cartera) |
| `#deuda-ruta`, `#debt-roadmap`, `#debt-liquidation-plan` | 5 · Plan de deuda | |
| `#deuda-contratos` | 14 · Contratos | |
| `#deuda-comparar`, `#deuda-prestamo` | 15 · Ofertas y estrategias | Pestañas: Ofertas · Estrategias · Préstamo |
| `#deuda-simulador`, `#debt-control` | 6 · Decidir (tipo «Amortizar») | |
| `#escenario-simular`, `#simulator`, `#new-life-simulation`, `#new-life-definitive`, `#escenario-aplicar` | 6 · Decidir | |
| `#escenario-guardados`, `#escenario-comparar` | 6 · Decidir → «Guardados» | |
| `#segunda-opinion` | 6 · Decidir (tipo «Propuesta externa», dentro de «8 más») | |
| `#analisis`, `#cuadro-mandos`, `#mapa-calor`, `#herramientas-analizar` | 16 · Análisis | |
| `#alerts-center` | 17 · Alertas | |
| `#ajustes`, `#herramientas-datos`, `#herramientas-seguros`, `#herramientas-fiscal`, `#cambios-pendientes` | 18 · Ajustes | Secciones: Hogar · Avisos y datos · Privacidad |
| `#faqs-ayuda`, `#operations-manual` | 19 · Ayuda | |

Resultado propuesto: de ~60 rutas a **19 pantallas + detalle de partida**, sin perder ninguna función (si el inventario muestra que una agrupación pierde algo, se descarta esa agrupación).

---

## 4. Tokens de diseño

Todo está en `tokens.css` como variables CSS. Paleta elegida por el propietario en la conversación de diseño del 19/12/2026; Codex debe decidir cómo se relaciona con los tokens E19 de `DESIGN.md` (sustituir, convivir en el piloto o mapear). Resumen:

### 4.1 Color

| Token | Valor | Uso |
|---|---|---|
| `--fc-primary` | `#1B2B4B` | Azul marino. Botón primario, tarjeta principal, barra lateral activa, pestaña activa de la barra inferior |
| `--fc-primary-strong` | `#131F38` | Fondo de la barra lateral en escritorio |
| `--fc-primary-hover` | `#26395E` | Elemento activo sobre fondo oscuro |
| `--fc-primary-soft` | `#E7ECF5` | Fondo de opción seleccionada, iconos en lista, tarjetas informativas |
| `--fc-on-primary` | `#FFFFFF` | Texto sobre azul marino |
| `--fc-on-primary-muted` | `#C9D3E6` | Texto secundario sobre azul marino |
| `--fc-line-on-primary` | `#34476B` | Separadores y pista de barras sobre azul marino |
| `--fc-bg` | `#F4F5F8` | Fondo de la app |
| `--fc-surface` | `#FFFFFF` | Tarjetas |
| `--fc-border` | `#E1E4EB` | Borde de tarjeta |
| `--fc-divider` | `#E9ECF2` | Separador de filas y pista de barras de progreso |
| `--fc-segment` | `#E8EBF1` | Fondo del control segmentado |
| `--fc-input-border` | `#D3D8E2` | Borde de inputs y botones secundarios |
| `--fc-dashed` | `#B3BACA` | Bordes discontinuos (pendiente, añadir) |
| `--fc-ink` | `#141B2B` | Texto principal |
| `--fc-ink-2` | `#3E4759` | Texto de párrafo |
| `--fc-muted` | `#5A6375` | Texto secundario y etiquetas (4.5:1 sobre blanco) |
| `--fc-accent` | `#E8664A` | Coral. **Solo** relleno de barras/marcas de alerta y líneas de suelo |
| `--fc-accent-on-dark` | `#FF9F87` | Coral sobre azul marino |
| `--fc-accent-soft` | `#FDEBE6` | Fondo de etiqueta o aviso de alerta |
| `--fc-accent-text` | `#9A3A25` | Texto de alerta (sobre blanco o sobre `--fc-accent-soft`) |
| `--fc-positive` | `#1D6B45` | Ingresos (+) y estados OK («En control», «Cerrado») |
| `--fc-sim` | `#0F7C86` | Turquesa. Modo simulación y marcas de «lo esperado» |
| `--fc-sim-soft` | `#E1F3F4` | Fondo de la etiqueta de simulación |
| `--fc-sim-text` | `#0B5E66` | Texto de simulación |
| `--fc-chart-2` | `#4A6593` | Segunda serie en barras de reparto |
| `--fc-chart-3` | `#9DB0D1` | Tercera serie |
| `--fc-debt` | `#F2B3A3` | Barra de «lo que debéis» |

Reglas:
- Los negativos se escriben en `--fc-ink` con el signo «−» (U+2212), **no en rojo**. El rojo/coral es para alertas, no para el signo.
- Los ingresos en `--fc-positive` con «+».
- Nunca distinguir dos cosas solo por el tono: las series de una barra cambian también de claridad.

### 4.2 Tipografía

- Familia: **Inter** (Google Fonts, pesos 400/500/600/700). Respaldo: `system-ui, sans-serif`.
- Todas las cifras con `font-variant-numeric: tabular-nums` y `letter-spacing: -0.01em` (clase `.fc-num`).
- Sin monoespaciada en la interfaz.

| Rol | Tamaño / peso | Uso |
|---|---|---|
| Cifra principal | 44-52 px / 700 (60 px en escritorio) | La cifra que manda |
| Título de pantalla (h1) | 30-32 px / 700, `letter-spacing: -0.02em` | |
| Cifra secundaria | 22-28 px / 700 | Tarjetas de dato |
| Título de sección (h2) | 18 px / 700 | |
| Título de tarjeta | 16 px / 700 | |
| Cuerpo / fila | 15 px / 600 (nombre) · 14 px / 400 (párrafo, `line-height 1.45`) | |
| Secundario | 13 px / 400-600 | Subtítulos de fila |
| Etiqueta / badge | 12 px / 700, MAYÚSCULAS, `letter-spacing 0.04em` | |
| Pestaña barra inferior | 11 px / 600 (700 activa) | |

### 4.3 Espacio, radio, tamaños

- Escala de espacio: 4 · 8 · 10 · 12 · 14 · 16 · 18 · 20 · 24 · 28 px. Margen lateral móvil: **20 px**. Separación entre bloques: **16 px**.
- Radios: inputs y botones pequeños 10-12 px · botones grandes 14 px · tarjetas 18-20 px · tarjeta principal 24 px · pills 999 px.
- Sin sombras. La elevación se marca con borde `1px solid var(--fc-border)` sobre `--fc-bg`.
- Objetivo táctil mínimo **44 × 44 px**. Botones primarios 48-50 px de alto.

---

## 5. Componentes

Nómbralos así en el código (o con el equivalente del stack actual):

| Componente | Descripción |
|---|---|
| `AppShell` | Móvil: contenido + `TabBar` fija abajo. Escritorio: `Sidebar` + contenido con `max-width: 1120px` centrado |
| `TabBar` | 5 posiciones (sección 3.1). Activa en `--fc-primary` y peso 700. Prop `active: hoy\|mov\|plan\|pat\|none` |
| `Sidebar` | Escritorio. Fondo `--fc-primary-strong`, ítem activo `--fc-primary-hover`, contador de pendientes en `--fc-accent-on-dark` |
| `ScreenHeader` | Enlace «‹ Volver» de 44 px (si es subpantalla) + h1 + subtítulo de una línea opcional + acción a la derecha opcional |
| `HeroCard` | Tarjeta azul marino, radio 24, padding 22. Etiqueta (14 px, `--fc-on-primary-muted`) + cifra principal + una línea de contexto + gráfico opcional |
| `StatCard` | Tarjeta blanca pequeña: etiqueta 13 px, cifra 22-28 px, pie 12-13 px, barra opcional |
| `Card` | Tarjeta blanca, radio 18, borde, padding 16 |
| `ListRow` | Fila de 44+ px: icono opcional (40 px, fondo `--fc-primary-soft`, radio 12) + título 15/600 + subtítulo 13 + valor o chevron a la derecha. Separador `--fc-divider` |
| `SectionHeader` | h2 18/700 a la izquierda + dato o enlace 13-14 px a la derecha |
| `SegmentedTabs` | Máx. 3 opciones. Fondo `--fc-segment`, opción activa blanca. Alto 40 px |
| `FilterChips` | Pills de 36-40 px; activa rellena en `--fc-primary` |
| `Badge` | Variantes: `alert` (coral suave + texto coral oscuro), `neutral` (`--fc-divider` + `--fc-ink-2`), `ok` (texto `--fc-positive`), `sim` (turquesa) |
| `Button` | `primary` (relleno azul marino), `secondary` (blanco con borde `--fc-input-border`), `ghost` (solo texto), `disabled` (`--fc-input-border` de fondo, texto `#485166`) |
| `MonthStepper` | ‹ Mes Año › con botones redondos de 44 px. **Sustituye a los `<select>` de 120 meses** |
| `ConfirmIncomeRow` | Cobro esperado: nombre, fecha prevista y retraso, importe en verde; botones «Sí, llegó» / «Otro importe» / «Aún no» |
| `ProgressBar` / `SegmentedProgress` | Pista `--fc-divider` de 4-10 px; segmentado para «0 de N» |
| `ExpectedMarker` | Marca vertical de 2 px en `--fc-sim` sobre una barra: lo que se esperaba llevar gastado hoy |
| `DistributionBar` | Barra apilada de 14 px con huecos de 2 px + leyenda en 2 columnas (reparto del ingreso) |
| `ForecastChart` | Línea de saldo + línea discontinua del suelo en coral + punto del mínimo. Etiquetas de eje de 12 px. Siempre con `aria-label` que diga la conclusión |
| `ChecklistItem` | Círculo de 26 px (vacío con borde `--fc-dashed`; hecho relleno azul marino con check) + título + subtítulo + chevron |
| `MissingDataBanner` | Fondo `--fc-accent-soft`, número en círculo coral, «Faltan N datos que cambian las cifras», chevron |
| `EmptyState` | Icono en círculo de 56 px, título 18/700, una frase, botón primario, enlace secundario opcional. Borde discontinuo si invita a soltar un archivo |
| `ProvenanceNote` | Línea 12 px `--fc-muted` que empieza por «Fuente: » |
| `SimulationBadge` | Pill turquesa «SIMULACIÓN · NO CAMBIA EL PLAN» arriba de Decidir |
| `StickyFooterAction` | Barra blanca fija abajo con un botón de 50 px (flujos como Importar) |

---

## 6. Especificación por pantalla

Formato: **cifra que manda** · bloques en orden · acción principal · estados.

### 1 · Hoy (`#home`) — `reference/screens/Main.html`
- Cabecera: botón «Hogar» (abre Ajustes) a la izquierda; botón ojo «Ocultar cifras» a la derecha. Fecha larga + h1 «Hoy» + badge `alert` «Saldos sin confirmar» (enlaza a Añadir › saldos) solo si aplica.
- **HeroCard «Libre para gastar hasta el cobro»**: cifra · «Cobráis el {fecha} · faltan {n} días» · `ForecastChart` hasta 7 días después del cobro, con suelo y punto del mínimo.
- 2 `StatCard`: «En cuentas» (total + bancos) y «Colchón» (meses, barra contra objetivo, «Objetivo: N meses»).
- «Para hoy» (máx. 3 ítems, con tiempo estimado): primer cobro pendiente como `ConfirmIncomeRow` expandido; el resto como `ListRow`.
- Una tarjeta de recomendación (la de mayor prioridad del motor de decisiones) con badge de prioridad y un enlace.
- «Próximos 30 días»: lista agrupada por fecha, máx. 5 filas + enlace «Agenda».
- **Elimina:** banner «Primeros pasos» (pasa a ser un ítem de «Para hoy» los primeros días), botón «Control de cuentas», las 5 pestañas internas, «3 funciones esperan datos».

### 2 · Movimientos (`#movements`) — `Movimientos.html`
- h1 + botón primario pequeño «Importar».
- `SegmentedTabs`: Por revisar (con contador) · Todos · Cierre.
- «Cobros que esperabais»: `ConfirmIncomeRow` por cada uno.
- Tarjeta «Cierre de {mes}» con `SegmentedProgress` (partidas con dato real).
- `EmptyState` de importar si no hay movimientos (chips con los bancos del hogar).

### 3 · Plan · Mes (`#plan`) — `Plan.html`
- `SegmentedTabs`: Mes · Previsión · Ahorro. `MonthStepper`.
- **Card «Sin asignar»**: cifra + «de {ingreso} € de ingresos previstos» + `DistributionBar` (Fijos, Variables, Deuda, Ahorro, Sin asignar) + botón primario «Asignar los {x} €».
- Enlace-tarjeta «Preparar el plan de {año} · 10 min» (solo en diciembre o si no existe el plan del año siguiente).
- Partidas agrupadas (Ingresos, Gastos fijos, Gastos variables) en tarjetas: nombre a la izquierda, «real / previsto» a la derecha, barra fina con `ExpectedMarker`. Financiaciones y Ahorro como `ListRow` que enlazan a Deuda y a Ahorro.
- La edición del previsto se hace en el detalle de partida (no inputs en la lista en móvil). En escritorio puede mantenerse la tabla editable con los tokens nuevos.

### 4 · Patrimonio · Resumen (`#patrimonio-resumen`) — `Patrimonio.html`
- `SegmentedTabs`: Resumen · Inversión · Deuda.
- Card «Patrimonio neto»: cifra en `--fc-ink` (nunca en rojo) + badge `alert` «INCOMPLETO» si faltan activos + una frase + dos barras comparables «Tenéis» (azul marino) / «Debéis» (`--fc-debt`).
- «Completa la foto»: `ChecklistItem` por cada activo (efectivo, cartera, vivienda) con botón «Añadir».
- Proyección a 10 años con `ProvenanceNote` («según vuestros supuestos») y enlace «Añadir supuestos».
- `ListRow` grande a Deuda: total, nº de contratos, fecha de salida en verde.

### 5 · Plan de deuda (`#deuda-ruta`) — `Deuda.html`
- HeroCard «Con el plan, libres de deuda en» + mes y año + «N meses antes que pagando solo las cuotas» + 2 datos (ahorro en intereses, queda por pagar).
- Card «Este mes»: total, `DistributionBar` cuota/extra, una frase sobre la reserva, botones «Es nuestro plan» (primario) y «Ajustar».
- «El orden»: lista numerada por coste; las deudas sin TAE o cuota se muestran con «?» y enlace «Añadir interés y cuota para ordenarla».
- Lista de enlaces: Comparar con otras estrategias · Simular un pago de golpe (→ Decidir) · Cerrar deudas saldadas.

### 6 · Decidir (`#escenario-simular`) — `Decidir.html`
- «‹ Hoy» + enlace «Guardados (n)». `SimulationBadge`. h1 «¿Qué pasa si…?».
- Paso 1 «Qué cambia»: rejilla 3×2 de tipos (Amortizar, Compra, Ingreso, Gasto, Imprevisto, «8 más» que abre el resto, incluida «Propuesta externa» = antigua Segunda opinión).
- Paso 2 «Los detalles»: formulario según el tipo; meses como chips (los 3 próximos + «Otro»).
- Paso 3 «El impacto»: tabla Ahora / Simulado (Libres de deuda, Libre hasta cobrar, Colchón) + aviso coral si algún mes baja del suelo.
- Botones: «Guardar» (secundario) · «Aplicar al plan» (primario, con confirmación).

### 7 · Hoy en escritorio — `Escritorio.html`
- `Sidebar` + contenido. Fila 1: HeroCard ancha (cifra + gráfico al lado) y «Para hoy». Fila 2: 4 `StatCard` (En cuentas, Colchón, Gasto del mes con `ExpectedMarker`, Deuda viva). Fila 3: «Próximos 30 días» como tabla (Fecha, Concepto, Estado, Importe).
- Responsive: `flex-wrap`; por debajo de 768 px se comporta como la versión móvil.

### 8 · Añadir (`#registrar`) — `Registrar.html`
- Pantalla modal (sin barra inferior), botón cerrar de 44 px.
- Card de gasto rápido: `SegmentedTabs` Gasto/Ingreso, importe grande centrado, chips de partida, selector de cuenta, «Guardar gasto».
- «¿Coinciden con tu banco?»: por cuenta, saldo + «Coincide» (primario) / «Corregir».
- «Otras formas»: Importar extracto · Reales del mes · Carga por lote.

### 9 · Importar extracto (`#datos-importar`) — `Importar.html`
- Flujo de 3 pasos con barra segmentada: 1 Elegir archivo · 2 Revisar líneas y partidas propuestas · 3 Confirmar.
- Paso 1: elegir cuenta (tarjetas), zona de archivo (CSV/Excel), alternativa «pega el texto del PDF», nota «Nada se guarda sin tu confirmación». `StickyFooterAction` «Continuar» deshabilitado hasta tener archivo.

### 10 · Cierre del mes (`#cierre`) — `Cierre.html`
- Exportar PDF/CSV arriba a la derecha.
- Card «Listo para firmar · n de 4» con `SegmentedProgress` y 4 `ChecklistItem`: Saldos confirmados, Cobros esperados resueltos, Extracto importado, Partidas con dato real. Cada uno enlaza a donde se resuelve.
- «Firmar el cierre» deshabilitado hasta 4/4. Nota: «Cada cierre queda como versión. Se puede reabrir».
- «Meses cerrados» (3 últimos + Historial). Enlace-tarjeta «Revisión anual».

### 11 · Plan · Previsión (`#prevision`) — `Prevision.html`
- `FilterChips` de horizonte: 12 meses · 24 · 48 · Hasta 2036.
- Card «El punto más justo»: fecha grande + badge de confianza (`alert` si es baja) + frase sobre el suelo + gráfico de área con suelo.
- Card «Por qué la confianza es baja»: gasto con día conocido (barra con objetivo 70 %) y cierres para medir el acierto (0/3) + botón «Importar extractos para afinarla».
- «Punto de partida»: saldos por cuenta y total.

### 12 · Plan · Ahorro (`#savings-plan`) — `Ahorro.html`
- HeroCard «Colchón de emergencia»: meses actuales «de N meses» + barra coral + aportación mensual sugerida.
- Card «Ahorro de {mes}» real / meta.
- «¿Dónde va el próximo euro?»: escalera numerada (Colchón, Deuda cara, Pensión o amortizar, Invertir) marcando el escalón actual.
- Card «Repartir la nómina» (estado vacío si no hay nómina confirmada). Botón discontinuo «+ Añadir un objetivo».

### 13 · Patrimonio · Inversión (`#inversion-cartera`) — `Inversion.html`
- `FilterChips`: Cartera · Rebalanceo · Fiscal · Jubilación.
- `EmptyState` sin posiciones con 3 formas: Pegar desde el bróker (primario), Subir captura, Añadir a mano.
- «Otros activos»: Vivienda y local, Plan de pensiones. Enlace-tarjeta «Datos para la Renta».

### 14 · Contratos (`#deuda-contratos`) — `Contratos.html`
- h1 + total; botón redondo «+».
- Card «Cuotas sobre el ingreso» con barra y marca del límite (32 %) en coral + margen mensual.
- `MissingDataBanner`.
- Una tarjeta por contrato: entidad, tipo, badge de estado (SIN TAE / PAGOS SUSPENDIDOS), 3 datos (Debe, TAE, Cuota) y acciones.

### 15 · Ofertas y estrategias (`#deuda-comparar`) — `Ofertas.html`
- `SegmentedTabs`: Ofertas · Estrategias · Préstamo.
- Estado vacío de ofertas + «Añadir una oferta». «Qué podéis pedir» por contrato con «Preparar la llamada». Aviso coral «Si un mes no llegáis».

### 16 · Análisis (`#analisis`) — `Analisis.html`
- Solo lectura. `FilterChips` de periodo y botón Exportar.
- Tarjetas: ¿Acierta el plan? · Colchón más justo · Confianza del dato · Patrimonio neto. Cada una termina en `ProvenanceNote`.

### 17 · Alertas (`#alerts-center`) — `Alertas.html`
- 3 `StatCard` pequeñas (Activas, A revisar en coral, Próxima revisión). Lista de reglas con estado y checkbox para activar o pausar.

### 18 · Ajustes (`#ajustes`) — `Ajustes.html`
- Card de cuenta (azul marino): «Solo en este equipo · guardado a las hh:mm» + «Entrar». **El login sale del menú lateral y vive aquí.**
- Grupos: HOGAR (Personas y cuentas, Suelo y reserva, Partidas) · AVISOS Y DATOS (Alertas, Recordatorios, Seguros y fiscal, Exportar e importar, Historial de cambios) · PRIVACIDAD (Solo mirar en este equipo, Modo sesión con asesor) · Ayuda, Funciones en prueba. Versión al pie.

### 19 · Ayuda (`#faqs-ayuda`) — `Ayuda.html`
- Buscador. 4 casos de uso en rejilla 2×2. «Las tres cifras» (Previsto, Real, Libre). Preguntas frecuentes con `<details>`.

---

## 6B. Escritorio

### 6B.1 Regla de adaptación (pantallas sin diseño propio de escritorio)

Se aplica a: Patrimonio, Plan de deuda, Contratos, Ofertas, Ahorro, Inversión, Cierre, Alertas, Ajustes, Ayuda.

1. Carcasa: `Sidebar` (248 px) + contenido con `padding: 32px 40px`. Sin `TabBar`.
2. Columna de contenido centrada, **`max-width: 760px`**. No estirar tarjetas a 1120 px: las filas de lista con nombre y valor no deben superar ~760 px.
3. Tarjetas que en móvil van apiladas y son del mismo tipo (por ejemplo, los 3 contratos, las 2 de «Qué podéis pedir», las 3 `StatCard` de Alertas) pasan a una rejilla `repeat(auto-fit, minmax(320px, 1fr))`.
4. La `HeroCard` puede poner su gráfico a la derecha de la cifra (`flex-wrap`), como en Hoy de escritorio.
5. h1 a 36 px. La cifra principal puede subir a 60 px.
6. Los controles segmentados y los chips se quedan con el mismo ancho que en móvil (no se estiran).
7. **Añadir** se abre como ventana modal centrada de 480 px de ancho sobre la pantalla actual, no como página.
8. **Importar extracto** es un flujo centrado de 560 px; el paso 2 (revisar líneas) usa una tabla como la de Movimientos.

### 6B.2 Pantallas con diseño propio de escritorio

Las de abajo **no** se derivan de la versión móvil: cambian de forma porque en escritorio se trabaja de otra manera.

**20 · Movimientos (escritorio)** — `reference/screens/EscMovimientos.html`
- Cabecera: h1 + subtítulo (mes y estado del extracto); botones «Exportar» (secundario) e «Importar extracto» (primario).
- Barra de filtros: buscador (concepto o importe), select Cuenta, select Estado, `MonthStepper` compacto.
- Contenido en dos columnas (`flex-wrap`): tabla (3 partes) + columna lateral (1 parte, mín. 280 px).
- Tabla: casilla, Fecha, Concepto, Partida, Cuenta, Estado (badge), Importe. Filas seleccionadas con fondo `#F7F9FC`.
- **Barra de acciones en bloque** (aparece al seleccionar): fondo azul marino, «N seleccionados», Confirmar, Cambiar partida, Cambiar cuenta, Quitar selección.
- Debajo de las filas, zona de arrastrar el extracto (borde discontinuo) mientras falten movimientos del mes.
- Lateral: tarjeta «Cierre de {mes}» (progreso n de 4) y «Saldos por cuenta» con «Confirmar».

**21 · Plan del mes (escritorio)** — `EscPlan.html`
- Cabecera: h1 + `SegmentedTabs` (Mes · Previsión · Ahorro) a la izquierda; `MonthStepper`, «Copiar previsto de {mes anterior}» y «+ Partida» a la derecha.
- Columna principal: **tabla editable por grupo** (Ingresos, Gastos fijos, Gastos variables), una tabla por grupo con su total en `<tfoot>`. Columnas: Partida · Previsto (input de 110 px alineado a la derecha) · Real · Queda · Ritmo (barra con `ExpectedMarker`).
- Financiaciones y Ahorro como dos tarjetas enlace debajo (no se editan aquí).
- Lateral: «Sin asignar» (cifra, `DistributionBar`, leyenda, «Asignar…»), «Ritmo del mes», enlace «Preparar el plan de {año}».
- Guardado: al salir del input (blur) o con Enter; mostrar «Guardado» discreto. Sin botón «Guardar» global.

**22 · Previsión (escritorio)** — `EscPrevision.html`
- Cabecera: h1 + pestañas; chips de horizonte a la derecha.
- Fila 1: tarjeta ancha (2 partes) «El punto más justo» con fecha grande, badge de confianza y gráfico de área de 12 meses con suelo y punto del mínimo etiquetado; lateral (1 parte) con «Por qué la confianza es baja» y «Punto de partida».
- Fila 2: tabla «Mes a mes»: Mes · Entradas · Salidas · Saldo mínimo · Saldo final. La fila del mes con el mínimo lleva fondo `#FDF6F4` y badge «MÍNIMO». 5 filas + «Ver los 12 meses».
- En la referencia, las **barras grises** de la tabla son huecos para cifras del motor de previsión: no hay que copiarlas, hay que conectarlas al cálculo (sección 8).

**23 · Decidir (escritorio)** — `EscDecidir.html`
- Dos columnas: formulario a la izquierda (tipos en rejilla 4×2, detalles, «+ Añadir otra decisión», pastillas de las decisiones añadidas con botón quitar) y resultado a la derecha.
- **El resultado se recalcula en vivo** al cambiar cualquier campo (con un retardo de ~300 ms). No hay botón «Calcular».
- Resultado: gráfico «Plan actual» (línea azul marino) frente a «Simulación» (línea turquesa discontinua) con suelo; tabla Ahora / Simulado (Libres de deuda, Libre hasta cobrar, Colchón, Intereses); aviso coral si algún mes baja del suelo; «Guardar escenario» y «Aplicar al plan» (este último con confirmación).
- Las barras turquesa de la columna «Simulado» y la forma del gráfico en la referencia son ilustrativas: los valores salen del motor de escenarios.

**24 · Análisis (escritorio)** — `EscAnalisis.html`
- Rejilla 2×2 (`repeat(auto-fit, minmax(420px, 1fr))`): ¿Acierta el plan? (con 3 huecos de cierre mientras no haya datos) · Colchón más justo (barra contra objetivo) · Confianza del dato (cada fila con su acción) · Patrimonio neto (hoy, 2036 y línea).
- Chips de periodo y «Exportar PDF» arriba a la derecha. Cada tarjeta termina en `ProvenanceNote`.

`Sidebar` en escritorio incluye **Análisis** como sexta entrada (en móvil se llega desde Hoy y Ajustes).

---

## 7. Textos y formato

- Idioma **es-ES**. Tratamiento en **vosotros** (es una app de hogar) de forma coherente.
- Moneda: `new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })` en cifras grandes y listas; con 2 decimales solo en saldos de cuenta y en importes de movimientos.
- Negativos con «−» (U+2212). Ingresos con «+».
- Fechas cortas «8 ene», largas «sábado, 19 de diciembre». Meses en minúscula.
- Subtítulos de **una línea**. Si hace falta explicar más, va a Ayuda o a un «Cómo funciona» plegable.
- Glosario cerrado: Libre para gastar · En cuentas · Colchón · Suelo · Reserva protegida · Previsto · Real. No introducir sinónimos («liquidez», «disponible», «caja») en la interfaz.

---

## 8. Integridad de datos — BLOQUEANTE antes de lanzar el rediseño

En la app actual estas cifras no cuadran entre sí (observado en producción el 19/12/2026 con los datos del hogar; las cifras concretas no se escriben aquí porque el repositorio es público: se reproducen abriendo el enlace del hogar). El rediseño las pone en primer plano, así que **hay que verificarlas y corregirlas antes**:

1. **Mínimo de enero.** Hoy muestra un «disponible hasta cobrar» y, en el mismo bloque, un «momento más justo… sobre el suelo» de distinto importe para la misma fecha; Plan › Previsión da un tercer valor para «lo más bajo» del mismo día.
2. **Fin de diciembre mayor que la liquidez de hoy** sin ningún ingreso previsto antes del siguiente cobro.
3. **Ingresos del día de cobro:** la suma que enseña la agenda de próximos movimientos no coincide con la suma de los ingresos previstos en el plan del mes.
4. **Deuda reunificada:** en Deuda › Contratos aparece sin TAE y con cuota cero; en Plan de deuda, la misma deuda tiene TAE, cuota mensual y otro nombre de entidad.
5. **Cierres:** el selector de meses marca varios meses como cerrados, pero Análisis y Previsión cuentan cero cierres firmados.

Puede que alguna se explique por diseño (saldo estimado frente a confirmado, mínimo diario frente a mensual, cierres sin patrimonio completo); entonces el fallo es de presentación y la pantalla debe decir qué cifra es cuál.

Criterios de aceptación:
- Cada métrica del glosario se calcula en **una sola función** (p. ej. `getLibreParaGastar(fecha)`, `getEnCuentas(fecha)`, `getColchonMeses(fecha)`, `getMinimoPrevisto(horizonte)`) y todas las pantallas la consumen.
- Tests que comprueben que Hoy, Previsión, Análisis y Decidir devuelven el mismo valor para la misma fecha.
- Una sola entidad de contrato (nombre, TAE, cuota) compartida entre Contratos y Plan de deuda.

---

## 9. Plan de implementación propuesto (un PR por fase, solo tras aprobación)

Cada fase empieza con la especificación de Codex en #854 y termina con su revisión. Las entregas visuales necesitan la aprobación del propietario y, para activarse por defecto, autorización escrita específica.

| Fase | Alcance | Hecho cuando… |
|---|---|---|
| F0 | `tokens.css` + Inter + `AppShell` (TabBar móvil, Sidebar escritorio) + quitar la franja de KPI y «Más pantallas» | Todas las rutas actuales se ven con la nueva carcasa sin errores de consola |
| F1 | Sección 8 (integridad de datos) | Tests en verde; las 5 incoherencias resueltas |
| F2 | Hoy (móvil y escritorio) | Igual que `Main.html` y `Escritorio.html` a 390 y 1440 px |
| F3 | Movimientos (móvil + `EscMovimientos`), Añadir, Importar, Cierre | Flujo completo de registrar → importar → cerrar sin pasar por pantallas antiguas; selección en bloque en escritorio |
| F4 | Plan: Mes (móvil + `EscPlan`), Previsión (móvil + `EscPrevision`), Ahorro, detalle de partida | `MonthStepper` sustituye a todos los `<select>` de meses; tabla editable en escritorio |
| F5 | Patrimonio, Inversión, Plan de deuda, Contratos, Ofertas (móvil + regla 6B.1) | Las 6 rutas de deuda redirigen a 3 pantallas |
| F6 | Decidir (móvil + `EscDecidir` con recálculo en vivo), Análisis (móvil + `EscAnalisis`), Alertas, Ajustes, Ayuda | Login fuera del menú lateral |
| F7 | Accesos de todas las rutas aprobadas de `route-map.csv` + verificación de que ninguna función se ha perdido | Ninguna ruta antigua da pantalla en blanco; inventario antes/después firmado en la PR. **No se borra código de pantallas sin decisión explícita del propietario** |

En cada PR: capturas antes/después a 390 px y 1440 px, y comprobación de contraste y de foco con teclado.

---

## 10. Accesibilidad

- Contraste de texto ≥ 4.5:1 (también en etiquetas de 11-12 px). Los tokens ya cumplen; no aclarar los grises.
- Objetivos táctiles ≥ 44 px.
- Controles reales: `<button>`, `<a href>`, `<input>` con `<label>`. Nada de `onclick` en `div`.
- Botones de solo icono con `aria-label`. Gráficos con `role="img"` y un `aria-label` que diga la conclusión, no los datos.
- No usar el color como única señal (añadir texto o forma).
- Respetar `prefers-reduced-motion`: sin animaciones de conteo ni carruseles automáticos.
- El botón «Ocultar cifras» debe sustituir todas las cifras por «•••» también en los `aria-label`.

---

## 11. Qué NO hacer

- No añadir colores fuera de `tokens.css`. No usar el coral para decorar.
- No volver a poner la franja de KPI en cada pantalla.
- No más de 3 pestañas por sección ni más de un botón primario por pantalla.
- No mostrar cifras de ejemplo ni inventar valores cuando falta un dato: mostrar el estado vacío.
- No borrar rutas antiguas sin su redirección, ni eliminar funciones: agrupar solo con inventario y decisión del propietario.
- No activar nada por defecto sin autorización escrita específica del propietario.
- No tocar el formato de los datos guardados (localStorage o lo que use la app) salvo lo que exige la sección 8, y en ese caso con migración.
